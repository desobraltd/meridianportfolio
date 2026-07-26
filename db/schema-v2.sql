-- =============================================================================
-- Portfolio Management Platform — schema v2
--
-- WHAT CHANGED FROM v1 AND WHY
--
-- v1 made portfolio the root of a containment tree:
--     portfolio → programme → project,  with a separate strategy tree beside it
--     linked by an alignment join table.
--
-- v2 makes strategy the containment tree, and portfolio a lens across it:
--
--     goal
--      └── strategy
--           └── sub-strategy            (optional)
--                └── programme
--                     └── project
--
--     Portfolio = "every programme and project owned by <department or
--     function>", wherever those sit in the tree above.
--
-- Two consequences worth being explicit about:
--
--  1. There is no portfolio_id on a programme or project any more. Portfolio
--     membership is DERIVED from the owning org unit. A programme moving
--     between departments changes one column, not its place in the tree.
--
--  2. There are now two independent roll-up axes over the same records:
--     strategy-wise ("what is serving goal 1") and organisation-wise
--     ("what is Development working on"). Both are sums over different
--     sets of the same nodes. This is the point of the change.
--
-- STRUCTURAL NOTE
-- v1 had a delivery_entity supertype over three fixed levels. v2 has a single
-- self-referencing hierarchy_node over five, because the levels now form one
-- continuous tree and roll-up has to walk all of it. Legal parent/child pairs
-- live in a data table rather than in constraints, so changing the shape of
-- the hierarchy later is an INSERT or DELETE rather than a migration.
--
-- Target: Postgres 14+.
-- =============================================================================

create extension if not exists pgcrypto;

-- =============================================================================
-- 1. ENUMS
-- =============================================================================

create type node_kind          as enum ('goal','strategy','sub_strategy','program','project');
create type org_unit_kind      as enum ('department','function','business_area');
create type rag_status         as enum ('green','amber','red','not_reported');
create type lifecycle_state    as enum ('proposed','approved','active','on_hold','closed','cancelled');
create type dependency_kind    as enum ('finish_to_start','start_to_start','finish_to_finish','start_to_finish');
create type dependency_state   as enum ('requested','accepted','rejected','at_risk','delivered','cancelled');
create type risk_kind          as enum ('risk','issue');
create type risk_state         as enum ('open','mitigating','closed','realised','escalated');
create type risk_response      as enum ('avoid','mitigate','transfer','accept','exploit');
create type financial_kind     as enum ('budget','forecast','actual','committed');

create or replace function set_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end;
$$ language plpgsql;

-- =============================================================================
-- 2. ORGANISATION
--    Departments, functions and business areas are the same shape, so they
--    share a table. A portfolio can be defined on any of them.
-- =============================================================================

create table org_unit (
  id         uuid primary key default gen_random_uuid(),
  kind       org_unit_kind not null,
  name       text not null,
  code       text unique,
  parent_id  uuid references org_unit (id) on delete restrict,
  head_id    uuid,                       -- FK added after person exists
  is_active  boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint org_unit_not_own_parent check (parent_id is distinct from id),
  constraint org_unit_name_uq unique (kind, name)
);

create table discipline (
  id           uuid primary key default gen_random_uuid(),
  name         text not null unique,
  code         text not null unique,
  category     text not null,
  description  text,
  is_chargeable boolean not null default true,
  standard_day_rate numeric(10,2),
  is_system    boolean not null default false,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  constraint discipline_code_fmt check (code ~ '^[A-Z0-9]{2,5}$'),
  constraint discipline_rate_present check (not is_chargeable or standard_day_rate is not null)
);

-- Which levels a discipline may hold the lead role at.
create table discipline_lead_level (
  discipline_id uuid not null references discipline (id) on delete cascade,
  node_type     node_kind not null,
  primary key (discipline_id, node_type)
);

