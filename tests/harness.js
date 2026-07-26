/* =============================================================================
   Test harness.

   The application is a single self-contained HTML file, so the suites load it
   the way a browser does rather than importing modules. Two ways in:

     loadApp(returnExpr)  strips the IIFE wrapper and the startup guard, then
                          evaluates the body with a stubbed DOM and hands back
                          whichever internals the suite asks for.
     loadWhole(mutate)    evaluates the whole file, unmodified, in a fresh
                          context — this is the one that would catch a scope
                          or wrapper problem, so it must not be shortcut.

   Suites that only exercise the data model require ../src/model.js directly.
   ============================================================================= */

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const APP = path.join(ROOT, 'index.html');
const MODEL = path.join(ROOT, 'src', 'model.js');

/* ---- the built file ------------------------------------------------------ */
function scriptBlocks(html){
  return html.match(/<script(?![^>]*src=)[^>]*>([\s\S]*?)<\/script>/g) || [];
}
function appSource(){
  const html = fs.readFileSync(APP, 'utf8');
  const ext = (html.match(/<script[^>]*src=/g) || []).length;
  const blocks = scriptBlocks(html);
  if(ext !== 0) throw new Error(ext + ' external script tags; the file must stand alone');
  if(blocks.length !== 1) throw new Error(blocks.length + ' inline script blocks; must be exactly 1');
  return blocks[0].replace(/^<script[^>]*>/, '').replace(/<\/script>$/, '').trim();
}
function appBody(){
  const src = appSource();
  const open = src.indexOf('{', src.indexOf('(function()')) + 1;
  const close = src.lastIndexOf('})();');
  return src.slice(open, close);
}

/* ---- DOM stub ------------------------------------------------------------ */
function stubNode(dataset){
  return {
    dataset: dataset || {},
    classList:{toggle(){}, add(){}, remove(){}, contains:() => false},
    style:{}, innerHTML:'', textContent:'', value:'', checked:false, disabled:false,
    selectionStart:0, addEventListener(){}, setSelectionRange(){}, focus(){},
    closest:() => null, querySelector:() => null, querySelectorAll:() => [],
    scrollIntoView(){}, replaceWith(){}, getAttribute:() => null,
    hasAttribute:() => false, setAttribute(){}, appendChild(){}, removeChild(){},
  };
}
function stubGlobals(target, store){
  const keep = store || {};
  const get = k => keep[k] || (keep[k] = stubNode());
  target.window = {scrollTo(){}, print(){}, matchMedia:() => ({matches:false})};
  target.document = {
    querySelector:get, querySelectorAll:() => [], getElementById:k => get('#' + k),
    addEventListener(){}, createElement:() => stubNode(),
    body:{appendChild(){}, removeChild(){}, classList:{add(){}, remove(){}}},
    activeElement:null, fonts:{ready:Promise.resolve()},
  };
  target.requestAnimationFrame = () => {};
  target.setTimeout = target.setTimeout || (() => {});
  target.clearTimeout = target.clearTimeout || (() => {});
  target.Blob = function(){};
  target.URL = {createObjectURL:() => '', revokeObjectURL(){}};
  target.confirm = () => true;
  return keep;
}

/* Strip the startup block so a suite drives render() itself rather than
   having it fire on load with whatever state happens to be default. */
const STARTUP = /\ntry \{\n  var missing = selfCheck\(\);[\s\S]*$/;

/**
 * Evaluate the app body and return the named internals.
 * @param {string} returnExpr comma-separated names, e.g. 'S,N,render'
 */
function loadApp(returnExpr){
  const store = stubGlobals(global);
  const body = appBody().replace(STARTUP, '\n');
  /* Always expose the session plumbing, whatever the suite asked for, so the
     harness can sign in. Repeated keys in an object literal are legal — the
     last wins — so this is safe even when a suite lists them itself. */
  const always = 'S, SESSION, AUTH, signIn, signOut, isSignedIn';
  const fn = new Function(body + '\nreturn {' + returnExpr + ', ' + always + '};');
  const api = fn();
  api.__dom = store;
  return api;
}

/**
 * Evaluate the whole file exactly as a browser would: one script, once, in a
 * fresh context. Optionally mutate the source first to simulate a failure.
 */
function loadWhole(mutate){
  const store = {};
  const sandbox = {console, Date, Math, Object, Array, String, Number, JSON, Set, Map,
    isNaN, parseInt, parseFloat, Error, RegExp, Promise};
  stubGlobals(sandbox, store);
  const ctx = vm.createContext(sandbox);
  let src = appSource();
  if(mutate) src = mutate(src);
  let err = null;
  try { vm.runInContext(src, ctx, {filename:'index.html'}); } catch(e){ err = e; }
  return {err, html:(store['#view'] && store['#view'].innerHTML) || '', ctx};
}

/* The app now starts signed out. Most suites want to be past that, so this
   signs in and resets the per-session state a suite would otherwise inherit. */
function signInAs(api, email){
  const r = api.signIn(email || 'ines.duarte@meridian.example', 'meridian');
  if(!r.ok) throw new Error('harness could not sign in as ' + email + ': ' + r.why);
  api.S.rec = null; api.S.pf = null; api.S.sel = [];
  api.S.fnDefaultFor = null;
  api.S.si = {email:'', pass:'', byeName:null};
  return r;
}

function loadModel(){
  delete require.cache[require.resolve(MODEL)];
  return require(MODEL);
}

/* ---- assertions ---------------------------------------------------------- */
function suite(title){
  let failures = 0;
  const out = {
    heading(text){ console.log('\n  ' + text); return out; },
    ok(name, pass, extra){
      if(!pass) failures++;
      console.log((pass ? '    ok   ' : '    FAIL ') + name + (extra && !pass ? '  — ' + extra : ''));
      return out;
    },
    /** asserts a render function returns real markup rather than throwing */
    renders(name, fn, min){
      try {
        const html = fn();
        return out.ok(name, typeof html === 'string' && html.length > (min || 150),
          'returned ' + (html ? html.length + ' chars' : typeof html));
      } catch(e){ return out.ok(name, false, e.message); }
    },
    /** runs fn over every item, reporting once */
    each(name, items, fn){
      const bad = [];
      items.forEach(x => { try { if(!fn(x)) bad.push(String(x)); } catch(e){ bad.push(x + ': ' + e.message); } });
      return out.ok(name + ' (' + items.length + ')', bad.length === 0, bad.slice(0, 3).join(' | '));
    },
    done(){
      console.log('\n  ' + title + ': ' + (failures ? failures + ' failure(s)' : 'all passed'));
      return failures;
    },
    get failures(){ return failures; },
  };
  console.log('\n' + title);
  console.log('='.repeat(title.length));
  return out;
}

module.exports = {loadApp, loadWhole, loadModel, signInAs, suite, stubNode, appSource, appBody, ROOT, APP, MODEL};
