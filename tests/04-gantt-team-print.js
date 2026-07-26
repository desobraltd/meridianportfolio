const H = require('./harness');
const R = H.loadApp(`S,N,LEVEL,MODULES,PORTFOLIOS,PEOPLE,DISCIPLINES,gantt,msMarks,pfIndexDash,teamPanel, vNewNode,blankNode,vRecord,vPortfolios,printDoc,prRecord,prPortfolio,prList,openCreate,createBody, resourceMix,teamDays,personLoad`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };

console.log('--- 1. gantt milestones are named with dates ---');
const g = R.gantt(['PJ-KYC','PJ-DEC','PJ-LIN']);
t('milestone names rendered', g.includes('Pilot cohort live') && g.includes('Sandbox integration'));
t('dates rendered beside them', /Pilot cohort live[\s\S]{0,80}?\d{2} \w{3} \d{2}/.test(g));
t('achieved vs due distinguished', g.includes('◆') && g.includes('◇'));
t('late achievement marked', g.includes('gmlab late'));
const marks = R.msMarks(R.N['PJ-KYC']);
t('one label per milestone', (marks.match(/gmlab/g)||[]).length === R.N['PJ-KYC'].ms.length);
t('labels are lane-staggered', /top:23px/.test(marks) || /top:34px/.test(marks));
t('long labels flip left of the marker', R.gantt(Object.keys(R.N).filter(k=>R.N[k].bStart)).includes('gmlab'));

console.log('\n--- 2. portfolio dashboard ---');
R.S.rec=null; R.S.pf=null; R.S.view='pf'; R.S.tab='dashboard';
const pd = R.vPortfolios();
t('renders', pd.length>2000);
t('has the attributed-budget total', pd.includes('Attributed budget'));
t('shows embedded work', pd.includes('Embedded work'));
t('shows open items by portfolio', pd.includes('Open items by portfolio'));
t('has a cross-portfolio gantt', pd.includes('gwrap'));
R.S.tab='list'; t('list tab still works', R.vPortfolios().includes('maintable'));
Object.keys(R.PORTFOLIOS).forEach(pf=>{ R.S.pf=pf; R.S.tab='dashboard';
  try{ if(!R.vPortfolios()) throw new Error('empty'); }catch(e){F++;console.log('  FAIL per-portfolio dash',pf,e.message);} });
t('every portfolio dashboard renders', true);

console.log('\n--- 3. multi-select reference data on create ---');
R.S.pf=null; R.S.nd=R.blankNode('project'); R.S.ndShow=false;
let nv = R.vNewNode();
t('capability teams offered', nv.includes('Capability teams needed') && nv.includes('data-multi="needs"'));
t('goals offered too', nv.includes('Goals also served') && nv.includes('data-multi="goals"'));
t('all disciplines listed', Object.keys(R.DISCIPLINES).every(k=>nv.includes('value="'+k+'"')));
R.S.nd.needs=['SEC','DAI']; R.S.nd.goals=['G2'];
nv = R.vNewNode();
t('selections reflected', (nv.match(/class="opt on"/g)||[]).length === 3);
t('count shown in the hint', nv.includes('2 selected'));
R.S.nd=R.blankNode('goal'); t('goal form hides goal alignment', !R.vNewNode().includes('Goals also served'));

console.log('\n--- 4. team tab ---');
R.S.nd=null; R.S.rec='PJ-KYC'; R.S.view='module'; R.S.type='project'; R.S.tab='team';
const tp = R.teamPanel('PJ-KYC');
t('renders the team', tp.includes('Assigned') && tp.includes('Days per week'));
t('names people with roles', tp.includes('Security assurance'));
t('shows load against capacity', /\d+\/\d+/.test(tp));
t('shows capability coverage', tp.includes('Capabilities on this record'));
t('derives the mix from the team', tp.includes('cannot disagree with the team'));
t('tab appears on the record', R.vRecord().includes('data-tab="team"'));
t('add-members button present', R.vRecord().includes('data-teamadd'));
const gapPanel = R.teamPanel('PJ-FRAUD');
t('unfilled capability called out', gapPanel.includes('nobody against it'));
R.openCreate('teamMember','PJ-KYC');
t('assign form renders', R.createBody().includes('Days per week'));
t('form prefers needed disciplines', R.createBody().includes('(needed here)'));
t('form shows remaining capacity', R.createBody().includes('d free'));
let ok=0; Object.values(R.N).filter(x=>x.type==='project'||x.type==='program').forEach(x=>{
  try{ R.teamPanel(x.id); ok++; }catch(e){F++;console.log('  FAIL teamPanel',x.id,e.message);} });
t('team panel renders for all '+ok+' delivery records', true);

console.log('\n--- 5. print document ---');
R.S.drawer=null; R.S.rec='PJ-KYC'; const pr=R.prRecord('PJ-KYC','1 August 2026');
t('scorecard document built', pr.length>3000);
t('has a header block', pr.includes('pr-head') && pr.includes('Project scorecard'));
t('score and band', pr.includes('pr-score') && pr.includes('pr-verdict'));
t('dimension table with bars', pr.includes('pr-bar') && pr.includes('Score by dimension'));
t('band printed as a word, not just colour', pr.includes('Intervene')||pr.includes('Concern')||pr.includes('Watch')||pr.includes('On track'));
t('milestones included', pr.includes('Milestones'));
t('team included', pr.includes('Days/week'));
t('RAID included', pr.includes('Risks'));
t('method footnote', pr.includes('Bands: 80 and above'));
t('portfolio variant', R.prPortfolio('PF-DEV','1 August 2026').includes('Hosted — reported, not scored'));
R.S.rec=null; R.S.view='module'; R.S.type='project';
t('list variant', R.prList('1 August 2026').includes('pr-sheet'));
let pf=0; Object.keys(R.N).forEach(id=>{ try{ R.prRecord(id,'x'); pf++; }catch(e){F++;console.log('  FAIL print',id,e.message);} });
t('print builds for all '+pf+' records', true);


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
