const H = require('./harness');
const M = H.loadModel();

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const has=(p,f)=>p.some(x=>x.toLowerCase().includes(f));
const base = () => ({type:'project',name:'Test',code:'',parent:'PG-ORIG',owner:'OU-DAI',state:'proposed',
  bStart:'2026-09-01',bEnd:'2027-06-30',fStart:'',fEnd:'',budget:'500',ms:[],problem:'',value:''});

console.log('--- placement rules from node_type_rule ---');
let d=base(); d.parent='S1';
t('project under a strategy rejected', has(M.validateNode(d),'may not sit under'));
d=base(); d.parent='PG-ORIG';
t('project under a programme accepted', M.validateNode(d).length===0, M.validateNode(d).join(';'));
d=base(); d.type='program'; d.parent='PJ-KYC';
t('programme under a project rejected', has(M.validateNode(d),'may not sit under'));
d=base(); d.type='program'; d.parent='SS1';
t('programme under a sub-strategy accepted', M.validateNode(d).length===0);
d=base(); d.type='sub_strategy'; d.parent='S1'; d.owner='';
t('sub-strategy under a strategy accepted', M.validateNode(d).length===0, M.validateNode(d).join(';'));
d=base(); d.type='strategy'; d.parent=''; d.owner='';
t('strategy with no parent rejected', has(M.validateNode(d),'must sit under'));
d=base(); d.type='goal'; d.parent=''; d.owner='';
Object.assign(d,{measure:'A measure',base:10,target:50,betterIs:'higher',targetDate:'2027-12-31'});
t('goal with no business function rejected', has(M.validateNode(d),'business function'));
d.owner='OU-CUS';
t('goal under a function accepted', M.validateNode(d).length===0, M.validateNode(d).join(';'));

console.log('\n--- ownership rules ---');
d=base(); d.owner='';
t('project with no owner rejected', has(M.validateNode(d),'owning department'));
d=base(); d.type='strategy'; d.parent='G1'; d.owner='OU-DEV';
t('strategy carrying an owner rejected', has(M.validateNode(d),'inherits'));

console.log('\n--- goal measure rules ---');
d=base(); d.type='goal'; d.parent=''; d.owner='';
Object.assign(d,{measure:'m',base:10,target:50,betterIs:'lower',targetDate:'2027-12-31'});
t('direction contradicting target rejected', has(M.validateNode(d),'lower is better'));
d.betterIs='higher'; d.targetDate='2020-01-01';
t('target date in the past rejected', has(M.validateNode(d),'in the past'));
d.targetDate='2027-12-31'; d.target=10;
t('target equal to baseline rejected', has(M.validateNode(d),'nothing to achieve'));

console.log('\n--- dates, budget, charter gate ---');
d=base(); d.bEnd='2025-01-01';
t('baseline end before start rejected', has(M.validateNode(d),'falls before'));
d=base(); d.budget='-1';
t('negative budget rejected', has(M.validateNode(d),'negative'));
d=base(); d.ms=[['A milestone','2026-10-01','2027-05-01']];
t('future milestone actual rejected', has(M.validateNode(d),'future'));
d=base(); d.state='approved';
t('approved without a charter rejected', has(M.validateNode(d),'problem statement'));
d.problem='x'.repeat(45); d.value='y'.repeat(45);
t('approved with a charter accepted', M.validateNode(d).length===0, M.validateNode(d).join(';'));

console.log('\n--- creating actually works and rolls up ---');
const before = {n:Object.keys(M.N).length, prog:M.scorecard('PG-ORIG').total, goal:M.scorecard('G1').total};
const id = M.createNode(Object.assign(base(),{name:'Fraud model retraining',owner:'OU-DAI',budget:'900',
  ms:[['Spec agreed','2026-11-01',null],['Model live','2027-04-01',null]]}));
t('node created', !!M.N[id], id);
t('appears in its module', M.nodesOfType('project').some(x=>x.id===id));
t('parent now lists it', M.kids('PG-ORIG').some(x=>x.id===id));
t('ancestors resolve to the goal', M.ancestors(id).includes('G1'));
t('scorecard renders for it', M.scorecard(id).total>=0 && M.scorecard(id).total<=100);
t('programme roll-up changed', M.scorecard('PG-ORIG').total!==before.prog);
t('goal roll-up changed', M.scorecard('G1').total!==before.goal);
const dai = M.portfolioMembers('PF-DAI').find(x=>x.node===id);
const dev = M.portfolioMembers('PF-DEV').find(x=>x.node===id);
t('owned by Data & AI', dai && dai.membership==='owned' && dai.embedded===true);
t('hosted by Development', dev && dev.membership==='hosted');

console.log('\n--- RAID and change creation ---');
t('risk needs a 1-5 score', has(M.validateRaid('risk',{t:'x',node:id,p:9,i:3,owner:'p7'}),'1 to 5'));
t('action needs a due date', has(M.validateRaid('action',{t:'x',node:id,owner:'p7'}),'due date'));
t('decision needs a rationale', has(M.validateRaid('decision',{t:'x',node:id,by:'p7',rationale:'no'}),'why'));
t('change needs an approver', has(M.validateRaid('change',{t:'x',node:id,days:1,cost:0}),'approves'));
const rid=M.createRisk({node:id,t:'Model drift not detected',cat:'Technical',p:4,i:4,owner:'p7'});
t('risk created and in scope', M.raidFor(id).risks.some(r=>r.id===rid), rid);
t('it reaches the programme RAID', M.raidFor('PG-ORIG').risks.some(r=>r.id===rid));
const aid=M.createAction({node:id,t:'Book the drift review',owner:'p7',due:'2026-09-30'});
t('action created', M.raidFor(id).actions.some(a=>a.id===aid), aid);
const cid=M.createChange({node:id,t:'Add drift monitoring',type:'scope',by:'p7',approver:'p1',days:0,cost:60});
t('change created', M.changesFor(id).some(c=>c.id===cid), cid);

console.log('\n--- reference data creation ---');
t('duplicate org name rejected', has(M.validateOrg({name:'Security',code:'OU-XX',head:'p1'}),'already exists'));
t('bad org code rejected', has(M.validateOrg({name:'Design',code:'DSN',head:'p1'}),'ou-xxx'));
const oc=M.createOrg({name:'Service design',code:'OU-SVD',kind:'function',head:'p10',withPortfolio:true});
t('org created with a portfolio', !!M.ORG[oc] && !!M.portfolioOf(oc), oc);
t('one portfolio per unit enforced', has(M.validatePortfolio({org:'OU-DEV',owner:'p1'}),'already has a portfolio'));
t('duplicate discipline code rejected', has(M.validateDiscipline({name:'X',code:'SEC',chargeable:false}),'already in use'));
const dc=M.createDiscipline({name:'Service design',code:'SVD',category:'Change',chargeable:true,rate:600});
t('discipline created', !!M.DISCIPLINES[dc], dc);
t('duplicate email rejected', has(M.validatePerson({name:'X',email:'amara.osei@example.com',org:'OU-DEV',pos:'Lead',disc:'BA',cap:5}),'already belongs'));
const pid=M.createPerson({name:'Lena Fischer',email:'lena.fischer@example.com',org:'OU-SVD',pos:'Lead',disc:'SVD',mgr:'p10',cap:5});
t('person created', !!M.PEOPLE[pid], pid);


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