create table person (
  id            uuid primary key default gen_random_uuid(),
  full_name     text not null,
  email         citext unique,
  org_unit_id   uuid references org_unit (id) on delete set null,   -- department
  position      text,                                               -- Analyst, Lead, Head of...
  discipline_id uuid references discipline (id) on delete set null, -- what they do
  line_manager_id uuid references person (id) on delete set null,
  capacity_days_per_week numeric(3,1) check (capacity_days_per_week between 0 and 5),
  start_date    date,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint person_not_own_manager check (line_manager_id is distinct from id)
);
create extension if not exists citext;

alter table org_unit
  add constraint org_unit_head_fk foreign key (head_id) references person (id) on delete set null;

-- =============================================================================
-- 3. THE HIERARCHY
--    One table, five levels, self-referencing. Everything that can carry a
--    risk, a dependency, a milestone or a score lives here.
-- =============================================================================

create table hierarchy_node (
  id             uuid primary key default gen_random_uuid(),
  node_type      node_kind not null,
  parent_id      uuid references hierarchy_node (id) on delete restrict,

  name           text not null,
  code           text unique,
  description    text,
  lifecycle_state lifecycle_state not null default 'proposed',

  -- Which department or function OWNS this. This column, and only this
  -- column, decides which portfolio the record appears in.
  owning_org_unit_id uuid references org_unit (id) on delete restrict,

  -- Timeline. Baseline is committed, forecast is believed, actual is history.
  baseline_start_date date,
  baseline_end_date   date,
  forecast_start_date date,
  forecast_end_date   date,
  actual_start_date   date,
  actual_end_date     date,

  budget_amount  numeric(16,2),
  currency       char(3) not null default 'GBP',

  reported_health rag_status not null default 'not_reported',
  manual_progress_pct numeric(5,2) check (manual_progress_pct between 0 and 100),

  -- Measure, for goal nodes. Null everywhere else.
  measure        text,
  measure_unit   text,
  baseline_value numeric,
  target_value   numeric,
  current_value  numeric,
  better_is      text check (better_is in ('higher','lower')),
  target_date    date,

  -- Maintained by trigger. ancestors[1] is the root.
  ancestors      uuid[] not null default '{}',
  depth          int not null default 0,

  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  constraint node_not_own_parent check (parent_id is distinct from id),
  constraint baseline_ordered check (baseline_end_date >= baseline_start_date),
  constraint forecast_ordered check (forecast_end_date >= forecast_start_date),
  constraint actual_ordered   check (actual_end_date   >= actual_start_date),
  -- a goal that is going to be tracked needs somewhere to track it to
  constraint goal_has_measure check (
    node_type <> 'goal' or lifecycle_state = 'proposed'
    or (measure is not null and target_value is not null and target_date is not null))
);

create trigger hierarchy_node_touch before update on hierarchy_node
  for each row execute function set_updated_at();

-- "An actual date cannot be in the future" has to be a trigger rather than a
-- CHECK: current_date is not immutable, and a CHECK containing it can fail on
-- dump and restore. This is the constraint that stops a record showing as
-- complete because someone typed next quarter's date into an actual field.
create or replace function no_future_actuals() returns trigger as $$
begin
  if tg_table_name = 'hierarchy_node' then
    if new.actual_start_date > current_date or new.actual_end_date > current_date then
      raise exception 'An actual date cannot be in the future';
    end if;
  else
    if new.actual_date > current_date then
      raise exception 'A milestone actual date cannot be in the future';
    end if;
  end if;
  return new;
end;
$$ language plpgsql;

create trigger hierarchy_node_no_future_actuals
  before insert or update of actual_start_date, actual_end_date on hierarchy_node
  for each row execute function no_future_actuals();

-- ---------------------------------------------------------------------------
-- Legal parent/child pairs, as data. A null parent_type means the child may
-- sit at the root. Tightening or loosening the hierarchy is a DELETE or an
-- INSERT here, not a migration.
-- ---------------------------------------------------------------------------
create table node_type_rule (
  child_type  node_kind not null,
  parent_type node_kind,
  note        text
);
create unique index node_type_rule_uq
  on node_type_rule (child_type, coalesce(parent_type::text, '-root-'));

