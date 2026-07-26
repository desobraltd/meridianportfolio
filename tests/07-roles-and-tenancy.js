const H = require('./harness');
const R = H.loadApp(`AUTH,S,SESSION,N,USERS,TENANTS,ROLES,ROLE_ORDER,CAPS,AUDIT,MODULES, vProfile,vSettings,vAccess,vPlatform,identityBar,renderNav,render,vDash,vModule,vPortfolios,vRef, can,canEdit,actingRole,activeTenant,currentUser,isPlatform,outranks,tN,tORG,tPEOPLE,tPORTFOLIOS, nodesOfType,tenantStats,startImpersonation,stopImpersonation,setUserRole,setTenantActive, validateUser,createUser,validateTenant,createTenant,openCreate,createBody,CREATE`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const g=(n,fn)=>{ try{ const h=fn(); t(n,typeof h==='string'&&h.length>200); }catch(e){F++;console.log('  FAIL',n,'—',e.message);} };
const as=(u)=>{ R.SESSION.user=u; R.SESSION.impersonating=null; R.AUTH.signedIn=true; };

console.log('--- the four roles ---');
R.ROLE_ORDER.forEach((r,i)=>t('  '+R.ROLES[r].label+' ranks '+i, R.ROLES[r].rank===i));
t('reach decreases down the list',
  R.ROLES.super_admin.caps.length > R.ROLES.tenant_admin.caps.length &&
  R.ROLES.tenant_admin.caps.length > R.ROLES.tenant_user.caps.length);
as('u2'); t('system admin cannot read tenant records', !R.can('record.view'));
t('but outranks a tenant admin', R.outranks('system_admin','tenant_admin'));
as('u4'); t('tenant admin cannot touch tenants', !R.can('platform.tenants'));
as('u6'); t('tenant user cannot create records', !R.can('record.create'));
t('tenant user can comment', R.can('comment.write'));
t('tenant user edits where named', R.canEdit('PG-ORIG') && !R.canEdit('PJ-TRAIN'));
as('u1');

console.log('\n--- tenant isolation ---');
R.SESSION.tenantOverride='T1'; const t1=R.nodesOfType('project').length;
R.SESSION.tenantOverride='T2'; const t2=R.nodesOfType('project').length;
t('switching tenant changes the data', t1!==t2, t1+' vs '+t2);
t('org units scoped', Object.keys(R.tORG()).length===2);
t('people scoped', Object.keys(R.tPEOPLE()).length===3);
t('portfolios scoped', Object.keys(R.tPORTFOLIOS()).length===2);
['dash','pf','ref'].forEach(v=>{ R.S.view=v; R.S.rec=null; R.S.pf=null; R.S.tab='dashboard';
  try{ (v==='dash'?R.vDash:v==='pf'?R.vPortfolios:R.vRef)(); }catch(e){F++;console.log('  FAIL T2',v,e.message);} });
t('every view renders on a small tenant', true);
R.SESSION.tenantOverride='T3';
R.S.view='module'; R.S.type='project'; R.S.tab='list';
t('empty module shows an empty state', R.vModule().includes('Nothing matches')||R.vModule().includes('Nothing recorded'));
R.SESSION.tenantOverride='T1';

console.log('\n--- pages ---');
g('profile', R.vProfile);
g('settings', R.vSettings);
g('access', R.vAccess);
g('platform', R.vPlatform);
g('identity bar', R.identityBar);
['personal','tenant','system','platform'].forEach(sc=>{ R.S.settings=sc; g('  settings/'+sc, R.vSettings); });
R.S.settings='personal';
t('profile lists capabilities', R.vProfile().includes('What this role can do'));
t('access shows the full matrix', R.vAccess().includes('What each role can do'));
t('platform lists tenants', R.vPlatform().includes('Northwind Bank') && R.vPlatform().includes('Kestrel'));
t('platform has the audit log', R.vPlatform().includes('Audit'));

console.log('\n--- pages adapt to the role ---');
as('u4'); t('tenant admin sees no platform settings', !R.vSettings().includes('data-settings="platform"'));
t('tenant admin access page is tenant-only', !R.vAccess().includes('Ines Duarte'));
as('u6'); const sv=R.vSettings();
t('tenant user gets personal settings only', !sv.includes('data-settings="tenant"'));
t('tenant user profile still renders', R.vProfile().length>1000);
as('u2'); R.S.settings='system'; g('  system admin settings', R.vSettings);
as('u1'); R.S.settings='personal';

console.log('\n--- impersonation ---');
const before=R.AUDIT.length;
R.startImpersonation('u13');
t('acting user changes', R.currentUser().name==='Orla Byrne');
t('tenant follows them', R.activeTenant()==='T2');
t('banner shown', R.identityBar().includes('Acting as'));
t('logged against both names', R.AUDIT.length>before && R.AUDIT[0].who==='Ines Duarte');
R.stopImpersonation();
t('stopping restores', R.currentUser().name==='Ines Duarte');
R.SESSION.tenantOverride='T1';

console.log('\n--- guard rails ---');
as('u4');
t('cannot grant above your own role', R.validateUser({name:'X',email:'x@y.com',role:'super_admin'}).some(p=>p.includes('above your own')));
t('tenant role needs a tenant', R.validateUser({name:'X',email:'x@y.com',role:'tenant_user'}).some(p=>p.includes('needs a tenant')));
t('platform role rejects a tenant', R.validateUser({name:'X',email:'x@y.com',role:'system_admin',tenant:'T1'}).some(p=>p.includes('not tied')));
t('duplicate email rejected', R.validateUser({name:'X',email:'amara.osei@example.com',role:'tenant_user',tenant:'T1'}).some(p=>p.includes('already has an account')));
as('u1');
t('duplicate tenant code rejected', R.validateTenant({name:'New',code:'NWB',seats:10,region:'Ireland'}).some(p=>p.includes('taken')));
t('bad tenant code rejected', R.validateTenant({name:'New',code:'nw',seats:10,region:'Ireland'}).some(p=>p.includes('three capitals')));
R.openCreate('user',''); g('invite form', R.createBody);
R.openCreate('tenant',''); g('new tenant form', R.createBody);


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
