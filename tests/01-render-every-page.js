const H = require('./harness');
const R = H.loadApp(`S,N,PORTFOLIOS,tN,tPORTFOLIOS,MODULES,vDash,vModule,vPortfolios,vRef,vRecord,openUpdate,validateUpdate,withPatch, applyUpdate,scorecard,portfolioScorecard,computedHealth,progress,exportCSV,toCSV`);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const g=(n,fn)=>{ try{ const h=fn(); t(n,typeof h==='string'&&h.length>50); }catch(e){F++;console.log('  FAIL',n,'—',e.message);} };

let c=0;
R.MODULES.forEach(m=>{ R.S.rec=null;R.S.pf=null;R.S.view='module';R.S.type=m.k;
  ['dashboard','list','gantt','raid','change'].forEach(tab=>{ R.S.tab=tab;
    try{ if(!R.vModule()) throw new Error('empty'); c++; }catch(e){F++;console.log('  FAIL',m.label,tab,e.message);} }); });
t(`7 modules × 5 tabs = ${c} pages`, c===35);
R.S.type='project';R.S.tab='raid'; let r=0;
['risks','issues','actions','decisions'].forEach(k=>{R.S.raidTab=k; try{R.vModule();r++;}catch(e){F++;}});
t('4 RAID sub-tabs', r===4);
R.S.raidTab='risks';R.S.rec=null;R.S.pf=null;
R.S.view='dash'; g('dashboards',R.vDash);
R.S.view='ref';  g('reference data',R.vRef);
R.S.view='pf';R.S.tab='list'; g('portfolio index',R.vPortfolios);
let pfc=0; Object.keys(R.tPORTFOLIOS()).forEach(pf=>{R.S.pf=pf;
  ['dashboard','list','gantt','raid','change','score'].forEach(tab=>{R.S.tab=tab;
    try{ if(!R.vPortfolios()) throw new Error('empty'); pfc++; }catch(e){F++;console.log('  FAIL',pf,tab,e.message);} });});
t(`portfolios × 6 tabs = ${pfc} pages`, pfc===7*6);
R.S.pf=null; let rc=0;
Object.values(R.tN()).map(x=>x.id).forEach(id=>{R.S.rec=id;R.S.view='module';R.S.type=R.N[id].type;
  ['overview','score','raid','change','gantt'].forEach(tab=>{R.S.tab=tab;
    try{ if(!R.vRecord()) throw new Error('empty'); rc++; }catch(e){F++;console.log('  FAIL',id,tab,e.message);} });});
t(`records × 5 tabs = ${rc} pages`, rc===34*5);
R.S.rec=null;R.S.view='module';R.S.type='project';R.S.tab='list';
const base=R.vModule().length;
R.S.f.q='identity'; t('search narrows', R.vModule().length<base);
R.S.f={q:'',org:'OU-DAI',health:'',band:'',goal:''}; t('owner filter narrows', R.vModule().length<base);
R.S.f={q:'zzz',org:'',health:'',band:'',goal:''}; t('empty state', R.vModule().includes('Nothing matches'));
R.S.f={q:'',org:'',health:'',band:'',goal:''};
R.openUpdate('PJ-KYC');
R.S.drawer.patch.fEnd='2027-06-30';
t('preview does not mutate', R.withPatch(()=>R.N['PJ-KYC'].fEnd)==='2027-06-30' && R.N['PJ-KYC'].fEnd==='2026-09-30');
R.S.drawer.patch={msActual:{2:'2027-01-01'}}; t('future actual rejected', R.validateUpdate().some(p=>p.includes('future')));
R.S.drawer.patch={msActual:{},spend:'-5'};      t('negative spend rejected', R.validateUpdate().some(p=>p.includes('negative')));
R.S.drawer.patch={msActual:{},fStart:'2026-01-01',fEnd:'2025-01-01'}; t('backwards forecast rejected', R.validateUpdate().length>0);
R.S.drawer.patch={msActual:{2:'2026-07-20'}};   t('valid update passes', R.validateUpdate().length===0);
const b=R.scorecard('PJ-KYC').total; R.applyUpdate('PJ-KYC',{msActual:{2:'2026-07-20'}});
t('update propagates to the goal', R.scorecard('G1').total>0 && R.scorecard('PJ-KYC').total!==b);
t('CSV quotes correctly', R.toCSV(['a','b'],[[1,'x, "y"']])==='a,b\n1,"x, ""y"""');
console.log('\ntotal pages rendered:', c+r+pfc+rc+3, '| failures:', F);
process.exit(F?1:0);


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
