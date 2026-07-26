# Deploying `desobraltd/meridianportfolio`

Target URL: **https://desobraltd.github.io/meridianportfolio/**

---

## 1. Push

If the repository on GitHub is empty:

```bash
cd meridianportfolio
git init -b main
git add -A
git commit -m "Portfolio management prototype: model, app, tests, CI"
git remote add origin git@github.com:desobraltd/meridianportfolio.git
git push -u origin main
```

If it already has commits, pull first:

```bash
git remote add origin git@github.com:desobraltd/meridianportfolio.git
git pull --rebase origin main
git push -u origin main
```

> The workflows watch `main`. If your default branch is `master`, either rename
> it (`git branch -m master main`) or change the `branches:` line in both files
> under `.github/workflows/`.

---

## 2. Turn Pages on

**Settings → Pages → Build and deployment → Source → GitHub Actions.**

Do this *before* the first deploy. If Pages has never been enabled, the deploy
job fails with *"Get Pages site failed"* or *"Pages is not enabled for this
repository"*, which reads like a permissions problem but is not.

You do not need to pick a branch or a folder — the workflow supplies the
artifact.

---

## 3. Watch the first run

Actions tab. Two workflows fire on a push to `main`:

| Workflow | What it does |
|---|---|
| **Tests** | Rebuilds `index.html` from `src/`, checks it matches what was committed, checks the packaging invariants, runs all 12 suites, uploads the built page as an artifact |
| **Deploy to Pages** | Builds, runs the suites again, publishes |

First run takes two or three minutes, most of it installing Node and Python.
The deploy job prints the live URL when it finishes.

---

## 4. Check it

Open https://desobraltd.github.io/meridianportfolio/ and confirm:

- the sidebar and dashboard render rather than an error panel
- **View as** in the top right switches between the four roles
- the tenant selector switches between Northwind, Kestrel and Halden

If you get a blank page, open the browser console. The application catches its
own startup failures and prints the reason into the page, so a truly blank
screen means something upstream — usually Pages serving a stale cache. Give it
a minute and hard-refresh.

---

## Day-to-day

```bash
# make a change
vi src/app-src.tmpl          # or src/model.js

# rebuild and test
npm run verify               # == python3 src/build.py && node tests/run.js

git add -A && git commit -m "..." && git push
```

Never edit `index.html` directly — it is generated, and CI fails the build if
it does not match `src/`.

### Reviewing a change before it goes live

```bash
git checkout -b some-change
# ...
git push -u origin some-change
```

Open a pull request. **Tests** runs on it. To look at the result, open the
workflow run, scroll to *Artifacts*, download `meridian-<sha>` and open the
HTML file. That is quicker than standing up a preview environment for a single
static page.

Merge to `main` when you are happy, and Pages updates.

---

## Making it private

A GitHub Pages site on a public repository is public, and this build has no
authentication — the *View as* control lets anyone become a super admin. If you
intend to put anything resembling real data in it:

- Make the repository private, then **Settings → Pages → Visibility → Private**.
  This requires GitHub Enterprise Cloud; on Team or Free a private repository
  simply cannot publish Pages.
- Otherwise host the single file behind your own authentication. It is one
  static file with no backend, so almost anything will serve it — an S3 bucket
  behind Cloudfront with an authoriser, Netlify with password protection, or an
  internal web server.

Until then, treat the URL as public and keep the data illustrative.

---

## If something fails

**"index.html is out of date with src/"** — somebody edited the generated file.
Run `python3 src/build.py`, commit the result.

**A suite fails** — run `node tests/run.js` locally for the same output. Each
suite can be run on its own, for example `node tests/07-roles-and-tenancy.js`.

**Deploy succeeds but the page is stale** — Pages caches hard. Hard-refresh, or
append `?v=2` to the URL to confirm.
