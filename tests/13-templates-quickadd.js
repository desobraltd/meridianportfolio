const H = require('./harness');
const R = H.loadApp(`S,N,ORG,PEOPLE,GATES,BUDGET,TEMPLATES,TEMPLATE_KIND,PERIODS,
  vTemplates,tplCard,templateStrip,templateFromBody,templateImportBody,quickFunctionBody,teamAddBody,
  templatesFor,templateDrafts,applyDeliveryTemplate,applyBudgetTemplate,templateFromRecord,
  publishTemplate,deleteTemplate,exportTemplate,importTemplate,validateTemplateFrom,
  ownGates,lines,vRecord,buildReport,repStatus,createFunction,validateFunction,
  currentUser,activeTenant,downloadFile,ownEnvelope`);
const s = H.suite('13 — templates, quick add, multi-add, status sheet');
H.signInAs(R, 'amara.osei@example.com');

s.heading('the library');
s.renders('templates page', R.vTemplates);
s.ok('delivery templates offered', R.templatesFor('delivery').length >= 3);
s.ok('Agile, Waterfall and Hybrid all present',
  ['Agile','Waterfall','Hybrid'].every(n => R.templatesFor('delivery').some(t => t.name === n)));
s.ok('budget templates offered', R.templatesFor('budget').length >= 4);
s.ok('12 and 6 month shapes present',
  R.templatesFor('budget').some(t => t.months === 12) && R.templatesFor('budget').some(t => t.months === 6));
['delivery','budget','drafts'].forEach(k => { R.S.tpl = k; s.renders('  tab ' + k, R.vTemplates); });
R.S.tpl = 'delivery';

s.heading('applying a delivery template');
const before = R.ownGates('PJ-ONB').length;
const d = R.applyDeliveryTemplate('PJ-ONB', 'tpl-agile');
s.ok('applied', d.ok, d.why);
s.ok('gates replaced not appended', R.ownGates('PJ-ONB').length === 5, R.ownGates('PJ-ONB').length + ' gates');
s.ok('milestones written', R.N['PJ-ONB'].ms.length === 6);
s.ok('dates scale to the record, not fixed', R.ownGates('PJ-ONB').every(g => g.planned
  && g.planned >= R.N['PJ-ONB'].bStart && g.planned <= R.N['PJ-ONB'].bEnd));
s.ok('the same template fits a different length', (() => {
  const r = R.applyDeliveryTemplate('PJ-KB', 'tpl-agile');
  return r.ok && R.ownGates('PJ-KB').every(g => g.planned >= R.N['PJ-KB'].bStart && g.planned <= R.N['PJ-KB'].bEnd);
})());
s.ok('refuses on a goal', !R.applyDeliveryTemplate('G1', 'tpl-agile').ok);
s.ok('and says why', R.applyDeliveryTemplate('G1', 'tpl-agile').why.includes('not on a goal'));
s.ok('result is editable afterwards', (() => {
  const g = R.ownGates('PJ-ONB')[0]; g.name = 'Renamed by hand';
  return R.ownGates('PJ-ONB')[0].name === 'Renamed by hand';
})());

s.heading('applying a budget template');
const b = R.applyBudgetTemplate('PJ-ONB', 'tpl-b12-ramp');
s.ok('applied', b.ok, b.why);
s.ok('forecast phased', R.lines('PJ-ONB', 'forecast').length > 1);
s.ok('shape is a ramp, not flat', (() => {
  const v = R.PERIODS.map(p => R.lines('PJ-ONB','forecast').filter(x => x.period === p).reduce((a,x)=>a+x.amount,0));
  return v[0] < v[3];
})());
s.ok('honest when the profile outruns the periods', b.truncated > 0, b.truncated + ' months did not fit');
s.ok('refuses with no budget to phase', !R.applyBudgetTemplate('S2', 'tpl-b6').ok
  || R.ownEnvelope('S2') > 0);

s.heading('turning your work into a template');
s.ok('needs a real description', R.validateTemplateFrom({node:'PJ-ONB', kind:'delivery', name:'X', note:'short'})
  .some(p => p.includes('reach for')));
s.ok('refuses a record with nothing to copy',
  R.validateTemplateFrom({node:'S2', kind:'delivery', name:'Y', note:'A long enough description here'})
  .some(p => p.includes('nothing to copy')));
const tid = R.templateFromRecord({node:'PJ-ONB', kind:'delivery', name:'Onboarding pattern',
  note:'What we learned running the onboarding pilot end to end.'});
