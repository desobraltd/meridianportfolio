# Working on this

## The one rule

`index.html` is generated. Edit `src/app-src.tmpl` or `src/model.js`, then:

    python3 src/build.py && node tests/run.js

CI fails if `index.html` is out of date with `src/`, so a direct edit will be
caught. It would otherwise be silently overwritten by the next build.

## Patching the template

`src/app-src.tmpl` is large. When editing it from a script, use `src/patch.py`
rather than `str.replace`:

    from patch import sub, insert_before, require
    s = sub(s, old, new, 'what this edit does')

Plain `str.replace` returns the text unchanged when the anchor does not match,
which silently does nothing. That caused three separate failures during
development — an entire block of form code was dropped once, and a startup
guard landed inside an event handler another time. `sub` exits loudly instead.

## Adding a test

Suites live in `tests/` and are picked up by filename, `NN-name.js`. Use the
harness:

    const H = require('./harness');
    const R = H.loadApp('S,N,render,vDash');   // the internals you need
    const s = H.suite('12 — my feature');
    s.ok('it does the thing', R.something() === expected);
    const F = s.done();
    module.exports = F;
    if (require.main === module) process.exit(F ? 1 : 0);

Suites run in separate processes because they mutate the in-memory model —
approving things, creating records, ending troubleshoot sessions. Sharing one
process would let one suite's leftovers decide another suite's result.

## Things that have bitten before

- Two `<script>` blocks. Some sandboxes isolate each block's scope, so the
  model becomes invisible to the interface. Keep it to one.
- Editing the seed data without re-running the suites. Over-allocated people,
  milestones achieved in the future and mixes summing to 101 have all shipped
  and been caught afterwards.
- Adding a record type without adding it to `MODULES`. The breadcrumb looks up
  the type there and throws on every tab if it is absent.
