const H = require('./harness');
const R = H.loadApp(`S,SESSION,N,render,can,activeTenant,inTenant,currentUser`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
console.log('--- cross-tenant guard ---');
R.SESSION.user='u1'; R.SESSION.impersonating=null; R.SESSION.tenantOverride='T1';
R.S.rec='K-PJ1';                       // a Kestrel record while viewing Northwind
R.render();
t('a record from another tenant is dropped', R.S.rec===null);
R.S.pf='PF-KES-CH'; R.render();
t('a portfolio from another tenant is dropped', R.S.pf===null);
R.SESSION.tenantOverride='T2'; R.S.rec='K-PJ1'; R.render();
t('and kept once the tenant matches', R.S.rec==='K-PJ1');
R.SESSION.tenantOverride='T1'; R.S.rec=null;
console.log('\n--- every role can render the app without throwing ---');
['u1','u2','u4','u6','u13','u15'].forEach(u=>{
  R.SESSION.user=u; R.SESSION.impersonating=null;
  try{ R.render(); t('  '+R.currentUser().name+' ('+R.currentUser().role+')', true); }
  catch(e){ F++; console.log('  FAIL',u,e.message); }});
R.SESSION.user='u1';


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