insert into node_type_rule (child_type, parent_type, note) values
  ('goal',         null,           'Goals are the root of the tree'),
  ('goal',         'goal',         'A goal may decompose into sub-goals'),
  ('strategy',     'goal',         'A strategy serves exactly one goal structurally'),
  ('sub_strategy', 'strategy',     'Optional decomposition of a strategy'),
  ('program',      'strategy',     'Programme hangs off a strategy when there is no sub-strategy'),
  ('program',      'sub_strategy', 'Programme hangs off a sub-strategy where one exists'),
  ('project',      'program',      'A project always sits inside a programme');
-- Programme-less projects are deliberately not permitted. To allow them,
-- insert ('project','sub_strategy') and ('project','strategy') here — no
-- migration needed, the placement trigger reads this table.

create or replace function check_node_placement() returns trigger as $$
declare
  parent_type node_kind;
begin
  if new.parent_id is null then
    parent_type := null;
  else
    select node_type into parent_type from hierarchy_node where id = new.parent_id;
  end if;

  if not exists (
    select 1 from node_type_rule r
    where r.child_type = new.node_type
      and r.parent_type is not distinct from parent_type
  ) then
    raise exception 'A % may not sit under a %',
      new.node_type, coalesce(parent_type::text, 'root');
  end if;

  -- cycle guard
  if new.parent_id is not null and exists (
    with recursive up (id, parent_id) as (
      select h.id, h.parent_id from hierarchy_node h where h.id = new.parent_id
      union all
      select h.id, h.parent_id from hierarchy_node h join up on h.id = up.parent_id
    )
    select 1 from up where id = new.id
  ) then
    raise exception 'Moving % under % would create a cycle', new.id, new.parent_id;
  end if;

  return new;
end;
$$ language plpgsql;

create trigger hierarchy_node_placement
  before insert or update of parent_id, node_type on hierarchy_node
  for each row execute function check_node_placement();

-- ---------------------------------------------------------------------------
-- Maintain ancestors[] and depth, cascading to the subtree on a move.
-- ---------------------------------------------------------------------------
create or replace function set_node_path() returns trigger as $$
declare
  parent_anc uuid[];
begin
  if new.parent_id is null then
    new.ancestors := '{}';
  else
    select ancestors || parent_id into parent_anc
    from hierarchy_node where id = new.parent_id;
    new.ancestors := parent_anc;
  end if;
  new.depth := array_length(new.ancestors, 1);
  if new.depth is null then new.depth := 0; end if;
  return new;
end;
$$ language plpgsql;

create trigger hierarchy_node_path before insert or update of parent_id on hierarchy_node
  for each row execute function set_node_path();

create or replace function cascade_node_path() returns trigger as $$
begin
  if new.ancestors is distinct from old.ancestors then
    update hierarchy_node c
       set ancestors = new.ancestors || new.id
                       || c.ancestors[array_position(c.ancestors, new.id) + 1 :],
           depth = array_length(new.ancestors || new.id
                       || c.ancestors[array_position(c.ancestors, new.id) + 1 :], 1)
     where new.id = any(c.ancestors);
  end if;
  return null;
end;
$$ language plpgsql;

create trigger hierarchy_node_path_cascade after update of ancestors on hierarchy_node
  for each row execute function cascade_node_path();

-- =============================================================================
-- 4. PORTFOLIO — a lens, not a container
-- =============================================================================

create table portfolio (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  code          text unique,
  description   text,

  -- The lens. Everything owned by this unit is in the portfolio.
  org_unit_id   uuid not null references org_unit (id) on delete restrict,

  -- Does the portfolio pick up child departments too?
  include_child_units boolean not null default true,

  owner_id      uuid references person (id) on delete set null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  constraint portfolio_org_unit_uq unique (org_unit_id)
);

