-- =============================================================================
-- Portfolio Management Platform - Postgres schema
--
-- Structure:
--   1. Extensions, enums, helpers
--   2. Reference data (business areas, people)
--   3. Strategy (themes, goals)
--   4. Delivery hierarchy (delivery_entity supertype + portfolio/program/project)
--   5. Strategic context (charter, alignment, role assignment)
--   6. Timeline (milestones, baselines)
--   7. Governance (status snapshots, risks, issues, dependencies)
--   8. Money and value (financials, benefits)
--   9. Derived views (progress rollup, computed health)
--  10. Indexes
--
-- Target: Postgres 14+.
-- =============================================================================

create extension if not exists pgcrypto;

-- =============================================================================
-- 1. ENUMS AND HELPERS
-- =============================================================================

create type entity_kind        as enum ('portfolio', 'program', 'project');
create type rag_status         as enum ('green', 'amber', 'red', 'not_reported');
create type lifecycle_state    as enum ('proposed', 'approved', 'active', 'on_hold', 'closed', 'cancelled');
create type dependency_kind    as enum ('finish_to_start', 'start_to_start', 'finish_to_finish', 'start_to_finish');
create type dependency_state   as enum ('requested', 'accepted', 'rejected', 'at_risk', 'delivered', 'cancelled');
create type risk_kind          as enum ('risk', 'issue');
create type risk_state         as enum ('open', 'mitigating', 'closed', 'realised', 'escalated');
create type risk_response      as enum ('avoid', 'mitigate', 'transfer', 'accept', 'exploit');
create type financial_kind     as enum ('budget', 'forecast', 'actual', 'committed');

-- Keeps updated_at honest without relying on the application layer.
create or replace function set_updated_at() returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- =============================================================================
-- 2. REFERENCE DATA
-- =============================================================================

