#!/usr/bin/env node
/* Runs every suite in this directory in order and exits non-zero if any fails,
   so continuous integration can gate a merge on it.

   Each suite is spawned in its own process. They mutate the in-memory model as
   they go — deciding approvals, creating records, ending troubleshoot sessions
   — so sharing one process would let one suite's leftovers decide another
   suite's result. */

const {execFileSync} = require('child_process');
const fs = require('fs');
const path = require('path');

const dir = __dirname;
const suites = fs.readdirSync(dir)
  .filter(f => /^\d\d-.*\.js$/.test(f))
  .sort();

if(!suites.length){
  console.error('No suites found in ' + dir);
  process.exit(1);
}

let failed = [];
const started = Date.now();

suites.forEach(f => {
  try {
    const out = execFileSync(process.execPath, [path.join(dir, f)], {encoding:'utf8'});
    process.stdout.write(out);
  } catch(e){
    if(e.stdout) process.stdout.write(e.stdout);
    if(e.stderr) process.stderr.write(e.stderr);
    failed.push(f);
  }
});

const secs = ((Date.now() - started) / 1000).toFixed(1);
console.log('\n' + '='.repeat(60));
if(failed.length){
  console.log(suites.length - failed.length + ' of ' + suites.length + ' suites passed in ' + secs + 's');
  console.log('FAILED: ' + failed.join(', '));
  process.exit(1);
}
console.log('All ' + suites.length + ' suites passed in ' + secs + 's');
