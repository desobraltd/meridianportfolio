const H = require('./harness');
const R = H.loadApp(`S,N,LEVEL,MODULES,PORTFOLIOS,ORG,vNewNode,blankNode,openCreate,createBody,CREATE, validateNode,createNode,vModule,vRecord,vRef,vPortfolios,vDash,ndPath,ndDerived,ndChecklist`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const g=(n,fn)=>{ try{ const h=fn(); t(n,typeof h==='string'&&h.length>100); }catch(e){F++;console.log('  FAIL',n,'—',e.message);} };

console.log('--- the create page, all five types ---');
['goal','strategy','sub_strategy','program','project'].forEach(k=>{
  R.S.nd=R.blankNode(k); R.S.ndShow=false; g('  '+R.LEVEL[k], R.vNewNode); });

console.log('--- with validation errors showing ---');
['goal','project'].forEach(k=>{ R.S.nd=R.blankNode(k); R.S.ndShow=true; g('  '+R.LEVEL[k]+' with errors', R.vNewNode); });
R.S.nd=R.blankNode('project'); R.S.nd.parent='PG-ORIG'; R.S.nd.owner='OU-DAI'; R.S.ndShow=true;
t('  owned/hosted shown in the path', R.ndPath().includes('hosted'));
R.S.nd.ms=[['A milestone','2026-06-01','']];
g('  with a milestone row', R.vNewNode);

console.log('\n--- every drawer create form ---');
Object.keys(R.CREATE).forEach(k=>{ R.openCreate(k,'PJ-KYC'); g('  '+k, R.createBody); });

console.log('\n--- drawer forms with errors surfaced ---');
Object.keys(R.CREATE).forEach(k=>{ R.openCreate(k,'');
  R.S.drawer.probs = R.CREATE[k].val(R.S.drawer.draft);
  try{ const h=R.createBody(); if(!h) throw new Error('empty'); }catch(e){F++;console.log('  FAIL',k,e.message);} });
t('  all render with problems attached', true);

console.log('\n--- the New buttons appear where they should ---');
R.S.nd=null; R.S.rec=null; R.S.pf=null; R.S.view='module'; R.S.type='project';
R.S.tab='list';   t('  module list has New project', R.vModule().includes('data-new="node:project'));
R.S.tab='raid';   const rh=R.vModule();
t('  RAID has all four', ['risk','issue','action','decision'].every(k=>rh.includes('data-new="'+k)));
R.S.tab='change'; t('  change tab has New change request', R.vModule().includes('data-new="change'));
R.S.rec='PG-ORIG'; R.S.tab='overview';
t('  a programme offers Add project', R.vRecord().includes('data-new="node:project'));
R.S.rec='G1'; t('  a goal offers Add strategy', R.vRecord().includes('data-new="node:strategy'));
R.S.rec=null; R.S.view='ref';
const rf=R.vRef();
t('  reference data has all three', ['org','discipline','person'].every(k=>rf.includes('data-new="'+k)));
R.S.view='pf'; R.S.pf=null; R.S.tab='list';
t('  portfolios has New portfolio', R.vPortfolios().includes('data-new="portfolio'));


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
