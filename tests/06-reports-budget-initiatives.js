const H = require('./harness');
const R = H.loadApp(`S,N,PORTFOLIOS,LEVEL,INITIATIVE,budgetPanel,reportPanel,buildReport,reportsFor,REPORTS, initiativeFacts,vRecord,vPortfolios,vNewNode,blankNode,vModule,allocation,budgetVariance, plannedTotal,initiativeCost,validateNode,createNode,openCreate,createBody,CREATE,printDoc,setBudgetMode`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const g=(n,fn)=>{ try{ const h=fn(); t(n,typeof h==='string'&&h.length>200); }catch(e){F++;console.log('  FAIL',n,'—',e.message);} };

console.log('--- reports ---');
t('four types defined', Object.keys(R.REPORTS).join()==='status,business,closure,handover');
['status','business','closure','handover'].forEach(k=>g('  '+k+' for a project', ()=>R.buildReport(k,'PJ-KYC')));
g('  status for a programme', ()=>R.buildReport('status','PG-ORIG'));
g('  status for a portfolio', ()=>R.buildReport('status','PF-DEV'));
g('  business case for a licence', ()=>R.buildReport('business','LI-IDV'));
g('  business case for a people request', ()=>R.buildReport('business','PE-DAI'));
t('closure lists what is still open', R.buildReport('closure','PJ-KYC').includes('What is still open'));
t('closure warns when incomplete', R.buildReport('closure','PJ-KYC').includes('not complete'));
t('handover lists licences transferring', R.buildReport('handover','PG-EVID').includes('Licences and agreements'));
t('business case pulls the charter', R.buildReport('business','PJ-KYC').includes('The problem'));
t('business case shows the goal measures', R.buildReport('business','PJ-KYC').includes('To target'));
t('closure not offered for a goal', !R.reportsFor('G1').some(([k])=>k==='closure'));
t('portfolio gets status only', R.reportsFor('PF-DEV').map(([k])=>k).join()==='status');
let rc=0; Object.keys(R.N).forEach(id=>R.reportsFor(id).forEach(([k])=>{
  try{ R.buildReport(k,id); rc++; }catch(e){F++;console.log('  FAIL report',k,id,e.message);} }));
Object.keys(R.PORTFOLIOS).forEach(pf=>R.reportsFor(pf).forEach(([k])=>{
  try{ R.buildReport(k,pf); rc++; }catch(e){F++;console.log('  FAIL report',k,pf,e.message);} }));
t('every applicable report builds ('+rc+')', true);
R.S.rec='PJ-KYC';R.S.view='module';R.S.type='project';R.S.tab='reports';R.S.report='closure';
t('reports tab renders', R.vRecord().includes('Closure report'));
t('print switches to the report', R.printDoc().includes('Closure report'));

console.log('\n--- budgeting ---');
g('budget panel, project', ()=>R.budgetPanel('PJ-KYC'));
g('budget panel, programme', ()=>R.budgetPanel('PG-ORIG'));
g('budget panel, portfolio', ()=>R.budgetPanel('PF-DEV'));
t('top-down over-commitment called out', R.budgetPanel('S1').includes('Over-committed'));
t('unallocated headroom called out', R.budgetPanel('S3').includes('unallocated'));
t('portfolio cannot set an envelope', R.budgetPanel('PF-DEV').includes('it is a lens'));
t('mode toggle present', R.budgetPanel('PJ-KYC').includes('data-bmode'));
t('phasing chart present', R.budgetPanel('PG-ORIG').includes('Actual'));
R.setBudgetMode('PG-ORIG','topdown');
t('switching mode changes the plan', R.plannedTotal('PG-ORIG')===R.N['PG-ORIG'].budget);
R.setBudgetMode('PG-ORIG','bottomup');
t('and back again', R.plannedTotal('PG-ORIG')>R.N['PG-ORIG'].budget);
R.openCreate('budget','PJ-KYC'); g('budget line form', ()=>R.createBody());
t('actual in a future period rejected', R.CREATE.budget.val({node:'PJ-KYC',period:'Jul 2026',kind:'actual',amount:10}).some(p=>p.includes('not finished')));

console.log('\n--- licence and people ---');
t('licence is a legal child of a strategy', R.validateNode({type:'licence',name:'X',parent:'S1',owner:'OU-SEC',
  vendor:'V',product:'P',seats:5,unitCost:100,renewal:'new',termStart:'2026-09-01',termEnd:'2027-08-31'}).length===0);
t('licence rejected under a goal', R.validateNode({type:'licence',name:'X',parent:'G1',owner:'OU-SEC'}).some(p=>p.includes('may not sit under')));
t('licence needs a supplier', R.validateNode({type:'licence',name:'X',parent:'S1',owner:'OU-SEC'}).some(p=>p.includes('supplier')));
t('licence term must be ordered', R.validateNode({type:'licence',name:'X',parent:'S1',owner:'OU-SEC',vendor:'V',product:'P',
  seats:5,unitCost:100,renewal:'new',termStart:'2027-01-01',termEnd:'2026-01-01'}).some(p=>p.includes('end after')));
t('people needs a rate', R.validateNode({type:'people',name:'X',parent:'S1',owner:'OU-DAI',roleTitle:'R',discipline:'DAI',headcount:2}).some(p=>p.includes('day rate')));
const nid=R.createNode({type:'licence',name:'Test licence',parent:'S1',owner:'OU-SEC',state:'proposed',
  vendor:'Acme',product:'Thing',seats:10,unitCost:500,renewal:'new',termStart:'2026-09-01',termEnd:'2027-08-31',
  bStart:'2026-09-01',bEnd:'2027-08-31',ms:[]});
t('created and costed', R.initiativeCost(nid)===5, R.initiativeCost(nid)+'k');
t('facts panel renders', R.initiativeFacts(nid).includes('Acme'));
t('rolls into the parent plan', R.plannedTotal('S1')>0);

console.log('\n--- the creation fork ---');
R.S.rec=null;R.S.nd=R.blankNode('project');R.S.ndShow=false;
let nv=R.vNewNode();
t('structure and Initiative offered', nv.includes('>Initiative</button>'));
t('work / licence / people offered', nv.includes('Licence</button>') && nv.includes('People</button>'));
t('work then offers programme or project', nv.includes('Programme</button>'));
R.S.nd=R.blankNode('licence');
nv=R.vNewNode();
t('licence form shows the agreement', nv.includes('The agreement') && nv.includes('nd-vendor'));
t('licence form hides milestones', !nv.includes('nd-nm'));
R.S.nd.seats=10;R.S.nd.unitCost=500;
t('cost previewed live', R.vNewNode().includes('a year. This lands in the forecast'));
R.S.nd=R.blankNode('people');
t('people form shows the requirement', R.vNewNode().includes('The requirement') && R.vNewNode().includes('nd-roleTitle'));
R.S.nd=R.blankNode('goal');
t('goal shows neither', !R.vNewNode().includes('nd-vendor') && !R.vNewNode().includes('nd-roleTitle'));

console.log('\n--- portfolio has its own dashboard and reports ---');
R.S.nd=null;R.S.rec=null;R.S.pf='PF-DEV';R.S.view='pf';
['dashboard','budget','reports','gates','raid','change','score','list','gantt'].forEach(tab=>{
  R.S.tab=tab; try{ if(!R.vPortfolios()) throw new Error('empty'); }catch(e){F++;console.log('  FAIL portfolio',tab,e.message);} });
t('all nine portfolio tabs render', true);
R.S.tab='reports'; t('portfolio reports render', R.vPortfolios().includes('Status report'));
R.S.tab='dashboard'; t('portfolio dashboard renders', R.vPortfolios().includes('Score band'));


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