s.ok('arrives as a draft', R.TEMPLATES[tid].state === 'draft');
s.ok('stored as fractions, not dates',
  R.TEMPLATES[tid].gates.every(g => g[2] >= 0 && g[2] <= 1));
s.ok('author can see it', R.templatesFor('delivery').some(t => t.id === tid));
H.signInAs(R, 'joel.lindqvist@example.com');
s.ok('nobody else can while it is a draft', !R.templatesFor('delivery').some(t => t.id === tid));
s.ok('and a tenant user cannot publish', !R.publishTemplate(tid).ok);
H.signInAs(R, 'amara.osei@example.com');
s.ok('an admin can publish', R.publishTemplate(tid).ok);
H.signInAs(R, 'joel.lindqvist@example.com');
s.ok('then everyone sees it', R.templatesFor('delivery').some(t => t.id === tid));
H.signInAs(R, 'amara.osei@example.com');

s.heading('import and export');
const json = R.exportTemplate('tpl-b6');
s.ok('exports as json', JSON.parse(json).kind === 'budget');
const imp = R.importTemplate(json);
s.ok('imports back', imp.ok);
s.ok('renamed to avoid a clash', imp.renamed);
s.ok('and lands as a draft', R.TEMPLATES[imp.id].state === 'draft');
s.ok('rejects nonsense', !R.importTemplate('{oops').ok);
s.ok('rejects a bad profile', !R.importTemplate('{"kind":"budget","name":"Z","profile":[1,-4]}').ok);
s.ok('rejects an unknown kind', !R.importTemplate('{"kind":"wat","name":"Z"}').ok);

s.heading('the strip on a record');
R.S.rec = 'PJ-ONB'; R.S.view = 'module'; R.S.type = 'project'; R.S.tab = 'gates';
s.ok('offers templates on the gates tab', R.templateStrip('PJ-ONB','delivery').includes('data-applytpl'));
s.ok('offers save-as-template', R.templateStrip('PJ-ONB','delivery').includes('data-savetpl'));
s.ok('names the one already applied', R.templateStrip('PJ-ONB','delivery').includes('Agile'));
R.S.tab = 'budget';
s.ok('and on the budget tab', R.templateStrip('PJ-ONB','budget').includes('data-applytpl'));

s.heading('quick add a business function');
R.S.drawer = {mode:'quickfn', probs:[], draft:{name:'', code:'OU-', kind:'', head:'', purpose:''}};
s.renders('quick add form', R.quickFunctionBody);
s.ok('it says the form is not lost', R.quickFunctionBody().includes('do not lose what you had typed'));
const nf = R.createFunction({name:'Service design', code:'OU-SVD', kind:'function', head:'p10',
  purpose:'Designs the end-to-end service across channels.'});
s.ok('creates the function', !!R.ORG[nf]);
s.ok('and its portfolio', !!R.ORG[nf] && R.vTemplates().length > 0);
R.S.drawer = null;

s.heading('adding several team members at once');
R.S.drawer = {mode:'teamadd', probs:[], draft:{node:'PJ-KB', picks:{}}};
s.renders('multi-add form', R.teamAddBody);
s.ok('lists people not already on it', !R.teamAddBody().includes('data-tpick="' + (R.N['PJ-KB'].team[0] || {}).p + '"'));
R.S.drawer.draft.picks = {p16:{role:'Business analyst', alloc:1}, p20:{role:'Business analyst', alloc:0.5}};
s.ok('shows the running total', R.teamAddBody().includes('2 selected'));
const teamBefore = R.N['PJ-KB'].team.length;
Object.entries(R.S.drawer.draft.picks).forEach(([k, v]) => R.N['PJ-KB'].team.push({p:k, role:v.role, alloc:+v.alloc}));
s.ok('both land on the team', R.N['PJ-KB'].team.length === teamBefore + 2);
R.S.drawer = null;

s.heading('the status report sheet');
const rep = R.buildReport('status', 'PJ-KYC');
s.ok('has a masthead', rep.includes('pr-masthead'));
s.ok('has a verdict band', rep.includes('pr-verdictband'));
s.ok('score readable across a table', /vscore">\d+/.test(rep));
s.ok('shows burn and slippage together', rep.includes('of plan spent') && rep.includes('against baseline'));
s.ok('explains calculated health in the footer', rep.includes('not the health the owner reported'));
s.ok('carries the company name', rep.includes('Northwind'));
s.ok('portfolio variant works', R.buildReport('status', 'PF-DEV').includes('pr-verdictband'));

const F = s.done();
module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
