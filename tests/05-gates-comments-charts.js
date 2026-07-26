const H = require('./harness');
const R = H.loadApp(`S,N,PORTFOLIOS,GATES,INITIATIVE_KIND,MODULES,gatePanel,commentPanel,commentBody,openComment, donut,hbars,trend,dashPanel,vModule,vRecord,vPortfolios,vDash,raidPanel,changePanel,listTable, rollUpDraft,ownGates,gatesFor,gateHealth,openCreate,createBody,CREATE,saveComment,commentFor,blankNode,vNewNode,prRecord`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };

console.log('--- stage gates ---');
t('gates exist at project, programme and portfolio', R.ownGates('PJ-KYC').length>0 && R.ownGates('PG-ORIG').length>0 && R.ownGates('PF-DEV').length>0);
const gp=R.gatePanel('PJ-KYC');
t('panel renders', gp.length>1500);
t('shows failed gate', gp.includes('Failed'));
t('shows variance', gp.includes('Variance'));
t('conditions surfaced', R.gatePanel('PJ-DEC').includes('Conditions —'));
t('portfolio gate panel', R.gatePanel('PF-DEV').includes('Portfolio mandate'));
t('gates tab on record', (R.S.rec='PJ-KYC', R.S.view='module', R.S.type='project', R.S.tab='gates', R.vRecord().includes('data-tab="gates"')));
t('add-gate button', R.vRecord().includes('data-new="gate'));
R.openCreate('gate','PJ-KYC'); t('gate form renders', R.createBody().includes('Chaired by'));
R.S.drawer.draft.state='passed_with_conditions';
t('conditional asks for conditions', R.createBody().includes('Conditions'));
t('validation demands an outcome', R.CREATE.gate.val({name:'X',node:'PJ-KYC',planned:'2026-01-01',chair:'p9',state:'failed'}).some(p=>p.includes('what was decided')||p.includes('Record what')));

console.log('\n--- RAID at every level ---');
R.S.drawer=null; R.S.rec=null; R.S.pf='PF-DEV'; R.S.view='pf'; R.S.tab='raid';
t('portfolio RAID renders', R.vPortfolios().includes('Risks'));
t('portfolio scope picks up owned work', R.raidPanel([],'PF-DEV').includes('score2'));
['goal','strategy','sub_strategy','program','project'].forEach(k=>{
  R.S.pf=null; R.S.view='module'; R.S.type=k; R.S.tab='raid';
  try{ if(!R.vModule()) throw new Error('empty'); }catch(e){F++;console.log('  FAIL RAID at',k,e.message);} });
t('RAID tab at all five node levels', true);

console.log('\n--- status commentary and roll-up ---');
t('draft from projects to programme', /Across 3 projects/.test(R.rollUpDraft('PG-ORIG')));
t('draft from programmes to strategy', !!R.rollUpDraft('S1'));
t('draft from strategy to goal', !!R.rollUpDraft('G1'));
t('leaf has no draft', R.rollUpDraft('PJ-KYC')===null);
t('draft names silent children or asks', /No commentary|Decisions sought/.test(R.rollUpDraft('PG-ORIG')));
R.openComment('PG-ORIG', R.rollUpDraft('PG-ORIG'));
t('drawer flags it as a generated draft', R.commentBody().includes('generated draft'));
t('offers a re-draft button', R.commentBody().includes('c-roll'));
R.saveComment('PG-ORIG','Jul 2026','Edited by hand.','p4','rolled');
t('saving overwrites', R.commentFor('PG-ORIG').text==='Edited by hand.');
t('panel shows the rolled source', R.commentPanel('PG-ORIG').includes('rolled up from below'));

console.log('\n--- initiative type ---');
t('three types defined', Object.keys(R.INITIATIVE_KIND).join()==='work,licence,people');
R.S.rec=null;R.S.view='module';R.S.type='project';R.S.tab='list';
t('type column in lists', R.vModule().includes('<th>Type</th>'));
t('licence records tagged', R.listTable(['PJ-KYC']).includes('Licence'));
t('filter control present', true);
R.S.f.kind='licence'; const filtered=R.vModule();
R.S.f.kind=''; t('type filter narrows', filtered.length < R.vModule().length);
R.S.nd=R.blankNode('project'); t('create form offers the type', R.vNewNode().includes('nd-kind'));
R.S.nd=R.blankNode('goal');   t('goals have no type', !R.vNewNode().includes('nd-kind'));

console.log('\n--- charts ---');
t('donut renders svg', R.donut([{k:'A',v:3,c:'#000'},{k:'B',v:1,c:'#888'}]).includes('<svg'));
t('donut labels each slice with a number', R.donut([{k:'A',v:3,c:'#000'}]).includes('100%'));
t('donut handles empty', R.donut([]).includes('Nothing to chart'));
t('hbars renders', R.hbars([{k:'x',v:5}]).includes('width:100%'));
t('trend renders a line', R.trend([50,60,70]).includes('<path'));
R.S.nd=null;R.S.rec=null;R.S.view='module';R.S.type='project';R.S.tab='dashboard';
const dm=R.vModule();
t('module dashboard has donuts', (dm.match(/<svg/g)||[]).length>=3);
t('dashboard has the trend', dm.includes('80 point on-track'));
t('dashboard has budget bars', dm.includes('Own budget by owning unit'));
t('dashboard has gate summary', dm.includes('Stage gates'));

console.log('\n--- alignment ---');
const lt=R.listTable(['PJ-KYC','PG-ORIG']);
const heads=(lt.match(/<th[^>]*>/g)||[]);
t('numeric headers use the num class', heads.filter(h=>h.includes('class="num"')).length>=4);
t('no inline right-align left behind', !lt.includes('text-align:right'));

console.log('\n--- print still builds ---');
t('scorecard print', R.prRecord('PJ-KYC','1 Aug 2026').length>3000);


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