-- The org units in scope for a portfolio, following include_child_units.
create or replace view v_portfolio_org_unit as
with recursive tree (portfolio_id, org_unit_id) as (
  select p.id, p.org_unit_id from portfolio p
  union all
  select t.portfolio_id, o.id
  from tree t
  join portfolio p on p.id = t.portfolio_id and p.include_child_units
  join org_unit o on o.parent_id = t.org_unit_id
)
select distinct portfolio_id, org_unit_id from tree;

-- Portfolio membership. Replaces the old portfolio_id foreign key.
--
-- Capability teams own projects inside programmes that another department
-- owns, so a node appears in two portfolios with different standing:
--
--   owned   this unit owns the node and is accountable for delivering it
--   hosted  this unit owns the programme above it; another unit owns the node
--
-- An owned row also carries is_embedded, true when the node sits inside
-- someone else's programme. Development sees the Data & AI project as
-- hosted; Data & AI sees the same project as owned and embedded.
--
-- Budget must be summed over owned rows only, or it double counts.
create or replace view v_portfolio_member as
with scope as (
  select portfolio_id, org_unit_id from v_portfolio_org_unit
),
host as (
  -- nearest ancestor programme for every node, and who owns it
  select n.id as node_id, h.id as host_node_id, h.owning_org_unit_id as host_org_unit_id
  from hierarchy_node n
  join hierarchy_node h on h.id = any(n.ancestors) and h.node_type = 'program'
)
select
  p.id            as portfolio_id,
  n.id            as node_id,
  n.node_type,
  'owned'::text   as membership,
  hs.host_node_id,
  hs.host_org_unit_id,
  (hs.host_org_unit_id is not null
   and hs.host_org_unit_id is distinct from n.owning_org_unit_id) as is_embedded
from portfolio p
join scope s          on s.portfolio_id = p.id
join hierarchy_node n on n.owning_org_unit_id = s.org_unit_id
                     and n.node_type in ('program','project')
left join host hs     on hs.node_id = n.id
where p.is_active

union all

select
  p.id, n.id, n.node_type, 'hosted'::text,
  hs.host_node_id, hs.host_org_unit_id, false
from portfolio p
join scope s          on s.portfolio_id = p.id
join host hs          on hs.host_org_unit_id = s.org_unit_id
join hierarchy_node n on n.id = hs.node_id
where p.is_active
  and n.owning_org_unit_id is distinct from hs.host_org_unit_id
  and n.owning_org_unit_id not in (
        select org_unit_id from scope s2 where s2.portfolio_id = p.id);

-- =============================================================================
-- 5. STRATEGIC CONTEXT
--    The tree gives one structural parent. Alignment covers the rest: a
--    programme that serves a second goal on another branch links here.
-- =============================================================================

create table charter (
  id                 uuid primary key default gen_random_uuid(),
  node_id            uuid not null references hierarchy_node (id) on delete cascade,
  version            int not null,
  problem_statement  text,
  value_proposition  text,
  strategy_narrative text,
  success_criteria   text,
  in_scope           text,
  out_of_scope       text,
  effective_from     date not null default current_date,
  superseded_at      timestamptz,
  authored_by        uuid references person (id) on delete set null,
  created_at         timestamptz not null default now(),
  constraint charter_version_uq unique (node_id, version)
);
create unique index charter_current_uq on charter (node_id) where superseded_at is null;

-- Secondary goal contribution, on top of the structural parent.
create table alignment (
  id                  uuid primary key default gen_random_uuid(),
  node_id             uuid not null references hierarchy_node (id) on delete cascade,
  goal_id             uuid not null references hierarchy_node (id) on delete cascade,
  contribution_weight int not null default 100 check (contribution_weight between 1 and 100),
  rationale           text,
  created_at          timestamptz not null default now(),
  constraint alignment_uq unique (node_id, goal_id),
  constraint alignment_not_self check (node_id <> goal_id)
);

create or replace function check_alignment_target() returns trigger as $$
begin
  if (select node_type from hierarchy_node where id = new.goal_id) <> 'goal' then
    raise exception 'Alignment must point at a goal node';
  end if;
  return new;
