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
s.ok('the view rendered', clean.html.length > 1500, clean.html.length + ' chars');
s.ok('no diagnostic panel', !clean.html.includes('could not start'));
/* Signed out is the correct first screen — the shell must not be exposed. */
s.ok('it is the sign-in page', /Sign in/.test(clean.html));
s.ok('honest about not being real auth', clean.html.includes('no real authentication'));
s.ok('the application itself is not rendered', !/Group portfolio office/.test(clean.html));

s.heading('a model symbol goes missing');
const missing = H.loadWhole(src => src
  .replace('var nodesOfType =', 'var nodesOfType_X =')
  .replace('var raidFor =', 'var raidFor_X ='));
s.ok('caught rather than thrown', !missing.err, missing.err && missing.err.message);
s.ok('reported on the page', missing.html.includes('could not start'));
s.ok('names nodesOfType', missing.html.includes('nodesOfType'));
s.ok('names raidFor', missing.html.includes('raidFor'));

s.heading('a view throws while rendering');
/* vSignIn is on the startup path now that the app opens signed out, so this is
   the one that proves a render failure is reported rather than swallowed. */
const boom = H.loadWhole(src => src.replace('function vSignIn(){',
  'function vSignIn(){ throw new Error("boom in vSignIn");'));
s.ok('caught rather than thrown', !boom.err, boom.err && boom.err.message);
s.ok('shows the real message', boom.html.includes('boom in vSignIn'));

s.heading('the signed-out page is not squashed into the sidebar column');
/* The shell is a two-column grid. Hiding the rail with display:none drops the
   content into the 222px column instead of widening it, which shipped once and
   made the sign-in page about one word wide. */
const css = require('fs').readFileSync(H.APP, 'utf8').match(/<style[^>]*>([\s\S]*?)<\/style>/g).join('');
s.ok('shell is a grid', /\.shell\{display:grid/.test(css));
s.ok('signed out collapses that grid', /\.nochrome \.shell\{display:block/.test(css));
s.ok('sign-in lays out in two panels', /\.signin\{[^}]*grid-template-columns/.test(css));
s.ok('and stacks on a narrow screen', /max-width:920px/.test(css));
s.ok('the form has a real width', /\.signin \.card\{width:100%;max-width:\d+px\}/.test(css));

s.heading('packaging invariants');
const raw = H.appSource();
s.ok('wrapped so nothing depends on global scope', raw.trim().startsWith('(function()'));
s.ok('no closing tag inside the script', !raw.includes('</script'));
s.ok('model is inlined', raw.includes('var nodesOfType'));

F = s.done();
module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
