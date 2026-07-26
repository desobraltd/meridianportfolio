const H = require('./harness');
const R = H.loadApp(`AUTH,S,SESSION,N,TENANTS,ORG,PEOPLE,INTEGRATIONS,CONNECTORS,vSetup,vFunctions,vIntegrations, companyBody,functionBody,connectorBody,vNewNode,blankNode,vRecord,render,renderNav, setupProgress,businessFunctions,goalsOfFunction,functionOf,companyOf,companyComplete, validateCompany,saveCompany,validateFunction,createFunction,validateNode,createNode, connector,connectorsFor,validateConnector,saveConnector,runConnector,testConnector, activeTenant,can,ownerHint,CREATE`);
H.signInAs(R);

let F=0; const t=(n,ok,x='')=>{ if(!ok)F++; console.log((ok?'  ok  ':'  FAIL'),n,x); };
const g=(n,fn)=>{ try{ const h=fn(); t(n,typeof h==='string'&&h.length>200); }catch(e){F++;console.log('  FAIL',n,'—',e.message);} };
const as=u=>{ R.SESSION.user=u; R.SESSION.impersonating=null; R.AUTH.signedIn=true; };
as('u1'); R.SESSION.tenantOverride='T1';

console.log('--- onboarding ---');
g('setup page', R.vSetup);
const p=R.setupProgress('T1');
t('five steps', p.total===5);
t('company step outstanding', !p.steps[0].done && p.next.k==='company');
t('progress counted', p.done===4);
R.saveCompany('T1',{legalName:'Northwind Bank plc',registrationNo:'04203726',industry:'Banking',
  size:'5,000 to 20,000',address:'1 Bishopsgate, London',contact:'p1',website:'https://northwind.example'});
t('registering completes setup', R.setupProgress('T1').complete);
t('page then shows the details', R.vSetup().includes('04203726'));
t('validation demands the essentials', R.validateCompany({legalName:'X'}).length>=4);
t('a bad website is rejected', R.validateCompany({legalName:'A',registrationNo:'1',industry:'Banking',
  size:'Under 250',address:'x',contact:'p1',website:'northwind'}).some(x=>x.includes('http')));
R.S.drawer={mode:'company',probs:[],draft:{}}; g('company form', R.companyBody); R.S.drawer=null;

console.log('\n--- business functions ---');
g('functions page', R.vFunctions);
t('every function listed', R.businessFunctions().length===7);
t('goals nested under them', R.vFunctions().includes('Cut time to open a business account'));
t('owner and purpose shown', R.vFunctions().includes('Owner ') && R.vFunctions().includes('Provides data engineering'));
t('add-a-goal button carries the function', R.vFunctions().includes('data-new="node:goal::OU-CUS"'));
t('function needs an owner', R.validateFunction({name:'X',code:'OU-XX',kind:'function',purpose:'A purpose long enough'}).some(x=>x.includes('nobody behind')));
t('function needs a purpose', R.validateFunction({name:'X',code:'OU-XX',kind:'function',head:'p1'}).some(x=>x.includes('what this function is for')));
t('duplicate name rejected', R.validateFunction({name:'Development',code:'OU-XX',kind:'function',head:'p1',purpose:'A purpose long enough'}).some(x=>x.includes('already exists')));
const fid=R.createFunction({name:'Service design',code:'OU-SVD',kind:'function',head:'p10',purpose:'Designs the end-to-end service across channels.'});
t('created with its portfolio', !!R.ORG[fid] && R.vFunctions().includes('Service design'));

console.log('\n--- goals belong to a function ---');
t('goal without a function rejected', R.validateNode({type:'goal',name:'X',parent:'',measure:'m',base:1,target:2,
  betterIs:'higher',targetDate:'2027-12-31'}).some(x=>x.includes('business function')));
t('goal with one accepted', R.validateNode({type:'goal',name:'X',parent:'',owner:'OU-CUS',measure:'m',base:1,target:2,
  betterIs:'higher',targetDate:'2027-12-31'}).length===0);
t('strategy may not carry one', R.validateNode({type:'strategy',name:'X',parent:'G1',owner:'OU-CUS'}).some(x=>x.includes('inherits')));
t('functionOf walks up from a project', R.functionOf('PJ-KYC')==='OU-CUS');
R.S.nd=R.blankNode('goal'); R.S.ndShow=false;
t('create form asks for the function', R.vNewNode().includes('Business function'));
R.S.nd.owner='OU-DAI';
t('hint shows the function purpose and owner', R.ownerHint(R.S.nd).includes('Elena'));
R.S.nd=null;

console.log('\n--- integrations ---');
g('integrations page', R.vIntegrations);
t('budget connectors offered', R.vIntegrations().includes('Oracle Fusion Financials') && R.vIntegrations().includes('SAP S/4HANA'));
t('resource connectors offered', R.vIntegrations().includes('Workday') && R.vIntegrations().includes('SuccessFactors'));
t('oracle is connected for T1', R.connector('oracle','T1').enabled);
t('field mapping shown', R.vIntegrations().includes('SEGMENT2') && R.vIntegrations().includes('scheduledWeeklyHours'));
t('run history shown', R.vIntegrations().includes('unmatched cost centres'));
t('honest about being simulated', R.vIntegrations().includes('no network'));
const before=R.connector('oracle','T1').history.length;
const run=R.runConnector('oracle');
t('a run records a result', run.ok && R.connector('oracle','T1').history.length>before);
t('run is flagged simulated', run.simulated===true);
t('disabled connector refuses to run', !R.runConnector('sap').ok);
t('endpoint must be https', R.validateConnector({enabled:true,endpoint:'http://x.y',clientId:'a',schedule:'nightly',direction:'in'}).some(x=>x.includes('https')));
t('write-back needs explicit confirmation', R.validateConnector({enabled:true,endpoint:'https://x.y',clientId:'a',schedule:'nightly',direction:'both'}).some(x=>x.includes('mean it')));
t('disabling needs nothing', R.validateConnector({enabled:false}).length===0);
t('test connection is honest', R.testConnector({endpoint:'https://x.y',clientId:'a'}).why.includes('no network'));
R.S.drawer={mode:'connector',probs:[],draft:{key:'workday',enabled:true,direction:'in',schedule:'daily',endpoint:'https://a.b',clientId:'x'}};
g('connector form', R.connectorBody);
R.S.drawer.draft.direction='both';
t('two-way form warns', R.connectorBody().includes('worse than no connector'));
R.S.drawer=null;

console.log('\n--- other tenants still work ---');
R.SESSION.tenantOverride='T2';
t('T2 setup incomplete', !R.setupProgress('T2').complete);
g('  T2 setup', R.vSetup); g('  T2 functions', R.vFunctions); g('  T2 integrations', R.vIntegrations);
t('T2 sees only its connectors', !R.connector('workday','T2'));
R.SESSION.tenantOverride='T1';


module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
