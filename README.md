# Meridian — portfolio management prototype

A working prototype of a strategy-led portfolio management platform. Goals sit
under business functions; strategies, sub-strategies, programmes and
initiatives sit under goals; and a portfolio is a lens over a business function
rather than a container.

**This is a prototype, not a product.** Read [What this is not](#what-this-is-not)
before you show it to anyone or put data in it.

---

Deployment steps for this repository are in **[DEPLOY.md](DEPLOY.md)**.

## Quick start

```bash
git clone git@github.com:desobraltd/meridianportfolio.git
cd meridianportfolio
open index.html          # macOS — or just double-click it
```

`index.html` is entirely self-contained: one file, no build step to view it, no
server, no network. Open it from disk and it works.

To make changes:

```bash
python3 src/build.py     # regenerate index.html from src/
node tests/run.js        # run all 12 suites
```

---

## Layout

```
index.html                  the application — generated, do not edit directly
src/
  model.js                  data model, scoring, roll-up, access control
  app-src.tmpl              the interface — build input, not a page
  build.py                  inlines model.js into app-src.tmpl → index.html
  patch.py                  assert-or-die string patching helper
tests/
  harness.js                loads the built file with a stubbed DOM
  00-loads.js               the built file loads and self-reports failures
  01-…-11-…                 feature suites
  run.js                    runs everything, exits non-zero on failure
db/
  schema-v2.sql             the Postgres schema this is modelled on
  schema.sql                the earlier version, kept for reference
.github/workflows/
  tests.yml                 CI on every push and pull request
  pages.yml                 deploy to GitHub Pages from main
```

### Do not edit `index.html`

It is generated. Edit `src/app-src.tmpl` or `src/model.js` and run
`python3 src/build.py`. CI fails the build if `index.html` is out of date with
`src/`, so a direct edit will be caught rather than silently overwritten later.

---

## Why one file

The model and the interface are inlined into a single `<script>` block wrapped
in a function. This is deliberate, and it is the fix for three separate
failures during development:

1. An external `<script src="model.js">` does not resolve when the file is
   opened from disk or rendered in a viewer that only has the one file.
2. Two script blocks are not safe either — some sandboxes isolate each block,
   so a top-level `const` in the first is invisible to the second.
3. The model's top-level declarations are rewritten from `const` to `var` at
   build time, so they are hoisted and function-scoped rather than lexical.

`build.py` asserts all three invariants and refuses to write a file that
breaks them. So does CI.

---

## Deploying for testing

### One-time setup

1. Push this repository to `desobraltd/meridianportfolio`.
2. **Settings → Pages → Build and deployment → Source: GitHub Actions.**
   This has to be set before the first deploy, or the workflow fails with
   *"Pages is not enabled for this repository"*.
3. Push to `main`, or run the *Deploy to Pages* workflow by hand from the
   Actions tab.

The site will be at **https://desobraltd.github.io/meridianportfolio/**

It serves from a subpath rather than the domain root, which is fine here: the
page has no relative references at all. The only external requests are to
Google Fonts, over https.

### Suggested flow

| Branch | What happens |
|---|---|
| any branch | `tests.yml` runs the suites and uploads the built page as an artifact |
| pull request into `main` | same, and the artifact is downloadable from the run for review |
| `main` | `pages.yml` builds, tests, then publishes |

Nothing reaches the Pages URL unless the suites pass first.

To review a change without merging it, open the workflow run on the pull
request, download the `meridian-<sha>` artifact and open the file. That is
usually faster than spinning up a preview environment for a static page.

### If you want a separate staging URL

GitHub Pages serves one site per repository. The options, roughly in order of
effort:

- **Two repositories** — `meridianportfolio-staging` alongside
  `meridianportfolio`, each with its own Pages site. Crude, but ten minutes.
- **One repository, two paths** — change `pages.yml` to copy `main` to
  `_site/index.html` and a `staging` branch to `_site/staging/index.html`.
- **Netlify or Cloudflare Pages** — both give per-branch preview URLs out of
  the box for a static file, with no build configuration.

---

## Tests

```bash
node tests/run.js            # everything
node tests/00-loads.js       # one suite
```

Twelve suites, around 250 page renders. They are worth keeping because they
have caught real problems that reviewing the diff did not: a breadcrumb that
threw on two new record types, records leaking across a tenant boundary,
milestones with achievement dates in the future, a resource mix that
contradicted the team it was derived from, and one person allocated 23 days a
week.

`00-loads.js` is the important one. It evaluates the whole file the way a
browser does — one script, once, nothing stripped — and also simulates two
failure modes to prove the application reports them on the page rather than
dying silently in the console.

---

## What this is not

Please read this before sharing the URL.

- **There is no backend.** Everything lives in memory. Refresh the page and
  every change you made is gone. Nothing is saved, anywhere.
- **There is no authentication.** The *View as* control in the top right lets
  anybody become a super admin. It exists so the four roles can be
  demonstrated. It is not a login and it is not a security boundary.
- **Multi-tenancy is modelled, not enforced.** Tenant separation is real in the
  data model and there are tests for it, but with no server there is nothing
  actually preventing access.
- **Integrations are simulated.** The Oracle and Workday connectors have real
  configuration, field mappings and validation, but no network call is made.
  The interface says so in each place.
- **Do not put real company data in it.** A public GitHub Pages site is public.
  If you need to share it with real figures, make the repository private and
  use a Pages site restricted to your organisation, or host it somewhere behind
  your own authentication.

### What to use it for

Reviewing the model and the interface with people who will use the thing:
whether the hierarchy matches how you actually work, whether the scoring
weights are defensible, whether the approval levels sit at the right
thresholds, whether the reports say what a board needs. Those are the
questions this can answer, and they are the expensive ones to get wrong.

### What comes next for a real build

The schema in `db/schema-v2.sql` is the serious artefact here — it encodes the
hierarchy rules, the tenant boundary, the roll-up and the constraints. A real
implementation needs, roughly in order:

1. Postgres with that schema, plus tables for approvals, gates, budget lines
   and audit, which exist in `model.js` but not yet in the SQL.
2. An API and real authentication with the four roles.
3. Persistence for what is currently in-memory state.
4. The two outstanding items from the prototype: data export and import with
   templates, and alternative list views.
