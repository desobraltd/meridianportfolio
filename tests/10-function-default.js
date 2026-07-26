const H = require('./harness');
const R = H.loadApp(`AUTH,S,SESSION,N,ORG,PEOPLE,USERS,render,applyFunctionDefault,myFunction,matchesFunction, vDash,vModule,renderFilters,nodesOfType,activeTenant,currentUser,functionOf`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const as=u=>{ R.SESSION.user=u; R.SESSION.impersonating=null; R.AUTH.signedIn=true; R.S.fnDefaultFor=null; };

console.log('--- the default follows the account ---');
as('u7'); R.render();                     // Maya, Customer
t('tenant user opens on their own function', R.S.f.org==='OU-CUS', R.S.f.org);
as('u8'); R.render();                     // Elena, Data & AI
t('a different user, a different function', R.S.f.org==='OU-DAI', R.S.f.org);
as('u4'); R.render();                     // Amara, Development
t('tenant admin too', R.S.f.org==='OU-DEV', R.S.f.org);
as('u1'); R.render();                     // super admin, no person
t('platform accounts see everything', R.S.f.org==='');
as('u2'); R.render();
t('system admin likewise', R.S.f.org==='');

console.log('\n--- it is a default, not a lock ---');
as('u7'); R.render();
R.S.f.org=''; R.render();
t('clearing it holds across renders', R.S.f.org==='');
R.render(); R.render();
t('and keeps holding', R.S.f.org==='');
R.S.f.org='OU-DAI'; R.render();
t('choosing another one holds too', R.S.f.org==='OU-DAI');

console.log('\n--- but resets when the context changes ---');
as('u8'); R.render();
t('switching account re-applies', R.S.f.org==='OU-DAI');
R.S.f.org=''; R.render();
R.SESSION.tenantOverride='T2'; R.S.fnDefaultFor=null; R.render();
t('switching tenant re-applies', R.S.f.org===''||R.ORG[R.S.f.org]);
R.SESSION.tenantOverride='T1';
as('u1'); R.SESSION.tenantOverride='T1'; R.render();

console.log('\n--- the filter means the right thing ---');
t('a function sees work it owns', R.matchesFunction('PJ-KYC','OU-SEC'));
t('and everything under its goals', R.matchesFunction('PJ-KYC','OU-CUS'));
t('strategies are not dropped', R.matchesFunction('S1','OU-CUS') && !R.N['S1'].owner);
t('unrelated work is excluded', !R.matchesFunction('PJ-LIN','OU-CUS'));
as('u7'); R.render();
const scoped=R.nodesOfType('project',R.S.f).length;
R.S.f.org=''; R.render();
const all=R.nodesOfType('project',R.S.f).length;
t('the filter actually narrows', scoped<all, scoped+' of '+all);

console.log('\n--- the dashboard says what it is showing ---');
as('u7'); R.render(); R.S.view='dash';
const d=R.vDash();
t('names the function', d.includes('Customer'));
t('explains the scope', d.includes('plus everything under the goals'));
t('says it is your own', d.includes('opens here by default'));
t('offers a way out', d.includes('id="fn-all"'));
R.S.f.org=''; const d2=R.vDash();
t('unfiltered reverts to the group view', d2.includes('Group portfolio office') && !d2.includes('id="fn-all"'));
as('u1'); R.S.view='dash'; R.render();
t('super admin dashboard is unfiltered', R.vDash().includes('Group portfolio office'));


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