end;
$$ language plpgsql;
create trigger alignment_target before insert or update on alignment
  for each row execute function check_alignment_target();

create table role_assignment (
  id         uuid primary key default gen_random_uuid(),
  node_id    uuid not null references hierarchy_node (id) on delete cascade,
  person_id  uuid not null references person (id) on delete restrict,
  role       text not null,
  is_primary boolean not null default false,
  valid_from date not null default current_date,
  valid_to   date,
  constraint role_dates_ordered check (valid_to is null or valid_to >= valid_from)
);
create unique index role_assignment_primary_uq
  on role_assignment (node_id, role) where is_primary and valid_to is null;

-- Effort on a node by discipline. Feeds the resource mix on a scorecard, and
-- is what lets a department see the work it CONTRIBUTES to as well as owns.
create table resource_allocation (
  id            uuid primary key default gen_random_uuid(),
  node_id       uuid not null references hierarchy_node (id) on delete cascade,
  discipline_id uuid not null references discipline (id) on delete restrict,
  org_unit_id   uuid references org_unit (id) on delete set null,
  person_id     uuid references person (id) on delete set null,
  period_start  date not null,
  period_end    date not null,
  allocated_days numeric(8,2) not null check (allocated_days >= 0),
  constraint alloc_period_ordered check (period_end >= period_start)
);

-- =============================================================================
-- 6. GOVERNANCE — unchanged from v1 except the foreign key now points at
--    hierarchy_node, so a risk can sit on a goal as readily as on a project.
-- =============================================================================

create table milestone (
  id            uuid primary key default gen_random_uuid(),
  node_id       uuid not null references hierarchy_node (id) on delete cascade,
  name          text not null,
  baseline_date date,
  forecast_date date,
  actual_date   date,
  weight        numeric(6,2) not null default 1 check (weight > 0),
  is_gate       boolean not null default false,
  owner_id      uuid references person (id) on delete set null,
  created_at    timestamptz not null default now()
);

create trigger milestone_no_future_actuals
  before insert or update of actual_date on milestone
  for each row execute function no_future_actuals();

create table status_snapshot (
  id              uuid primary key default gen_random_uuid(),
  node_id         uuid not null references hierarchy_node (id) on delete cascade,
  period_end      date not null,
  overall_health  rag_status not null default 'not_reported',
  schedule_health rag_status not null default 'not_reported',
  budget_health   rag_status not null default 'not_reported',
  scope_health    rag_status not null default 'not_reported',
  resource_health rag_status not null default 'not_reported',
  progress_pct    numeric(5,2),
  computed_health rag_status,
  narrative       text,
  escalations     text,
  reported_by     uuid references person (id) on delete set null,
  submitted_at    timestamptz not null default now(),
  constraint status_snapshot_uq unique (node_id, period_end)
);

-- Scorecard results, stored per period so a past board pack can be defended.
create table score_snapshot (
  id           uuid primary key default gen_random_uuid(),
  node_id      uuid not null references hierarchy_node (id) on delete cascade,
  portfolio_id uuid references portfolio (id) on delete cascade,  -- for lens-level scores
  period_end   date not null,
  composite    numeric(5,2) not null,
  band         text not null,
  dimensions   jsonb not null,   -- {"schedule":{"score":66,"weight":20,"evidence":"..."}, ...}
  method_version text not null,  -- which weighting produced this
  computed_at  timestamptz not null default now(),
  constraint score_snapshot_uq unique (node_id, portfolio_id, period_end)
);