create table business_area (
  id          uuid primary key default gen_random_uuid(),
  name        text not null unique,
  code        text unique,
  parent_id   uuid references business_area (id) on delete set null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table person (
  id           uuid primary key default gen_random_uuid(),
  full_name    text not null,
  email        citext,
  job_title    text,
  business_area_id uuid references business_area (id) on delete set null,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

-- citext needs its own extension; fall back to text + lower() index if unwanted.
create extension if not exists citext;
create unique index person_email_uq on person (email) where email is not null;

-- =============================================================================
-- 3. STRATEGY
-- =============================================================================

create table strategic_theme (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  narrative     text,
  horizon_start date,
  horizon_end   date,
  owner_id      uuid references person (id) on delete set null,
  is_active     boolean not null default true,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

-- A goal is a measurable outcome. Keep it separate from the delivery work that
-- serves it: one goal is normally served by several portfolios, and goals
-- outlive the programs set up to chase them.
create table goal (
  id             uuid primary key default gen_random_uuid(),
  theme_id       uuid references strategic_theme (id) on delete set null,
  parent_goal_id uuid references goal (id) on delete set null,
  statement      text not null,
  measure        text,              -- e.g. "Straight-through processing rate"
  baseline_value numeric,
  target_value   numeric,
  unit           text,
  target_date    date,
  owner_id       uuid references person (id) on delete set null,
  is_active      boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),
  constraint goal_not_own_parent check (parent_goal_id is distinct from id)
);

-- =============================================================================
-- 4. DELIVERY HIERARCHY
-- =============================================================================

-- Supertype. Everything that can carry risks, dependencies, milestones and
-- status lives here, which is what lets those tables use real foreign keys
-- instead of untyped (scope_type, scope_id) pairs.
create table delivery_entity (
  id                  uuid primary key default gen_random_uuid(),
  entity_type         entity_kind not null,

  name                text not null,
  code                text unique,
  description         text,
  lifecycle_state     lifecycle_state not null default 'proposed',

  -- Timeline. Baseline is what was committed; forecast is what we now believe;
  -- actual is what happened. Never overwrite baseline - rebaseline instead
  -- (see entity_baseline below), or slippage silently disappears.
  baseline_start_date date,
  baseline_end_date   date,
  forecast_start_date date,
  forecast_end_date   date,
  actual_start_date   date,
  actual_end_date     date,

  budget_amount       numeric(16,2),   -- also used to weight progress rollup
  currency            char(3) not null default 'GBP',

  -- The owner's own RAG call. Compare against v_computed_health, don't replace it.
  reported_health     rag_status not null default 'not_reported',
  manual_progress_pct numeric(5,2) check (manual_progress_pct between 0 and 100),

  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),

  constraint delivery_entity_id_type_uq unique (id, entity_type),
  constraint baseline_dates_ordered check (baseline_end_date >= baseline_start_date),
  constraint forecast_dates_ordered check (forecast_end_date >= forecast_start_date),
  constraint actual_dates_ordered   check (actual_end_date   >= actual_start_date)
);

create trigger delivery_entity_touch before update on delivery_entity
  for each row execute function set_updated_at();

create table portfolio (
  id               uuid primary key,
  entity_type      entity_kind not null default 'portfolio'
                     check (entity_type = 'portfolio'),
  business_area_id uuid references business_area (id) on delete set null,
  foreign key (id, entity_type)
    references delivery_entity (id, entity_type) on delete cascade,
  -- Needed by the composite key trick on project below.
  constraint portfolio_id_uq unique (id)
);

create table program (
  id           uuid primary key,
  entity_type  entity_kind not null default 'program'
                 check (entity_type = 'program'),
  portfolio_id uuid not null references portfolio (id) on delete restrict,
  foreign key (id, entity_type)
    references delivery_entity (id, entity_type) on delete cascade,
  -- Lets project prove its program sits in the same portfolio it claims.
  constraint program_id_portfolio_uq unique (id, portfolio_id)
);

-- A project belongs to a portfolio ALWAYS, and to a program OPTIONALLY.
--
-- portfolio_id is stored even when program_id is set. That denormalisation is
-- deliberate: "everything in portfolio X" stays a single indexed read instead
-- of a hierarchy walk, and portfolio dashboards are the hottest query you have.
--
-- The composite foreign key below enforces the integrity that denormalisation
-- would otherwise cost you: if program_id is set, the referenced program must
-- belong to the same portfolio. Because the default MATCH SIMPLE skips the
-- check when any column is null, a direct-to-portfolio project (program_id
-- null) passes freely. No trigger required.
create table project (
  id           uuid primary key,
  entity_type  entity_kind not null default 'project'
                 check (entity_type = 'project'),
  portfolio_id uuid not null references portfolio (id) on delete restrict,
  program_id   uuid,
  foreign key (id, entity_type)
    references delivery_entity (id, entity_type) on delete cascade,
  foreign key (program_id, portfolio_id)
    references program (id, portfolio_id) on delete restrict
);

-- Rebaselining is a governance event, not an UPDATE.
create table entity_baseline (
  id            uuid primary key default gen_random_uuid(),
  entity_id     uuid not null references delivery_entity (id) on delete cascade,
  version       int not null,
  start_date    date,
  end_date      date,
  budget_amount numeric(16,2),
  reason        text not null,
  approved_by   uuid references person (id) on delete set null,
  approved_at   timestamptz not null default now(),
  constraint entity_baseline_version_uq unique (entity_id, version)
);

-- =============================================================================
-- 5. STRATEGIC CONTEXT
-- =============================================================================

-- Problem statement / value proposition / strategy narrative. Versioned,
-- because "what did we say we were solving when this was funded?" is a
-- question that gets asked at every stage gate.
create table charter (
  id                 uuid primary key default gen_random_uuid(),
  entity_id          uuid not null references delivery_entity (id) on delete cascade,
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
  constraint charter_version_uq unique (entity_id, version)
);

-- Only one live charter per entity.
create unique index charter_current_uq
  on charter (entity_id) where superseded_at is null;

-- Many-to-many between delivery work and goals. contribution_weight lets you
-- ask the question that matters: how much of this goal is actually covered by
-- funded work, and which portfolio owns the biggest slice of it?
create table alignment (
  id                  uuid primary key default gen_random_uuid(),
  entity_id           uuid not null references delivery_entity (id) on delete cascade,
  goal_id             uuid not null references goal (id) on delete cascade,
  contribution_weight int not null default 100
                        check (contribution_weight between 1 and 100),
  rationale           text,
  created_at          timestamptz not null default now(),
  constraint alignment_uq unique (entity_id, goal_id)
);

-- Function lead, sponsor, portfolio manager, finance partner, and so on.
-- A table rather than columns: you keep history when people move roles, and
-- you can have two leads for one function without a schema change.
create table role_assignment (
  id         uuid primary key default gen_random_uuid(),
  entity_id  uuid not null references delivery_entity (id) on delete cascade,
  person_id  uuid not null references person (id) on delete restrict,
  role       text not null,   -- 'function_lead', 'sponsor', 'portfolio_manager', ...
  is_primary boolean not null default false,
  valid_from date not null default current_date,
  valid_to   date,
  constraint role_dates_ordered check (valid_to is null or valid_to >= valid_from)
);

-- One primary holder per role per entity at a time.
create unique index role_assignment_primary_uq
  on role_assignment (entity_id, role)
  where is_primary and valid_to is null;

-- =============================================================================
-- 6. TIMELINE
-- =============================================================================

create table milestone (
  id            uuid primary key default gen_random_uuid(),
  entity_id     uuid not null references delivery_entity (id) on delete cascade,
  name          text not null,
  description   text,
  baseline_date date,
  forecast_date date,
  actual_date   date,
  weight        numeric(6,2) not null default 1 check (weight > 0),
  is_gate       boolean not null default false,   -- stage gate / board decision
  owner_id      uuid references person (id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger milestone_touch before update on milestone
  for each row execute function set_updated_at();

-- =============================================================================
-- 7. GOVERNANCE
-- =============================================================================

-- One row per entity per reporting period. Without these you can only ever
-- show today's position; portfolio reviews run almost entirely on trend and on
-- "what changed since last month".
create table status_snapshot (
  id                uuid primary key default gen_random_uuid(),
  entity_id         uuid not null references delivery_entity (id) on delete cascade,
  period_end        date not null,

  overall_health    rag_status not null default 'not_reported',
  schedule_health   rag_status not null default 'not_reported',
  budget_health     rag_status not null default 'not_reported',
  scope_health      rag_status not null default 'not_reported',
  resource_health   rag_status not null default 'not_reported',

  progress_pct      numeric(5,2) check (progress_pct between 0 and 100),
  computed_health   rag_status,   -- snapshot of the rules engine at the time

  narrative         text,
  key_achievements  text,
  next_period_focus text,
  escalations       text,

  reported_by       uuid references person (id) on delete set null,
  submitted_at      timestamptz not null default now(),
  constraint status_snapshot_period_uq unique (entity_id, period_end)
);

create table risk (
  id                  uuid primary key default gen_random_uuid(),
  entity_id           uuid not null references delivery_entity (id) on delete cascade,
  kind                risk_kind not null default 'risk',
  reference           text,
  title               text not null,
  description         text,
  category            text,   -- 'delivery', 'technical', 'financial', 'regulatory', ...

  probability         int check (probability between 1 and 5),
  impact              int check (impact between 1 and 5),
  score               int generated always as (probability * impact) stored,
  exposure_amount     numeric(16,2),   -- expected financial cost if realised

  response            risk_response,
  mitigation_plan     text,
  contingency_plan    text,

  state               risk_state not null default 'open',
  owner_id            uuid references person (id) on delete set null,
  raised_at           date not null default current_date,
  target_closure_date date,
  next_review_date    date,
  closed_at           date,

  -- Escalation keeps the trail: a project risk promoted to programme level
  -- points back at where it started.
  escalated_from_id   uuid references risk (id) on delete set null,

  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now(),
  constraint risk_not_own_parent check (escalated_from_id is distinct from id)
);

create trigger risk_touch before update on risk
  for each row execute function set_updated_at();

-- A directed edge between any two delivery entities, at any level. The
-- cross-portfolio ones are what executives actually want surfaced.
create table dependency (
  id                uuid primary key default gen_random_uuid(),
  predecessor_id    uuid not null references delivery_entity (id) on delete cascade,
  successor_id      uuid not null references delivery_entity (id) on delete cascade,
  kind              dependency_kind not null default 'finish_to_start',
  lag_days          int not null default 0,

  -- An owner on each side. A dependency with one owner is a wish.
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
  updated_at        timestamptz not null default now(),
  constraint dependency_not_self check (predecessor_id <> successor_id),
  constraint dependency_uq unique (predecessor_id, successor_id, kind)
);

create trigger dependency_touch before update on dependency
  for each row execute function set_updated_at();

-- Cycle prevention. Walk forward from the proposed successor; if we can reach
-- the proposed predecessor, the new edge would close a loop.
create or replace function check_dependency_cycle() returns trigger as $$
begin
  if new.state = 'cancelled' then
    return new;
  end if;

  if exists (
    with recursive reach (node) as (
      select new.successor_id
      union
      select d.successor_id
      from dependency d
      join reach r on d.predecessor_id = r.node
      where d.state <> 'cancelled'
    )
    select 1 from reach where node = new.predecessor_id
  ) then
    raise exception 'Dependency % -> % would create a cycle',
      new.predecessor_id, new.successor_id;
  end if;

  return new;
end;
$$ language plpgsql;

create trigger dependency_cycle_guard
  before insert or update of predecessor_id, successor_id, state on dependency
  for each row execute function check_dependency_cycle();

-- =============================================================================
-- 8. MONEY AND VALUE
-- =============================================================================

create table financial_line (
  id          uuid primary key default gen_random_uuid(),
  entity_id   uuid not null references delivery_entity (id) on delete cascade,
  kind        financial_kind not null,
  period_end  date not null,
  amount      numeric(16,2) not null,
  currency    char(3) not null default 'GBP',
  cost_type   text,   -- 'capex', 'opex', 'contingency', ...
  note        text,
  created_at  timestamptz not null default now(),
  constraint financial_line_uq unique (entity_id, kind, period_end, cost_type)
);

-- Closes the loop from the value proposition back to the goal it claimed to
-- serve. Without this, "value proposition" is a field nobody ever revisits.
create table benefit (
  id               uuid primary key default gen_random_uuid(),
  entity_id        uuid not null references delivery_entity (id) on delete cascade,
  goal_id          uuid references goal (id) on delete set null,
  name             text not null,
  description      text,
  measure          text,
  unit             text,
  baseline_value   numeric,
  target_value     numeric,
  is_financial     boolean not null default false,
  realisation_start date,
  realisation_end   date,
  owner_id         uuid references person (id) on delete set null,
  created_at       timestamptz not null default now()
);

create table benefit_measurement (
  id           uuid primary key default gen_random_uuid(),
  benefit_id   uuid not null references benefit (id) on delete cascade,
  period_end   date not null,
  actual_value numeric not null,
  note         text,
  recorded_at  timestamptz not null default now(),
  constraint benefit_measurement_uq unique (benefit_id, period_end)
);

-- =============================================================================
-- 9. DERIVED VIEWS
-- =============================================================================

-- A project's parent is its program if it has one, otherwise its portfolio.
create or replace view v_entity_parent as
  select pg.id as entity_id, pg.portfolio_id as parent_id
  from program pg
  union all
  select pr.id, coalesce(pr.program_id, pr.portfolio_id)
  from project pr;

-- Project progress derives from milestones where they exist, and falls back to
-- a manually entered figure. Never let anyone type progress at portfolio level.
create or replace view v_project_progress as
select
  pr.id as entity_id,
  coalesce(
    (select round(sum(m.weight) filter (where m.actual_date is not null)
                  / nullif(sum(m.weight), 0) * 100, 2)
     from milestone m where m.entity_id = pr.id),
    de.manual_progress_pct,
    0
  )::numeric(5,2) as progress_pct
from project pr
join delivery_entity de on de.id = pr.id;

-- Roll-up is weighted by budget, not a flat average. A GBP 50k project should
-- not drag the portfolio number as hard as a GBP 5m one.
create or replace view v_program_progress as
select
  pg.id as entity_id,
  coalesce(
    round(sum(vp.progress_pct * greatest(coalesce(cde.budget_amount, 0), 1))
          / nullif(sum(greatest(coalesce(cde.budget_amount, 0), 1)), 0), 2),
    0
  )::numeric(5,2) as progress_pct
from program pg
left join project pr        on pr.program_id = pg.id
left join delivery_entity cde on cde.id = pr.id
left join v_project_progress vp on vp.entity_id = pr.id
group by pg.id;

create or replace view v_portfolio_progress as
with child as (
  select pg.portfolio_id, pg.id as child_id
  from program pg
  union all
  select pr.portfolio_id, pr.id
  from project pr
  where pr.program_id is null      -- direct children only; the rest roll up via program
)
select
  p.id as entity_id,
  coalesce(
    round(sum(coalesce(pgp.progress_pct, prp.progress_pct, 0)
              * greatest(coalesce(cde.budget_amount, 0), 1))
          / nullif(sum(greatest(coalesce(cde.budget_amount, 0), 1)), 0), 2),
    0
  )::numeric(5,2) as progress_pct
from portfolio p
left join child c              on c.portfolio_id = p.id
left join delivery_entity cde  on cde.id = c.child_id
left join v_program_progress pgp on pgp.entity_id = c.child_id
left join v_project_progress prp on prp.entity_id = c.child_id
group by p.id;

create or replace view v_entity_progress as
  select entity_id, progress_pct from v_project_progress
  union all
  select entity_id, progress_pct from v_program_progress
  union all
  select entity_id, progress_pct from v_portfolio_progress;

-- The rules-based health call. Kept deliberately separate from the owner's
-- reported_health: the gap between the two is the signal worth putting on a
-- dashboard, because it is how you catch work that is green on the outside.
create or replace view v_computed_health as
select
  de.id as entity_id,
  de.reported_health,
  ep.progress_pct,
  (select count(*) from risk r
    where r.entity_id = de.id and r.state in ('open','mitigating') and r.score >= 15
  ) as severe_risk_count,
  (select count(*) from dependency d
    where d.successor_id = de.id and d.state = 'at_risk'
  ) as at_risk_dependency_count,
  (select count(*) from milestone m
    where m.entity_id = de.id and m.actual_date is null
      and coalesce(m.forecast_date, m.baseline_date) < current_date
  ) as overdue_milestone_count,
  case
    when de.baseline_end_date is not null and de.forecast_end_date is not null
      then de.forecast_end_date - de.baseline_end_date
  end as schedule_variance_days,
  case
    when de.lifecycle_state in ('closed','cancelled') then 'not_reported'::rag_status

    when (select count(*) from risk r
           where r.entity_id = de.id and r.state in ('open','mitigating') and r.score >= 20) > 0
      or coalesce(de.forecast_end_date - de.baseline_end_date, 0) > 30
      or (select count(*) from milestone m
           where m.entity_id = de.id and m.actual_date is null
             and coalesce(m.forecast_date, m.baseline_date) < current_date - 30) > 0
      then 'red'::rag_status

    when (select count(*) from risk r
           where r.entity_id = de.id and r.state in ('open','mitigating') and r.score >= 12) > 0
      or coalesce(de.forecast_end_date - de.baseline_end_date, 0) > 7
      or (select count(*) from dependency d
           where d.successor_id = de.id and d.state = 'at_risk') > 0
      or (select count(*) from milestone m
           where m.entity_id = de.id and m.actual_date is null
             and coalesce(m.forecast_date, m.baseline_date) < current_date) > 0
      then 'amber'::rag_status

    else 'green'::rag_status
  end as computed_health
from delivery_entity de
left join v_entity_progress ep on ep.entity_id = de.id;

-- Cross-portfolio dependencies: the exec view.
create or replace view v_cross_portfolio_dependency as
select
  d.*,
  pp.portfolio_id as predecessor_portfolio_id,
  sp.portfolio_id as successor_portfolio_id
from dependency d
join lateral (
  select coalesce(pr.portfolio_id, pg.portfolio_id, po.id) as portfolio_id
  from delivery_entity de
  left join project   pr on pr.id = de.id
  left join program   pg on pg.id = de.id
  left join portfolio po on po.id = de.id
  where de.id = d.predecessor_id
) pp on true
join lateral (
  select coalesce(pr.portfolio_id, pg.portfolio_id, po.id) as portfolio_id
  from delivery_entity de
  left join project   pr on pr.id = de.id
  left join program   pg on pg.id = de.id
  left join portfolio po on po.id = de.id
  where de.id = d.successor_id
) sp on true
where pp.portfolio_id is distinct from sp.portfolio_id
  and d.state not in ('delivered', 'cancelled');

-- =============================================================================
-- 10. INDEXES
-- =============================================================================

create index delivery_entity_type_idx     on delivery_entity (entity_type);
create index delivery_entity_state_idx    on delivery_entity (lifecycle_state);
create index program_portfolio_idx        on program (portfolio_id);
create index project_portfolio_idx        on project (portfolio_id);
create index project_program_idx          on project (program_id) where program_id is not null;

create index charter_entity_idx           on charter (entity_id);
create index alignment_goal_idx           on alignment (goal_id);
create index alignment_entity_idx         on alignment (entity_id);
create index role_assignment_entity_idx   on role_assignment (entity_id, role);
create index role_assignment_person_idx   on role_assignment (person_id);

create index milestone_entity_idx         on milestone (entity_id);
create index milestone_due_idx            on milestone (coalesce(forecast_date, baseline_date))
                                             where actual_date is null;

create index status_snapshot_entity_idx   on status_snapshot (entity_id, period_end desc);
create index risk_entity_state_idx        on risk (entity_id, state);
create index risk_score_idx               on risk (score desc) where state in ('open','mitigating');
create index dependency_predecessor_idx   on dependency (predecessor_id);
create index dependency_successor_idx     on dependency (successor_id);
create index dependency_state_idx         on dependency (state) where state not in ('delivered','cancelled');

create index financial_line_entity_idx    on financial_line (entity_id, period_end desc);
create index benefit_entity_idx           on benefit (entity_id);
create index benefit_goal_idx             on benefit (goal_id) where goal_id is not null;
create index goal_theme_idx               on goal (theme_id);
