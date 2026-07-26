/* The one that matters most: does the built file actually load, evaluated the
   way a browser evaluates it — one script, once, nothing stripped? Every other
   suite dissects the app; this one takes it whole. Two failure modes are
   simulated because both have happened for real. */

const H = require('./harness');
let F = 0;
const s = H.suite('00 — the built file loads');

s.heading('normal load');
const clean = H.loadWhole();
s.ok('no uncaught error', !clean.err, clean.err && clean.err.message);
s.ok('the view rendered', clean.html.length > 10000, clean.html.length + ' chars');
s.ok('no diagnostic panel', !clean.html.includes('could not start'));
s.ok('real content is present', /Dashboard|Goals|Portfolio/.test(clean.html));

s.heading('a model symbol goes missing');
const missing = H.loadWhole(src => src
  .replace('var nodesOfType =', 'var nodesOfType_X =')
  .replace('var raidFor =', 'var raidFor_X ='));
s.ok('caught rather than thrown', !missing.err, missing.err && missing.err.message);
s.ok('reported on the page', missing.html.includes('could not start'));
s.ok('names nodesOfType', missing.html.includes('nodesOfType'));
s.ok('names raidFor', missing.html.includes('raidFor'));

s.heading('a view throws while rendering');
const boom = H.loadWhole(src => src.replace('function vDash(){',
  'function vDash(){ throw new Error("boom in vDash");'));
s.ok('caught rather than thrown', !boom.err, boom.err && boom.err.message);
s.ok('shows the real message', boom.html.includes('boom in vDash'));

s.heading('packaging invariants');
const raw = H.appSource();
s.ok('wrapped so nothing depends on global scope', raw.trim().startsWith('(function()'));
s.ok('no closing tag inside the script', !raw.includes('</script'));
s.ok('model is inlined', raw.includes('var nodesOfType'));

F = s.done();
module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