create table risk (
  id                uuid primary key default gen_random_uuid(),
  node_id           uuid not null references hierarchy_node (id) on delete cascade,
  kind              risk_kind not null default 'risk',
  reference         text,
  title             text not null,
  description       text,
  category          text,
  probability       int check (probability between 1 and 5),
  impact            int check (impact between 1 and 5),
  score             int generated always as (probability * impact) stored,
  exposure_amount   numeric(16,2),
  response          risk_response,
  mitigation_plan   text,
  state             risk_state not null default 'open',
  owner_id          uuid references person (id) on delete set null,
  raised_at         date not null default current_date,
  next_review_date  date,
  closed_at         date,
  escalated_from_id uuid references risk (id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint risk_not_own_parent check (escalated_from_id is distinct from id)
);

create table dependency (
  id                uuid primary key default gen_random_uuid(),
  predecessor_id    uuid not null references hierarchy_node (id) on delete cascade,
  successor_id      uuid not null references hierarchy_node (id) on delete cascade,
  kind              dependency_kind not null default 'finish_to_start',
  lag_days          int not null default 0,
  provider_owner_id uuid references person (id) on delete set null,
  consumer_owner_id uuid references person (id) on delete set null,
  description       text,
  needed_by_date    date,
  agreed_date       date,
  actual_date       date,
  state             dependency_state not null default 'requested',
  is_critical       boolean not null default false,
  linked_risk_id    uuid references risk (id) on delete set null,
  created_at        timestamptz not null default now(),
  constraint dependency_not_self check (predecessor_id <> successor_id),
  constraint dependency_uq unique (predecessor_id, successor_id, kind)
);

create or replace function check_dependency_cycle() returns trigger as $$
begin
  if new.state = 'cancelled' then return new; end if;
  if exists (
    with recursive reach (node) as (
      select new.successor_id
      union
      select d.successor_id from dependency d join reach r on d.predecessor_id = r.node
      where d.state <> 'cancelled'
    )
    select 1 from reach where node = new.predecessor_id
  ) then
    raise exception 'Dependency % -> % would create a cycle', new.predecessor_id, new.successor_id;
  end if;
  return new;
end;
$$ language plpgsql;
create trigger dependency_cycle_guard
  before insert or update of predecessor_id, successor_id, state on dependency
  for each row execute function check_dependency_cycle();

create table financial_line (
  id         uuid primary key default gen_random_uuid(),
  node_id    uuid not null references hierarchy_node (id) on delete cascade,
  kind       financial_kind not null,
  period_end date not null,
  amount     numeric(16,2) not null,
  cost_type  text,
  constraint financial_line_uq unique (node_id, kind, period_end, cost_type)
);

-- =============================================================================
-- 7. ROLL-UP
--    Depth is now variable, so progress recursion replaces v1's fixed three
--    levels. Leaves derive from milestones; everything above is a
--    budget-weighted mean of its children.
-- =============================================================================

create or replace function node_progress(p_id uuid) returns numeric as $$
declare
  kids int;
  result numeric;
begin
  select count(*) into kids from hierarchy_node where parent_id = p_id;

  if kids = 0 then
    select coalesce(
      round(sum(m.weight) filter (where m.actual_date is not null)
            / nullif(sum(m.weight), 0) * 100, 2),
      (select manual_progress_pct from hierarchy_node where id = p_id),
      0)
    into result
    from milestone m where m.node_id = p_id;
    return coalesce(result, 0);
  end if;

  select coalesce(round(
    sum(node_progress(c.id) * greatest(coalesce(c.budget_amount, 0), 1))
    / nullif(sum(greatest(coalesce(c.budget_amount, 0), 1)), 0), 2), 0)
  into result
  from hierarchy_node c where c.parent_id = p_id;

  return coalesce(result, 0);
end;
$$ language plpgsql stable;

create or replace view v_node_progress as
  select id as node_id, node_progress(id) as progress_pct from hierarchy_node;

-- Roll-up across the OTHER axis: everything a portfolio owns, regardless of
-- where it sits in the strategy tree.
create or replace view v_portfolio_rollup as
select
  p.id as portfolio_id,
  p.name,
  count(*) filter (where m.node_type = 'program') as programmes,
  count(*) filter (where m.node_type = 'project') as projects,
  sum(n.budget_amount) filter (where m.membership = 'owned')  as budget_owned,
  sum(n.budget_amount) filter (where m.membership = 'hosted') as budget_hosted_for_others,
  count(*) filter (where m.membership = 'hosted')             as nodes_hosted,
  count(*) filter (where m.is_embedded)                       as nodes_embedded_elsewhere,
  round(sum(node_progress(n.id) * greatest(coalesce(n.budget_amount,0),1))
          filter (where m.membership = 'owned')
        / nullif(sum(greatest(coalesce(n.budget_amount,0),1))
          filter (where m.membership = 'owned'),0), 2) as progress_pct,
  count(distinct a.goal_id)                       as goals_served
from portfolio p
join v_portfolio_member m on m.portfolio_id = p.id
join hierarchy_node n     on n.id = m.node_id
left join alignment a     on a.node_id = n.id
group by p.id, p.name;

-- Which goals a portfolio's work actually serves — structurally, by walking
-- up the tree, plus anything linked through alignment.
create or replace view v_portfolio_goal as
select distinct p.id as portfolio_id, g.id as goal_id, g.name as goal_name
from portfolio p
join v_portfolio_member m on m.portfolio_id = p.id
join hierarchy_node n     on n.id = m.node_id
join hierarchy_node g     on g.id = any(n.ancestors) and g.node_type = 'goal'
union
select distinct p.id, g.id, g.name
from portfolio p
join v_portfolio_member m on m.portfolio_id = p.id
join alignment a          on a.node_id = m.node_id
join hierarchy_node g     on g.id = a.goal_id;

create or replace function node_computed_health(p_id uuid) returns rag_status as $$
declare
  n hierarchy_node; top int; slip int; overdue int; at_risk int;
begin
  select * into n from hierarchy_node where id = p_id;
  if n.lifecycle_state in ('closed','cancelled') then return 'not_reported'; end if;

  -- risks anywhere in the subtree
  select coalesce(max(r.score),0) into top
  from risk r join hierarchy_node h on h.id = r.node_id
  where (h.id = p_id or p_id = any(h.ancestors)) and r.state in ('open','mitigating','escalated');

  slip := coalesce(n.forecast_end_date - n.baseline_end_date, 0);

  select count(*) into overdue from milestone m
  where m.node_id = p_id and m.actual_date is null
    and coalesce(m.forecast_date, m.baseline_date) < current_date;

  select count(*) into at_risk from dependency d
  join hierarchy_node h on h.id = d.successor_id
  where (h.id = p_id or p_id = any(h.ancestors)) and d.state = 'at_risk';

  if top >= 20 or slip > 30 then return 'red'; end if;
  if top >= 12 or slip > 7 or at_risk > 0 or overdue > 0 then return 'amber'; end if;
  return 'green';
end;
$$ language plpgsql stable;

-- =============================================================================
-- 8. INDEXES
-- =============================================================================

create index node_parent_idx      on hierarchy_node (parent_id);
create index node_type_idx        on hierarchy_node (node_type);
create index node_org_idx         on hierarchy_node (owning_org_unit_id);
create index node_ancestors_idx   on hierarchy_node using gin (ancestors);
create index node_state_idx       on hierarchy_node (lifecycle_state);

create index charter_node_idx     on charter (node_id);
create index alignment_node_idx   on alignment (node_id);
create index alignment_goal_idx   on alignment (goal_id);
create index role_node_idx        on role_assignment (node_id, role);
create index alloc_node_idx       on resource_allocation (node_id, period_start);
create index alloc_disc_idx       on resource_allocation (discipline_id);
create index milestone_node_idx   on milestone (node_id);
create index snapshot_node_idx    on status_snapshot (node_id, period_end desc);
create index score_node_idx       on score_snapshot (node_id, period_end desc);
create index risk_node_idx        on risk (node_id, state);
create index dep_pred_idx         on dependency (predecessor_id);
create index dep_succ_idx         on dependency (successor_id);
create index fin_node_idx         on financial_line (node_id, period_end desc);
create index person_org_idx       on person (org_unit_id);
create index person_disc_idx      on person (discipline_id);
create index org_parent_idx       on org_unit (parent_id);
