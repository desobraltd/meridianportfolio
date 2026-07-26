const H = require('./harness');
const R = H.loadApp(`AUTH,S,SESSION,N,APPROVALS,APPROVAL_LEVEL,APPROVAL_TYPE,TENANTS,USERS,CHANGES,GATES, vApprovals,bulkBar,troubleshootBar,troubleshootBody,approvalStrip,listTable,vRecord,vPlatform,render, requiredLevel,canApproveAt,myApprovals,pendingApprovals,decideApproval,createApproval,blockedByOwnRequest, bulkApply,BULK,startTroubleshoot,endTroubleshoot,troubleshoot,readOnlyNow,validateTroubleshoot, actingRole,activeTenant,canEdit,currentUser,can,openTroubleshoot`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const g=(n,fn)=>{ try{ const h=fn(); t(n,typeof h==='string'&&h.length>150); }catch(e){F++;console.log('  FAIL',n,'—',e.message);} };
const as=u=>{ R.SESSION.user=u; R.SESSION.impersonating=null; R.AUTH.signedIn=true; };
as('u1'); R.SESSION.tenantOverride='T1';

console.log('--- approvals ---');
g('page renders', R.vApprovals);
['mine','pending','raised','done'].forEach(k=>{ R.S.appr=k; g('  tab '+k, R.vApprovals); });
R.S.appr='mine';
t('seven approval types', Object.keys(R.APPROVAL_TYPE).length===7);
t('three levels', Object.keys(R.APPROVAL_LEVEL).length===3);
t('page explains how the level is decided', R.vApprovals().includes('How the level is decided'));
console.log('--- level scales with size ---');
t('small change is portfolio', R.requiredLevel('change','PJ-KYC',40,0)==='portfolio');
t('large change is board', R.requiredLevel('change','PJ-KYC',340,0)==='board');
t('long change is board', R.requiredLevel('change','PJ-KYC',0,90)==='board');
t('programme gate is board, project gate is portfolio',
  R.requiredLevel('gate','PG-ORIG')==='board' && R.requiredLevel('gate','PJ-DEC')==='portfolio');
t('thresholds are per tenant', (()=>{R.SESSION.tenantOverride='T2';
  const a=R.requiredLevel('change','K-PJ1',150,0); R.SESSION.tenantOverride='T1';
  return a==='board' && R.requiredLevel('change','PJ-KYC',150,0)==='portfolio';})());

console.log('--- separation of duties ---');
as('u4');
const own=R.APPROVALS.find(a=>a.state==='pending'&&a.raisedBy==='p1');
t('own request excluded from my queue', !R.myApprovals().some(a=>a.id===own.id));
t('deciding it is refused', R.decideApproval(own.id,'approved','').why.toLowerCase().includes('somebody else'));
as('u5');
const before=(R.CHANGES.find(c=>c.id==='C-077')||{}).state;
const res=R.decideApproval(own.id,'approved','Agreed.');
t('another admin can decide it', res.ok);
t('approving actually changed the change', before!=='approved' && R.CHANGES.find(c=>c.id==='C-077').state==='approved');
as('u6');
t('tenant user cannot decide a board item',
  !R.canApproveAt('board','PG-ORIG') && R.canApproveAt('lead','PG-ORIG'));
as('u1');

console.log('--- approval strips on the record ---');
R.S.rec='PJ-DEC'; R.S.view='module'; R.S.type='project'; R.S.tab='gates';
t('gate tab shows the pending gate approval', R.vRecord().includes('Awaiting'));
R.S.tab='budget'; g('budget tab with a strip', R.vRecord);
R.S.tab='overview'; g('overview with a strip', R.vRecord);
R.S.rec=null;

console.log('--- bulk actions ---');
R.S.sel=[];
t('no bar when nothing is selected', R.bulkBar()==='');
R.S.sel=['PJ-KYC','PJ-DEC'];
const bb=R.bulkBar();
t('bar appears', bb.includes('2 selected'));
t('offers health, owner, state and submit',
  bb.includes('data-bulk="health"')&&bb.includes('data-bulk="owner"')&&bb.includes('data-bulk="state"')&&bb.includes('data-bulk="submit"'));
t('list renders checkboxes', R.listTable(['PJ-KYC']).includes('data-sel="PJ-KYC"'));
let r=R.bulkApply('health',['PJ-KYC','PJ-DEC'],'amber');
t('bulk health applied', r.done.length===2 && R.N['PJ-KYC'].reported==='amber');
r=R.bulkApply('submit',['PJ-ONB']);
t('bulk submit raises an approval', r.done.length===1 && R.APPROVALS.some(a=>a.node==='PJ-ONB'&&a.state==='pending'));
r=R.bulkApply('submit',['PJ-ONB']);
t('and refuses a duplicate', r.skipped.length===1 && r.skipped[0][1].includes('awaiting'));
as('u6');
r=R.bulkApply('health',['PJ-TRAIN'],'green');
t('skips records you cannot edit', r.skipped.length===1);
as('u1'); R.S.sel=[];

console.log('--- troubleshoot ---');
t('reason is required', R.validateTroubleshoot({tenant:'T2',reason:'x',minutes:30}).some(p=>p.includes('not a reason')));
R.startTroubleshoot({tenant:'T2',reason:'Ticket KES-1184, roll-up figure disputed',minutes:30,readOnly:true});
t('tenant pinned', R.activeTenant()==='T2');
t('super admin drops to tenant admin', R.actingRole()==='tenant_admin');
t('read only blocks edits', !R.canEdit('K-PJ1'));
t('and blocks approving', !R.canApproveAt('board','K-PJ1'));
t('banner shown', R.troubleshootBar().includes('Troubleshooting'));
t('bulk bar disabled', (R.S.sel=['K-PJ1'], R.bulkBar()).includes('read-only'));
R.endTroubleshoot();
t('ending restores the role', R.actingRole()==='super_admin');
R.SESSION.tenantOverride='T1';
R.startTroubleshoot({tenant:'T2',reason:'Ticket KES-1190, needs a correction',minutes:15,readOnly:false});
t('write session allows edits', R.canEdit('K-PJ1'));
R.endTroubleshoot(); R.SESSION.tenantOverride='T1';
R.openTroubleshoot('T2'); g('troubleshoot form', R.troubleshootBody);
R.S.drawer=null;


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
