const H = require('./harness');
const R = H.loadApp(`S,SESSION,AUTH,N,USERS,TENANTS,PLANS,PLAN_ORDER,INVOICES,GRANTS,APPROVALS,
  render,vSignIn,vSignedOut,restrictedPanel,accessBanner,vBilling,planBody,billPlans,billTenants,billInvoices,
  signIn,signOut,isSignedIn,accessTo,canRead,crossesMyFunction,outsideMyFunction,myFunction,
  validateAccessRequest,requestAccess,myAccessRequests,decideApproval,hasGrant,
  validatePlan,savePlan,raiseInvoice,recordPayment,awaitingPayment,subscriptionOf,
  listTable,placeKey,currentUser,actingRole,activeTenant,vDash,nodesOfType`);
const s = H.suite('12 — sign in, access scoping, subscriptions');
const inn = (email) => { R.signIn(email, 'meridian'); R.S.fnDefaultFor = null; };

s.heading('sign in and out');
s.ok('starts signed out', !R.isSignedIn());
s.renders('sign-in page renders', R.vSignIn);
s.ok('offers the demo accounts', R.vSignIn().includes('meridian'));
s.ok('is honest that it is not real auth', R.vSignIn().includes('no real authentication'));
s.ok('wrong password refused', !R.signIn('amara.osei@example.com', 'wrong').ok);
s.ok('deactivated account refused', R.signIn('sam.okonjo@example.com', 'meridian').why.includes('deactivated'));
s.ok('right password accepted', R.signIn('amara.osei@example.com', 'meridian').ok);
s.ok('session follows the account', R.currentUser().name === 'Amara Osei');
s.ok('signed in now', R.isSignedIn());
s.ok('sign out clears it', (R.signOut(), !R.isSignedIn()));
s.renders('signed-out page renders', () => (R.S.si.byeName = 'Amara Osei', R.vSignedOut()));
R.S.si.byeName = null;
const tries = ['a@b.c','a@b.c','a@b.c','a@b.c','a@b.c','a@b.c'].map(e => R.signIn(e, 'x'));
s.ok('locks out after repeated failures', tries[5].why.includes('locked'));

s.heading('a tenant user is scoped to their function');
inn('maya.srinivasan@example.com');
s.ok('their function is picked up', R.myFunction() === 'OU-CUS', R.myFunction());
const o = R.outsideMyFunction();
s.ok('reads only their own function', o.mine < o.total, o.mine + ' of ' + o.total);
s.ok('own records readable', R.canRead('G1'));
s.ok('other functions are not', !R.canRead('PJ-LIN'));
s.ok('cross-cutting work is identified', o.crossing > 0, o.crossing + ' crossing');
s.ok('and flagged individually', R.crossesMyFunction('PJ-LIN'));
s.renders('restricted panel renders', () => R.restrictedPanel('PJ-LIN'));
s.ok('shows who to ask', R.restrictedPanel('PJ-LIN').includes('Function owner'));
s.ok('leaks no money or dates', !/£[\d,]/.test(R.restrictedPanel('PJ-LIN')));
s.ok('lists lock the row', R.listTable(['PJ-LIN']).includes('Outside your business function'));
s.ok('dashboard says how much is hidden', R.accessBanner().includes('of ' + o.total));

s.heading('requesting access');
s.ok('a thin reason is refused', R.validateAccessRequest({node:'PJ-LIN', reason:'need'}).some(p => p.includes('why')));
s.ok('cannot request what you can read', R.validateAccessRequest({node:'G1', reason:'a good long reason here'}).some(p => p.includes('already')));
const rid = R.requestAccess({node:'PJ-LIN', reason:'Our onboarding pilot depends on their lineage dates.'});
s.ok('request raised', !!rid && R.myAccessRequests().length === 1);
s.ok('it needs the function owner', R.APPROVALS.find(a => a.id === rid).level === 'portfolio');
s.ok('panel now says it is pending', R.restrictedPanel('PJ-LIN').includes('Request sent'));
inn('amara.osei@example.com');
const dec = R.decideApproval(rid, 'approved', 'Fine, they need the dates.');
s.ok('an admin can approve it', dec.ok, dec.why);
inn('maya.srinivasan@example.com');
s.ok('access is actually granted', R.hasGrant('PJ-LIN', 'p5') && R.canRead('PJ-LIN'));
s.ok('and the row unlocks', !R.listTable(['PJ-LIN']).includes('Outside your business function'));

s.heading('scroll position');
R.S.view = 'dash'; R.S.rec = null; R.S.pf = null; R.S.tab = 'dashboard';
const a = R.placeKey();
R.S.sel = ['PJ-KYC'];
s.ok('selecting a row is not navigation', R.placeKey() === a);
R.S.f.health = 'red';
s.ok('filtering is not navigation', R.placeKey() === a);
R.S.rec = 'PJ-KYC';
s.ok('opening a record is', R.placeKey() !== a);
R.S.rec = null; R.S.sel = []; R.S.f.health = '';

s.heading('subscriptions');
inn('ines.duarte@meridian.example');
s.renders('billing page renders', R.vBilling);
['plans','tenants','invoices'].forEach(t => { R.S.billing = t; s.renders('  tab ' + t, R.vBilling); });
R.S.billing = 'plans';
s.ok('three plans with prices', R.PLAN_ORDER.length >= 3 && R.PLANS.growth.price === 1250);
s.ok('bank details shown on invoices', (R.S.billing = 'invoices', R.vBilling().includes('IBAN')));
s.ok('duplicate plan name refused', R.validatePlan({name:'Growth', price:1, seats:1, period:'monthly'}).some(p => p.includes('exists')));
s.ok('a plan needs seats', R.validatePlan({name:'Tiny', price:1, period:'monthly'}).some(p => p.includes('seats')));
const key = R.savePlan(null, {name:'Public sector', price:900, seats:75, period:'annual', currency:'GBP', features:'A\nB'});
s.ok('new plan saved', !!R.PLANS[key] && R.PLANS[key].price === 900);
s.heading('bank transfer before activation');
s.ok('Halden is awaiting payment', R.subscriptionOf('T3') === 'awaiting_payment');
s.ok('and its tenant is inactive', !R.TENANTS.T3.active);
const inv = R.awaitingPayment().find(i => i.tenant === 'T3');
s.ok('the invoice carries a reference', !!inv && !!inv.reference, inv && inv.reference);
const pay = R.recordPayment(inv.no, 'Transfer matched.');
s.ok('recording payment activates it', pay.ok && R.subscriptionOf('T3') === 'active' && R.TENANTS.T3.active);
s.ok('paying twice refused', !R.recordPayment(inv.no).ok);
const inv2 = R.raiseInvoice('T2', 'starter');
s.ok('changing plan raises a new invoice', !!inv2 && R.subscriptionOf('T2') === 'awaiting_payment');

const F = s.done();
module.exports = F;
if(require.main === module) process.exit(F ? 1 : 0);
