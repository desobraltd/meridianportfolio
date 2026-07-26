/* =============================================================================
   Meridian — shared model (schema v2)

   Mirrors schema-v2.sql: one hierarchy_node tree of goal → strategy →
   sub-strategy → programme → project, with portfolio as a lens over the
   owning org unit rather than a container.

   Loaded as a classic script, so it works from file:// with no server.
   ============================================================================= */

const TODAY = '2026-07-25';
const PERIODS = ['Dec 2025','Jan 2026','Feb 2026','Mar 2026','Apr 2026','May 2026','Jun 2026','Jul 2026'];

/* ---- organisation -------------------------------------------------------- */
const ORG = {
  'OU-DEV':{name:'Development',    kind:'department', head:'p4', costCentre:'CC-4100', active:true,
            purpose:'Builds and changes the customer-facing platform and the systems behind it.'},
  'OU-OPS':{name:'Operations',     kind:'department', head:'p3', costCentre:'CC-5200', active:true,
            purpose:'Runs day-to-day servicing and the operational estate.'},
  'OU-CUS':{name:'Customer',       kind:'department', head:'p5', costCentre:'CC-5300', active:true,
            purpose:'Owns the customer proposition and the servicing experience.'},
  'OU-DAI':{name:'Data & AI',      kind:'function',   head:'p7', costCentre:'CC-6100', active:true,
            purpose:'Provides data engineering, analytics and machine learning to the whole group.'},
  'OU-SEC':{name:'Security',       kind:'function',   head:'p9', costCentre:'CC-6200', active:true,
            purpose:'Provides security architecture, assurance and control design.'},
  'OU-INF':{name:'Infrastructure', kind:'function',   head:'p11', costCentre:'CC-6300', active:true,
            purpose:'Provides platform, hosting, network and environments.'},
  'OU-CMP':{name:'Compliance',     kind:'function',   head:'p6', costCentre:'CC-7100', active:true,
            purpose:'Interprets regulation and sets the evidence standards everything is held to.'},
};

const DISCIPLINES = {
  PFM:{name:'Portfolio management',category:'Delivery',   rate:780, system:true,  colour:'#3A3F49', leads:['portfolio']},
  PGM:{name:'Programme management',category:'Delivery',   rate:720, system:true,  colour:'#4A5160', leads:['program']},
  PJM:{name:'Project management',  category:'Delivery',   rate:640, system:true,  colour:'#5C6470', leads:['project']},
  BA: {name:'Business analysis',   category:'Delivery',   rate:560, system:false, colour:'#6F7683', leads:['project']},
  DAI:{name:'Data & AI',           category:'Technical',  rate:700, system:false, colour:'#3B5480', leads:['project']},
  SEC:{name:'Security',            category:'Technical',  rate:750, system:false, colour:'#54487A', leads:['project']},
  INF:{name:'Infrastructure',      category:'Technical',  rate:620, system:false, colour:'#2A6349', leads:['project']},
  CMP:{name:'Compliance',          category:'Governance', rate:0,   system:false, colour:'#8A6A2E', leads:[]},
};

const PEOPLE = {
  p1: {name:'Amara Osei', email:'amara.osei@example.com',      org:'OU-DEV', pos:'Director',       disc:'PFM', mgr:null, cap:5},
  p2: {name:'Tomas Weber', email:'tomas.weber@example.com',     org:'OU-CMP', pos:'Director',       disc:'PFM', mgr:null, cap:5},
  p3: {name:'Priya Raman', email:'priya.raman@example.com',     org:'OU-OPS', pos:'Director',       disc:'PFM', mgr:null, cap:5},
  p4: {name:'Joel Lindqvist', email:'joel.lindqvist@example.com',  org:'OU-DEV', pos:'Head of',        disc:'PGM', mgr:'p1', cap:5},
  p5: {name:'Maya Srinivasan', email:'maya.srinivasan@example.com', org:'OU-CUS', pos:'Head of',        disc:'PGM', mgr:'p1', cap:5},
  p6: {name:'Daniel Boateng', email:'daniel.boateng@example.com',  org:'OU-CMP', pos:'Senior manager', disc:'CMP', mgr:'p2', cap:5},
  p7: {name:'Elena Kowalski', email:'elena.kowalski@example.com',  org:'OU-DAI', pos:'Lead',           disc:'DAI', mgr:'p4', cap:4},
  p8: {name:'Rob Hendry', email:'rob.hendry@example.com',      org:'OU-OPS', pos:'Senior manager', disc:'PJM', mgr:'p3', cap:5},
  p9: {name:'Nadia Farouk', email:'nadia.farouk@example.com',    org:'OU-SEC', pos:'Principal',      disc:'SEC', mgr:'p4', cap:5},
  p10:{name:'Sam Okonjo', email:'sam.okonjo@example.com',      org:'OU-DEV', pos:'Senior analyst', disc:'BA',  mgr:'p5', cap:5},
  p11:{name:'Ivo Petrov', email:'ivo.petrov@example.com',      org:'OU-INF', pos:'Lead',           disc:'INF', mgr:'p4', cap:5},
  p21:{name:'Beatriz Lima',    email:'beatriz.lima@example.com',    org:'OU-CMP', pos:'Senior manager',disc:'PJM', mgr:'p6',  cap:5},
  p22:{name:'Karl Nyman',      email:'karl.nyman@example.com',      org:'OU-DEV', pos:'Manager',       disc:'PJM', mgr:'p4',  cap:5},
  p23:{name:'Ruth Coleman',    email:'ruth.coleman@example.com',    org:'OU-SEC', pos:'Senior analyst',disc:'SEC', mgr:'p9',  cap:5},
  p24:{name:'Yusuf Demir',     email:'yusuf.demir@example.com',     org:'OU-DAI', pos:'Manager',       disc:'DAI', mgr:'p7',  cap:5},
  p13:{name:'Ana Ferreira',    email:'ana.ferreira@example.com',    org:'OU-DAI', pos:'Senior analyst', disc:'DAI', mgr:'p7',  cap:5},
  p14:{name:'Owen Pryce',      email:'owen.pryce@example.com',      org:'OU-SEC', pos:'Manager',       disc:'SEC', mgr:'p9',  cap:5},
  p15:{name:'Hana Yilmaz',     email:'hana.yilmaz@example.com',     org:'OU-INF', pos:'Manager',       disc:'INF', mgr:'p11', cap:5},
  p16:{name:'Marcus Reid',     email:'marcus.reid@example.com',     org:'OU-DEV', pos:'Senior analyst',disc:'BA',  mgr:'p4',  cap:5},
  p17:{name:'Zoe Adeyemi',     email:'zoe.adeyemi@example.com',     org:'OU-CMP', pos:'Manager',       disc:'CMP', mgr:'p6',  cap:5},
  p18:{name:'Tariq Hassan',    email:'tariq.hassan@example.com',    org:'OU-DEV', pos:'Manager',       disc:'PJM', mgr:'p4',  cap:5},
  p19:{name:'Freya Lund',      email:'freya.lund@example.com',      org:'OU-OPS', pos:'Manager',       disc:'PJM', mgr:'p8',  cap:5},
  p20:{name:'Dev Chandra',     email:'dev.chandra@example.com',     org:'OU-CUS', pos:'Senior analyst',disc:'BA',  mgr:'p5',  cap:5},
  p12:{name:'Grace Mbeki', email:'grace.mbeki@example.com',     org:'OU-DAI', pos:'Senior analyst', disc:'DAI', mgr:'p7', cap:5},
};

/* ---- the hierarchy -------------------------------------------------------
   n(id, type, parent, name, owner, {...})
   Goals carry a measure. Programmes and projects carry dates, budget, work.
   Ownership is what puts a node in a portfolio — note the capability teams
   owning projects inside Development's and Operations' programmes.
   -------------------------------------------------------------------------- */
const N = {};
function n(id, type, parent, name, owner, x){
  N[id] = Object.assign({id, type, parent, name, owner, kind:'work', tenant:'T1', ms:[], hist:[0,0,0,0,0,0,0], mix:{}, goals:[], needs:[], team:[]}, x||{});
}

/* GOAL 1 -------------------------------------------------------------------*/
n('G1','goal',null,'Cut time to open a business account to under one day','OU-CUS',{
  measure:'Median time from application start to account open', unit:'days',
  base:4.2, target:1.0, current:2.6, betterIs:'lower', targetDate:'2027-06-30', lead:'p5',
  bStart:'2025-01-06', bEnd:'2027-06-30', fStart:'2025-01-06', fEnd:'2027-09-30',
  hist:[9,8,7,6,5,4,3],
  narr:['The measure has moved from 4.2 to 2.6 days, half the distance to target, but the remaining gain depends almost entirely on the identity service that is now the portfolio\'s worst-performing project.'],
  asks:['Accept a revised target date of September 2027, or fund acceleration on identity.']});

n('S1','strategy','G1','Consolidate origination onto a single core',null,{
  bStart:'2025-01-06', bEnd:'2027-03-31', fStart:'2025-01-06', fEnd:'2027-06-30',
  hist:[7,6,6,5,4,3,3],
  charter:{problem:'Three origination stacks, one out of vendor support in March 2027, and every product change costing a quarter of engineering time.',
           value:'One decisioning and onboarding core that new products plug into rather than fork.'},
  narr:['Sequencing is intact but the whole strategy now finishes after the vendor support date it was built to beat.'], asks:[]});

n('SS1','sub_strategy','S1','Replace identity and decisioning',null,{
  bStart:'2025-01-06', bEnd:'2026-12-18', fStart:'2025-01-06', fEnd:'2027-03-12',
  hist:[6,6,5,4,3,2,2], narr:['Both remaining cutover waves have moved right.'], asks:[]});

n('PG-ORIG','program','SS1','Origination core','OU-DEV',{
  bStart:'2025-01-06', bEnd:'2026-12-18', fStart:'2025-01-06', fEnd:'2027-03-12',
  budget:480, spend:280, lead:'p4', reported:'red', hist:[18,16,15,12,6,7,4],
  charter:{problem:'Three origination stacks with one leaving vendor support.',
           value:'A single core that products plug into.'},
  narr:['Development owns the programme, but two of its three projects are owned by capability teams. The identity project sits with Security and the decisioning project with Data & AI, so recovery depends on capacity Development does not control.'],
  asks:['Confirm capability team commitments for Q3 and Q4 in writing at the next portfolio board.']});

n('PJ-KYC','project','PG-ORIG','Identity & KYC service','OU-SEC',{
  kind:'licence',
  bStart:'2025-02-03', bEnd:'2026-05-29', fStart:'2025-02-03', fEnd:'2026-09-30',
  budget:2650, spend:2100, lead:'p9', reported:'red', hist:[22,18,14,8,1,3,2],
  needs:['SEC','BA','PJM','INF','DAI'],
  team:[{p:'p23',role:'Security assurance (lead)',alloc:1.5},{p:'p10',role:'Business analyst',alloc:1},{p:'p21',role:'Project manager',alloc:1},{p:'p11',role:'Infrastructure lead',alloc:0.5},{p:'p24',role:'Data engineer',alloc:0.5}],
  mix:{PJM:15,BA:25,DAI:10,SEC:35,INF:15},
  ms:[['Vendor selected','2025-05-30','2025-06-13'],['Sandbox integration','2025-11-28','2025-12-19'],
      ['Pilot cohort live','2026-04-30',null],['Full migration','2026-05-29',null]],
  narr:['The supplier has missed the agreed identity SLA at pilot volumes in three consecutive test windows. A second supplier is being qualified but cannot be contracted before September.'],
  asks:['Authorise the parallel supplier qualification to proceed to contract, at roughly £340k.']});

n('PJ-DEC','project','PG-ORIG','Decisioning engine','OU-DAI',{
  bStart:'2025-03-03', bEnd:'2026-11-27', fStart:'2025-03-03', fEnd:'2026-12-24',
  budget:3400, spend:1850, lead:'p7', reported:'amber', hist:[12,11,9,10,8,6,5],
  needs:['DAI','BA','PJM','SEC'],
  team:[{p:'p13',role:'Data engineer (lead)',alloc:1.5},{p:'p16',role:'Business analyst',alloc:1},{p:'p22',role:'Project manager',alloc:1},{p:'p14',role:'Security assurance',alloc:0.5}],
  mix:{PJM:20,BA:30,DAI:35,SEC:5,INF:10},
  ms:[['Rules migrated','2025-09-26','2025-10-10'],['Shadow running','2026-03-27','2026-05-15'],
      ['Cutover wave 1','2026-08-28',null],['Cutover wave 2','2026-11-27',null]],
  narr:['Shadow running finished six weeks late. Two former rule authors are retained to the end of Q3 to close the reconciliation gap.'], asks:[]});

n('PJ-ONB','project','PG-ORIG','Onboarding journey','OU-DEV',{
  bStart:'2025-06-02', bEnd:'2026-12-18', fStart:'2025-06-02', fEnd:'2026-12-31',
  budget:3150, spend:1450, lead:'p10', reported:'amber', hist:[6,5,4,3,3,2,1],
  needs:['BA','INF','PJM','SEC'],
  team:[{p:'p20',role:'Business analyst (lead)',alloc:1.5},{p:'p15',role:'Infrastructure lead',alloc:1},{p:'p18',role:'Project manager',alloc:1},{p:'p14',role:'Security assurance',alloc:0.5}],
  mix:{PJM:20,BA:40,DAI:5,SEC:10,INF:25},
  ms:[['Design signed off','2025-09-05','2025-09-05'],['Journey build','2026-06-26','2026-07-17'],
      ['Assisted pilot','2026-10-30',null],['Public launch','2026-12-18',null]],
  narr:['Build completed three weeks late but within float. The pilot cannot start until identity endpoints arrive, which is the binding constraint.'], asks:[]});

/* GOAL 2 -------------------------------------------------------------------*/
n('G2','goal',null,'Serve four in five contacts without a human','OU-CUS',{
  measure:'Digital containment rate across servicing channels', unit:'%',
  base:41, target:80, current:58, betterIs:'higher', targetDate:'2027-12-31', lead:'p5',
  bStart:'2025-09-01', bEnd:'2027-12-31', fStart:'2025-09-01', fEnd:'2027-12-31',
  hist:[6,5,5,4,3,2,1],
  narr:['Containment has moved from 41% to 58%. The top-twenty intent work is the main driver and is running to plan.'], asks:[]});

n('S2','strategy','G2','Self-serve the twenty highest volume intents',null,{
  bStart:'2025-09-01', bEnd:'2027-03-31', fStart:'2025-09-01', fEnd:'2027-04-15',
  hist:[5,4,4,3,2,2,1],
  charter:{problem:'Two in three servicing contacts are questions the customer could answer if the answer were reachable.',
           value:'Self-serve resolution for the twenty highest volume intents, releasing contact centre capacity for complex work.'},
  narr:['On plan.'], asks:[]});

n('PG-SERV','program','S2','Servicing & self-help','OU-CUS',{
  bStart:'2025-09-01', bEnd:'2027-03-31', fStart:'2025-09-01', fEnd:'2027-04-15',
  budget:380, spend:210, lead:'p5', reported:'green', hist:[5,3,4,2,2,-1,1],
  charter:{problem:'Answers exist but are unreachable.', value:'Self-serve for the top intents.'},
  narr:['Running to plan. Top ten intents are live and containment is up seven points since the last board.'], asks:[]});

n('PJ-CHAT','project','PG-SERV','Assisted resolution','OU-DAI',{
  bStart:'2025-09-01', bEnd:'2026-10-30', fStart:'2025-09-01', fEnd:'2026-11-06',
  budget:2400, spend:1300, lead:'p12', reported:'green', hist:[4,2,3,2,1,1,0],
  needs:['DAI','BA','PJM'],
  team:[{p:'p12',role:'Data engineer (lead)',alloc:1.5},{p:'p10',role:'Business analyst',alloc:1},{p:'p19',role:'Project manager',alloc:1}],
  mix:{PJM:15,BA:30,DAI:40,SEC:5,INF:10},
  ms:[['Intent model live','2026-01-30','2026-02-13'],['Top 10 intents','2026-06-26','2026-07-10'],['Top 20 intents','2026-10-30',null]],
  narr:['On plan.'], asks:[]});

n('PJ-KB','project','PG-SERV','Knowledge rebuild','OU-CUS',{
  bStart:'2025-10-01', bEnd:'2026-08-28', fStart:'2025-10-01', fEnd:'2026-08-28',
  budget:1850, spend:1420, lead:'p5', reported:'green', hist:[3,2,2,1,1,0,-1],
  needs:['BA','PJM','INF'],
  team:[{p:'p16',role:'Business analyst (lead)',alloc:1.5},{p:'p21',role:'Project manager',alloc:1},{p:'p11',role:'Infrastructure lead',alloc:1}],
  mix:{PJM:15,BA:60,DAI:5,INF:20},
  ms:[['Content audit','2026-01-30','2026-01-23'],['Rewrite wave 1','2026-05-29','2026-05-22'],['Rewrite wave 2','2026-08-28',null]],
  narr:['Both completed waves landed early.'], asks:[]});

n('PJ-NOTI','project','PG-SERV','Proactive notifications','OU-INF',{
  bStart:'2026-01-05', bEnd:'2027-03-31', fStart:'2026-01-05', fEnd:'2027-04-30',
  budget:1850, spend:520, lead:'p11', reported:'amber', hist:[8,7,6,6,5,4,3],
  needs:['INF','DAI','PJM','BA'],
  team:[{p:'p15',role:'Infrastructure lead (lead)',alloc:1.5},{p:'p24',role:'Data engineer',alloc:1},{p:'p22',role:'Project manager',alloc:1},{p:'p20',role:'Business analyst',alloc:0.5}],
  mix:{PJM:20,BA:15,DAI:25,SEC:5,INF:35},
  ms:[['Event backbone','2026-05-29','2026-06-26'],['First 5 alerts','2026-09-25',null],['Full catalogue','2027-03-31',null]],
  narr:['Backbone throughput is below the volume the full catalogue assumes. Load testing is scheduled and a partitioning change is scoped.'], asks:[]});

/* GOAL 3 -------------------------------------------------------------------*/
n('G3','goal',null,'Clear the 2027 regulatory reporting obligations on time','OU-CMP',{
  measure:'Obligations evidenced and signed off', unit:'count',
  base:12, target:44, current:27, betterIs:'higher', targetDate:'2027-12-31', lead:'p6',
  bStart:'2025-04-01', bEnd:'2027-12-31', fStart:'2025-04-01', fEnd:'2027-12-31',
  hist:[5,4,4,3,2,1,1],
  narr:['Twenty-seven of forty-four obligations evidenced. The pace is adequate but depends on tier two lineage arriving.'], asks:[]});

n('S3','strategy','G3','Evidence once, reuse everywhere',null,{
  bStart:'2025-04-01', bEnd:'2027-09-30', fStart:'2025-04-01', fEnd:'2027-09-30',
  hist:[4,3,3,2,2,1,-1],
  charter:{problem:'Evidence for every obligation is assembled by hand from six systems; the last thematic review took nine weeks of reconciliation.',
           value:'Obligations evidenced from one controlled data set, so a regulatory request is answered in days.'},
  narr:['No slippage at strategy level.'], asks:[]});

n('SS3','sub_strategy','S3','Lineage and control foundations',null,{
  bStart:'2025-04-01', bEnd:'2027-03-31', fStart:'2025-04-01', fEnd:'2027-04-30',
  hist:[5,4,3,1,2,0,-1], narr:['Lineage remains the constraint on everything downstream.'], asks:[]});

n('PG-EVID','program','SS3','Regulatory evidence layer','OU-CMP',{
  bStart:'2025-04-01', bEnd:'2027-03-31', fStart:'2025-04-01', fEnd:'2027-04-30',
  budget:420, spend:240, lead:'p6', reported:'amber', hist:[5,4,3,1,2,0,-1],
  charter:{problem:'Evidence reassembled by hand for every request.', value:'One controlled data set every obligation draws from.'},
  narr:['Compliance owns the programme; the lineage project inside it is owned by Data & AI and is the item holding the rest up.'], asks:[]});

n('PJ-LIN','project','PG-EVID','Data lineage capture','OU-DAI',{
  bStart:'2025-04-01', bEnd:'2026-09-25', fStart:'2025-04-01', fEnd:'2026-12-18',
  budget:3200, spend:1900, lead:'p7', reported:'red', hist:[15,13,12,9,6,5,3],
  needs:['DAI','BA','PJM','CMP'],
  team:[{p:'p24',role:'Data engineer (lead)',alloc:1.5},{p:'p10',role:'Business analyst',alloc:1},{p:'p18',role:'Project manager',alloc:1},{p:'p17',role:'Compliance partner',alloc:0.5}],
  mix:{PJM:15,BA:20,DAI:50,SEC:5,INF:10},
  ms:[['Source inventory','2025-08-29','2025-09-12'],['Lineage for tier 1','2026-03-27','2026-05-01'],['Lineage for tier 2','2026-09-25',null]],
  narr:['Tier one complete. Tier two blocked on source owners who have not committed dates.'],
  asks:['Mandate a response date from tier two source owners through the data governance forum.']});

n('PJ-CTRL','project','PG-EVID','Control attestation','OU-CMP',{
  bStart:'2025-09-01', bEnd:'2027-03-31', fStart:'2025-09-01', fEnd:'2027-04-16',
  budget:2300, spend:760, lead:'p6', reported:'amber', hist:[4,4,3,3,2,1,1],
  needs:['CMP','BA','PJM','SEC'],
  team:[{p:'p17',role:'Compliance partner (lead)',alloc:1.5},{p:'p20',role:'Business analyst',alloc:1},{p:'p19',role:'Project manager',alloc:1},{p:'p14',role:'Security assurance',alloc:0.5}],
  mix:{PJM:20,BA:30,SEC:10,CMP:40},
  ms:[['Control catalogue','2026-02-27','2026-02-27'],['Attestation workflow','2026-09-25',null],['Full coverage','2027-03-31',null]],
  narr:['Catalogue delivered on the day. Evidence standard goes to the September risk committee.'], asks:[]});

n('PG-FC','program','S3','Financial crime controls','OU-CMP',{
  bStart:'2025-06-02', bEnd:'2027-09-30', fStart:'2025-06-02', fEnd:'2027-09-30',
  budget:310, spend:170, lead:'p6', reported:'green', hist:[3,2,2,1,1,0,0],
  charter:{problem:'Screening and fraud detection run on separate ageing engines.', value:'One control stack with real-time signals.'},
  narr:['Both projects tracking. Sanctions is nearly complete.'], asks:[]});

n('PJ-SANC','project','PG-FC','Sanctions screening uplift','OU-SEC',{
  kind:'licence',
  bStart:'2025-06-02', bEnd:'2026-08-28', fStart:'2025-06-02', fEnd:'2026-08-28',
  budget:2600, spend:2200, lead:'p9', reported:'green', hist:[3,2,2,1,0,0,-1],
  needs:['SEC','CMP','DAI','PJM'],
  team:[{p:'p23',role:'Security assurance (lead)',alloc:1.5},{p:'p17',role:'Compliance partner',alloc:1},{p:'p13',role:'Data engineer',alloc:1},{p:'p21',role:'Project manager',alloc:0.5}],
  mix:{PJM:15,BA:20,DAI:15,SEC:30,CMP:20},
  ms:[['Engine replaced','2026-01-30','2026-01-16'],['Tuning complete','2026-05-29','2026-05-29'],['Decommission legacy','2026-08-28',null]],
  narr:['Two of three milestones achieved, one early and one on the day.'], asks:[]});

n('PJ-FRAUD','project','PG-FC','Real-time fraud signals','OU-DAI',{
  bStart:'2026-03-02', bEnd:'2027-09-30', fStart:'2026-03-02', fEnd:'2027-09-30',
  budget:2750, spend:340, lead:'p12', reported:'green', hist:[0,0,1,1,0,0,0],
  needs:['DAI','SEC','PJM','BA','CMP'],
  team:[{p:'p12',role:'Data engineer (lead)',alloc:1.5},{p:'p14',role:'Security assurance',alloc:1},{p:'p22',role:'Project manager',alloc:1},{p:'p16',role:'Business analyst',alloc:0.5}],
  mix:{PJM:15,BA:15,DAI:50,SEC:15,INF:5},
  ms:[['Signal spec','2026-07-31',null],['Model in shadow','2027-02-26',null],['Live decisioning','2027-09-30',null]],
  narr:['Early stage, tracking to plan.'], asks:[]});

/* GOAL 4 -------------------------------------------------------------------*/
n('G4','goal',null,'Reduce cost to serve per active customer by a fifth','OU-OPS',{
  measure:'Fully loaded cost to serve per active customer per year', unit:'£',
  base:38.4, target:30.7, current:35.1, betterIs:'lower', targetDate:'2027-12-31', lead:'p3',
  bStart:'2025-07-01', bEnd:'2027-12-31', fStart:'2025-07-01', fEnd:'2027-12-31',
  hist:[3,3,2,2,1,1,0],
  narr:['Cost to serve is down £3.30 of the £7.70 required. Workspace pilot data suggests the remainder is reachable.'], asks:[]});

n('S4','strategy','G4','One workspace for every case',null,{
  bStart:'2025-07-01', bEnd:'2027-06-30', fStart:'2025-07-01', fEnd:'2027-06-30',
  hist:[3,2,2,1,0,1,0],
  charter:{problem:'Operations colleagues move between fourteen applications per case and new joiners take eleven weeks to reach competence.',
           value:'One case workspace with the tools inside it, cutting handling time and time to competence.'},
  narr:['Steady. Handling time down 14% in the pilot group.'], asks:[]});

n('PG-WORK','program','S4','Case workspace','OU-OPS',{
  bStart:'2025-07-01', bEnd:'2027-06-30', fStart:'2025-07-01', fEnd:'2027-06-30',
  budget:390, spend:200, lead:'p8', reported:'green', hist:[3,2,2,1,0,1,0],
  charter:{problem:'Fourteen applications per case.', value:'One workspace, tools embedded.'},
  narr:['Operations owns the programme, and Development owns both build projects inside it.'], asks:[]});

n('PJ-CASE','project','PG-WORK','Workspace shell','OU-DEV',{
  bStart:'2025-07-01', bEnd:'2026-06-26', fStart:'2025-07-01', fEnd:'2026-07-17',
  budget:2400, spend:1290, lead:'p4', reported:'amber', hist:[5,4,4,3,3,2,2],
  needs:['INF','BA','PJM','SEC'],
  team:[{p:'p11',role:'Infrastructure lead (lead)',alloc:1.5},{p:'p10',role:'Business analyst',alloc:1},{p:'p18',role:'Project manager',alloc:1},{p:'p14',role:'Security assurance',alloc:0.5}],
  mix:{PJM:20,BA:30,DAI:5,SEC:10,INF:35},
  ms:[['Shell in pilot','2026-01-30','2026-02-06'],['Two case types','2026-06-26',null]],
  narr:['Second milestone is three weeks past its date and expected imminently.'], asks:[]});

n('PJ-TOOL','project','PG-WORK','Embedded tooling','OU-DEV',{
  kind:'licence',
  bStart:'2026-02-02', bEnd:'2027-06-30', fStart:'2026-02-02', fEnd:'2027-06-30',
  budget:2200, spend:290, lead:'p4', reported:'green', hist:[0,0,1,0,0,0,0],
  needs:['INF','BA','PJM','DAI','SEC'],
  team:[{p:'p15',role:'Infrastructure lead (lead)',alloc:1.5},{p:'p16',role:'Business analyst',alloc:1},{p:'p19',role:'Project manager',alloc:1},{p:'p13',role:'Data engineer',alloc:0.5}],
  mix:{PJM:15,BA:25,DAI:10,SEC:10,INF:40},
  ms:[['First 3 tools','2026-08-28',null],['Next 6 tools','2027-02-26',null],['Full set','2027-06-30',null]],
  narr:['Early stage.'], asks:[]});

n('PJ-TRAIN','project','PG-WORK','Competence pathway','OU-OPS',{
  kind:'people',
  bStart:'2026-04-01', bEnd:'2027-03-31', fStart:'2026-04-01', fEnd:'2027-04-30',
  budget:2300, spend:180, lead:'p8', reported:'amber', hist:[5,5,4,4,3,3,2],
  needs:['BA','PJM','CMP'],
  team:[{p:'p20',role:'Business analyst (lead)',alloc:1.5},{p:'p21',role:'Project manager',alloc:1},{p:'p17',role:'Compliance partner',alloc:1}],
  mix:{PJM:25,BA:45,CMP:30},
  ms:[['Curriculum built','2026-08-28',null],['First cohort','2026-11-27',null],['Embedded in BAU','2027-03-31',null]],
  narr:['Operations cannot release colleagues for a full first cohort; cut to twelve with a second added in Q1.'], asks:[]});


/* ---- licence and people initiatives ------------------------------------- */
n('LI-IDV','licence','SS1','Identity verification platform','OU-SEC',{
  vendor:'Veriport', product:'Veriport Assure', seats:120, unitCost:2400, renewal:'new',
  termStart:'2026-10-01', termEnd:'2027-09-30', autoRenew:false,
  bStart:'2026-06-01', bEnd:'2027-09-30', fStart:'2026-06-01', fEnd:'2027-09-30', lead:'p9',
  narr:['Required for the identity service. Procurement cannot start until the supplier decision is taken.'],
  asks:['Confirm the seat count before the October term start.']});

n('LI-OBS','licence','PG-EVID','Lineage tooling renewal','OU-DAI',{
  vendor:'Datamesh', product:'Datamesh Lineage', seats:40, unitCost:1850, renewal:'renewal',
  termStart:'2026-09-01', termEnd:'2027-08-31', autoRenew:true,
  bStart:'2026-07-01', bEnd:'2027-08-31', fStart:'2026-07-01', fEnd:'2027-08-31', lead:'p7',
  narr:['Auto-renews on 1 September unless cancelled sixty days out.']});

n('LI-WKS','licence','PG-WORK','Case workspace runtime','OU-OPS',{
  vendor:'Northgate', product:'Northgate Runtime', seats:900, unitCost:310, renewal:'new',
  termStart:'2026-11-01', termEnd:'2027-10-31', autoRenew:false,
  bStart:'2026-08-01', bEnd:'2027-10-31', fStart:'2026-08-01', fEnd:'2027-10-31', lead:'p8'});

n('PE-DAI','people','S3','Additional data engineering capacity','OU-DAI',{
  roleTitle:'Data engineer', discipline:'DAI', headcount:3, dayRate:640, daysPerYear:220, basis:'contract',
  bStart:'2026-09-01', bEnd:'2027-06-30', fStart:'2026-09-01', fEnd:'2027-06-30', lead:'p7',
  narr:['Tier two lineage cannot be delivered on the current establishment.'],
  asks:['Approve three contract data engineers from September.']});

n('PE-SEC','people','SS1','Security assurance uplift','OU-SEC',{
  roleTitle:'Security assurance analyst', discipline:'SEC', headcount:2, dayRate:590, daysPerYear:220,
  basis:'permanent', bStart:'2026-10-01', bEnd:'2027-12-31', fStart:'2026-10-01', fEnd:'2027-12-31', lead:'p9'});

n('PE-OPS','people','PG-WORK','Competence coaches','OU-OPS',{
  roleTitle:'Operations coach', discipline:'BA', headcount:2, dayRate:420, daysPerYear:200,
  basis:'contract', bStart:'2026-11-01', bEnd:'2027-06-30', fStart:'2026-11-01', fEnd:'2027-06-30', lead:'p8'});

/* two top-down envelopes, so the allocation gap has something to show */
N['S1'].budgetMode = 'topdown'; N['S1'].budget = 9800;    /* over-committed */
N['S3'].budgetMode = 'topdown'; N['S3'].budget = 14200;   /* headroom left */


/* secondary goal contribution, on top of the structural parent */
const ALIGNMENT = [
  {node:'PG-SERV', goal:'G4', weight:40, why:'Deflected contacts reduce cost to serve directly'},
  {node:'PG-WORK', goal:'G2', weight:25, why:'Workspace surfaces self-serve answers to agents'},
  {node:'PJ-LIN',  goal:'G1', weight:20, why:'Origination decisioning depends on the same lineage'},
];

/* ---- portfolios: one lens per org unit ----------------------------------- */
const PORTFOLIOS = {
  'PF-DEV':{org:'OU-DEV', name:'Development',    owner:'p1'},
  'PF-OPS':{org:'OU-OPS', name:'Operations',     owner:'p3'},
  'PF-CUS':{org:'OU-CUS', name:'Customer',       owner:'p5'},
  'PF-DAI':{org:'OU-DAI', name:'Data & AI',      owner:'p7'},
  'PF-SEC':{org:'OU-SEC', name:'Security',       owner:'p9'},
  'PF-INF':{org:'OU-INF', name:'Infrastructure', owner:'p11'},
  'PF-CMP':{org:'OU-CMP', name:'Compliance',     owner:'p6'},
};

/* ---- a second and third tenant ------------------------------------------ */
ORG['OU-KES-CH'] = {purpose:'Handles motor and property claims from notification to settlement.', costCentre:'', active:true, name:'Claims & handling', kind:'department', head:'k1', tenant:'T2'};
ORG['OU-KES-DT'] = {purpose:'Builds and runs the digital channels customers actually use.', costCentre:'', active:true, name:'Digital',           kind:'department', head:'k2', tenant:'T2'};
ORG['OU-HAL-NW'] = {purpose:'Operates and maintains the distribution network.', costCentre:'', active:true, name:'Network',           kind:'department', head:'h1', tenant:'T3'};
PEOPLE.k1 = {name:'Orla Byrne',    email:'orla.byrne@kestrel.example',    org:'OU-KES-CH', pos:'Director', disc:'PFM', mgr:null, cap:5, tenant:'T2'};
PEOPLE.k2 = {name:'Fionn Walsh',   email:'fionn.walsh@kestrel.example',   org:'OU-KES-DT', pos:'Lead',     disc:'PJM', mgr:'k1', cap:5, tenant:'T2'};
PEOPLE.k3 = {name:'Aoife Cullen',  email:'aoife.cullen@kestrel.example',  org:'OU-KES-DT', pos:'Manager',  disc:'BA',  mgr:'k2', cap:5, tenant:'T2'};
PEOPLE.h1 = {name:'Ingrid Solberg',email:'ingrid.solberg@halden.example', org:'OU-HAL-NW', pos:'Director', disc:'PFM', mgr:null, cap:5, tenant:'T3'};
PORTFOLIOS['PF-KES-CH'] = {org:'OU-KES-CH', name:'Claims & handling', owner:'k1', tenant:'T2'};
PORTFOLIOS['PF-KES-DT'] = {org:'OU-KES-DT', name:'Digital',           owner:'k2', tenant:'T2'};
PORTFOLIOS['PF-HAL-NW'] = {org:'OU-HAL-NW', name:'Network',           owner:'h1', tenant:'T3'};

n('K-G1','goal',null,'Settle a motor claim in under five days','OU-KES-CH',{tenant:'T2',
  measure:'Median days from notification to settlement', unit:'days',
  base:11.4, target:5, current:8.2, betterIs:'lower', targetDate:'2027-12-31', lead:'k1',
  bStart:'2026-03-02', bEnd:'2027-12-31', fStart:'2026-03-02', fEnd:'2027-12-31',
  narr:['Down from 11.4 to 8.2 days. The remaining gain sits almost entirely in first-notification triage.']});
n('K-S1','strategy','K-G1','Automate first notification of loss',null,{tenant:'T2',
  bStart:'2026-03-02', bEnd:'2027-09-30', fStart:'2026-03-02', fEnd:'2027-09-30',
  charter:{problem:'Every claim is keyed by hand from a phone call averaging nineteen minutes.',
           value:'Structured capture at first contact, so triage happens the same day.'}});
n('K-PG1','program','K-S1','Claims intake','OU-KES-CH',{tenant:'T2',
  bStart:'2026-03-02', bEnd:'2027-09-30', fStart:'2026-03-02', fEnd:'2027-11-30',
  budget:260, spend:150, lead:'k1', reported:'amber',
  charter:{problem:'Manual keying at first notification.', value:'Same-day triage.'}});
n('K-PJ1','project','K-PG1','Structured notification capture','OU-KES-DT',{tenant:'T2',
  bStart:'2026-03-02', bEnd:'2027-03-31', fStart:'2026-03-02', fEnd:'2027-05-29',
  budget:1450, spend:610, lead:'k2', reported:'amber', needs:['BA','PJM'],
  team:[{p:'k2',role:'Project manager',alloc:2},{p:'k3',role:'Business analyst',alloc:2}],
  ms:[['Discovery complete','2026-06-26','2026-07-10'],['Pilot intake','2026-11-27',null],['Full rollout','2027-03-31',null]],
  narr:['Discovery landed two weeks late. Pilot intake is the next commitment.']});
n('K-PJ2','project','K-PG1','Triage rules engine','OU-KES-DT',{tenant:'T2',
  bStart:'2026-06-01', bEnd:'2027-06-30', fStart:'2026-06-01', fEnd:'2027-06-30',
  budget:980, spend:180, lead:'k2', reported:'green', needs:['BA'],
  team:[{p:'k3',role:'Business analyst (lead)',alloc:1}],
  ms:[['Rules drafted','2026-10-30',null],['In shadow','2027-02-26',null]]});

n('H-G1','goal',null,'Cut unplanned network outage minutes by half','OU-HAL-NW',{tenant:'T3',
  measure:'Customer minutes lost per year', unit:'count',
  base:412000, target:206000, current:388000, betterIs:'lower', targetDate:'2028-12-31', lead:'h1',
  bStart:'2026-06-01', bEnd:'2028-12-31', fStart:'2026-06-01', fEnd:'2028-12-31'});
n('H-S1','strategy','H-G1','Condition-based maintenance',null,{tenant:'T3',
  bStart:'2026-06-01', bEnd:'2028-06-30', fStart:'2026-06-01', fEnd:'2028-06-30',
  charter:{problem:'Maintenance runs to a calendar, not to the condition of the asset.',
           value:'Intervene before failure, not on a schedule.'}});
n('H-PG1','program','H-S1','Asset telemetry','OU-HAL-NW',{tenant:'T3',
  bStart:'2026-06-01', bEnd:'2028-06-30', fStart:'2026-06-01', fEnd:'2028-06-30',
  budget:180, spend:40, lead:'h1', reported:'green',
  charter:{problem:'No condition data from the field.', value:'Telemetry from every substation.'}});


const RISKS = [
  {id:'R-041',node:'PJ-KYC', t:'Vendor cannot meet the agreed identity SLA at pilot volumes',cat:'Supplier',  p:4,i:5,owner:'p9', state:'mitigating'},
  {id:'R-038',node:'PJ-KYC', t:'Migration window collides with the year-end change freeze',  cat:'Delivery',  p:4,i:4,owner:'p5', state:'open'},
  {id:'R-052',node:'PJ-DEC', t:'Legacy rules cannot be reproduced without the original authors',cat:'Technical',p:3,i:5,owner:'p7',state:'mitigating'},
  {id:'R-060',node:'PG-ORIG',t:'Origination core slips past vendor end of support',          cat:'Regulatory',p:3,i:5,owner:'p1', state:'escalated'},
  {id:'R-019',node:'PJ-LIN', t:'Tier 2 source owners have not committed delivery dates',     cat:'Delivery',  p:4,i:3,owner:'p7', state:'open'},
  {id:'R-047',node:'PJ-NOTI',t:'Event backbone throughput below catalogue assumptions',      cat:'Technical', p:3,i:3,owner:'p11',state:'mitigating'},
  {id:'R-055',node:'PJ-TRAIN',t:'Operations cannot release colleagues for the first cohort', cat:'Resource',  p:4,i:2,owner:'p8', state:'open'},
  {id:'R-031',node:'PJ-CTRL',t:'Control owners dispute the attestation evidence standard',   cat:'Governance',p:2,i:3,owner:'p6', state:'mitigating'},
  {id:'R-012',node:'PJ-SANC',t:'Legacy engine decommission blocked by an unmigrated report', cat:'Technical', p:2,i:2,owner:'p6', state:'closed'},
];

const DEPS = [
  {from:'PJ-LIN', to:'PJ-DEC',  state:'at_risk',  agreed:null,        needed:'2026-09-30', what:'Tier 1 lineage feed for the decisioning audit trail', fo:'p7', to_:'p7'},
  {from:'PJ-KYC', to:'PJ-ONB',  state:'at_risk',  agreed:null,        needed:'2026-08-14', what:'Identity service endpoints for the assisted pilot',    fo:'p9', to_:'p10'},
  {from:'PJ-KYC', to:'PJ-SANC', state:'accepted', agreed:'2026-08-14',needed:'2026-08-28', what:'Screening hook in the new identity flow',              fo:'p9', to_:'p9'},
  {from:'PJ-CASE',to:'PJ-CHAT', state:'delivered',agreed:'2026-06-19',needed:'2026-06-26', what:'Workspace embed slot for assisted resolution',         fo:'p4', to_:'p12'},
  {from:'PJ-NOTI',to:'PJ-TOOL', state:'requested',agreed:null,        needed:'2026-11-27', what:'Notification events surfaced in the case workspace',   fo:'p11',to_:'p4'},
  {from:'PJ-CTRL',to:'PJ-LIN',  state:'accepted', agreed:'2026-10-16',needed:'2026-10-30', what:'Control catalogue as a lineage classification source', fo:'p6', to_:'p7'},
];

/* =============================================================================
   Tree
   ============================================================================= */
const NODE_RULES = [
  ['goal',null],['goal','goal'],['strategy','goal'],['sub_strategy','strategy'],
  ['program','strategy'],['program','sub_strategy'],['project','program'],
  ['licence','strategy'],['licence','sub_strategy'],['licence','program'],['licence','project'],
  ['people','strategy'],['people','sub_strategy'],['people','program'],['people','project'],
];
const canNest = (child, parent) => NODE_RULES.some(([c,p]) => c === child && p === parent);

const kids      = id => Object.values(N).filter(x => x.parent === id);
const ancestors = id => { const a=[]; let c=N[id]; while(c && c.parent){ a.unshift(c.parent); c=N[c.parent]; } return a; };
const descend   = id => kids(id).flatMap(c => [c.id, ...descend(c.id)]);
const subtree   = id => [id, ...descend(id)];
const roots     = () => Object.values(N).filter(x => !x.parent && (x.tenant || 'T1') === activeTenant());
const hostProgramme = id => { const a = ancestors(id).map(x=>N[x]).reverse().find(x=>x.type==='program'); return a ? a.id : null; };

const LEVEL = {goal:'Goal', strategy:'Strategy', sub_strategy:'Sub-strategy',
               program:'Programme', project:'Project', licence:'Licence', people:'People'};
const DELIVERY_TYPES = ['program','project','licence','people'];
const isDelivery = t => DELIVERY_TYPES.indexOf(t) >= 0;

/* =============================================================================
   Portfolio lens — owned / hosted / embedded
   ============================================================================= */
function portfolioMembers(pfId){
  const org = PORTFOLIOS[pfId].org;
  const out = [];
  Object.values(N).filter(x => x.type === 'program' || x.type === 'project').forEach(x => {
    const host = hostProgramme(x.id);
    const hostOrg = host ? N[host].owner : null;
    if(x.owner === org){
      out.push({node:x.id, type:x.type, membership:'owned', host, hostOrg,
                embedded: !!(hostOrg && hostOrg !== org)});
    } else if(hostOrg === org){
      out.push({node:x.id, type:x.type, membership:'hosted', host, hostOrg, embedded:false});
    }
  });
  return out;
}
const portfolioOf = orgId => Object.keys(PORTFOLIOS).find(k => PORTFOLIOS[k].org === orgId);

/* goals a portfolio's work reaches, structurally or by alignment */
function portfolioGoals(pfId){
  const s = new Set();
  portfolioMembers(pfId).filter(m => m.membership === 'owned').forEach(m => {
    ancestors(m.node).forEach(a => { if(N[a].type === 'goal') s.add(a); });
    ALIGNMENT.filter(al => al.node === m.node).forEach(al => s.add(al.goal));
  });
  return [...s];
}

/* =============================================================================
   Derivations — mirror node_progress() and node_computed_health()
   ============================================================================= */
const d      = s => s ? new Date(s) : null;
const days   = (a,b) => (a&&b) ? Math.round((d(b)-d(a))/86400000) : null;
const clamp  = x => Math.max(0, Math.min(100, Math.round(x)));
const money  = k => k == null ? '—' : k>=1000 ? '£'+(k/1000).toFixed(1)+'m' : '£'+k+'k';
const fmtDate= s => s ? new Date(s).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit'}) : '—';

function progress(id){
  const e = N[id], ks = kids(id);
  if(!ks.length){
    if(!e.ms.length) return e.manualProgress || 0;
    return Math.round(e.ms.filter(m=>m[2]).length / e.ms.length * 100);
  }
  let num=0, den=0;
  ks.forEach(k => { const w = Math.max(budgetOf(k.id), 1); num += progress(k.id)*w; den += w; });
  return den ? Math.round(num/den) : 0;
}
/* budget_amount is a node's OWN line. A programme's own line is its
   management cost; the delivery cost sits on its projects.

   budgetOf  = subtree total, for roll-up and weighting inside the tree
   ownBudget = the single line, for portfolio attribution — a department that
               owns both a programme and a project inside it must not have
               that project counted twice. */
const ownBudget = id => N[id].budget || 0;
const ownSpend  = id => N[id].spend  || 0;
const budgetOf  = id => subtree(id).reduce((s,x) => s + ownBudget(x), 0);
const spendOf   = id => subtree(id).reduce((s,x) => s + ownSpend(x), 0);
function elapsed(e){
  const tot = days(e.bStart, e.bEnd), gone = days(e.bStart, TODAY);
  if(!tot || tot <= 0) return 0;
  return Math.max(0, Math.min(1, gone/tot));
}
const openRisks = id => RISKS.filter(r => subtree(id).includes(r.node) && r.state !== 'closed');
const scopeDeps = id => DEPS.filter(x => subtree(id).includes(x.to) || subtree(id).includes(x.from));
const overdueMs = id => (N[id].ms||[]).filter(m => !m[2] && m[1] < TODAY);

function computedHealth(id){
  const e = N[id];
  const rs = openRisks(id), slip = days(e.bEnd, e.fEnd) || 0;
  const od = overdueMs(id), ard = scopeDeps(id).filter(x => x.state === 'at_risk' && subtree(id).includes(x.to));
  const worst = od.length ? Math.max(...od.map(m => days(m[1], TODAY))) : 0;
  if(rs.some(r => r.p*r.i >= 20) || slip > 30 || worst > 30) return 'red';
  if(rs.some(r => r.p*r.i >= 12) || slip > 7 || ard.length || od.length) return 'amber';
  return 'green';
}
const RANK = {not_reported:-1, green:0, amber:1, red:2};
const diverges = id => N[id].reported ? RANK[computedHealth(id)] > RANK[N[id].reported] : false;

function goalProgressPct(id){
  const g = N[id];
  if(g.base == null || g.target == null || g.current == null || g.base === g.target) return null;
  return clamp((g.current - g.base) / (g.target - g.base) * 100);
}

/* Resource mix. Derived from the team where there is one, so the mix on a
   scorecard and the people on the team tab can never tell different stories. */
function resourceMix(id){
  const e = N[id];
  if(e.team && e.team.length){
    const by = {}, tot = e.team.reduce((s,t) => s + (+t.alloc || 0), 0);
    if(tot > 0){
      e.team.forEach(t => { const d = (PEOPLE[t.p] || {}).disc; if(!d) return;
        by[d] = (by[d] || 0) + (+t.alloc || 0); });
      const keys = Object.keys(by).sort((a,b) => by[b] - by[a]);
      const out = {}; let acc = 0;
      keys.forEach((k,i) => { const v = i === keys.length - 1 ? 100 - acc : Math.round(by[k] / tot * 100);
        out[k] = v; acc += v; });
      return out;
    }
  }
  return e.mix || {};
}
const teamDays = id => (N[id].team || []).reduce((s,t) => s + (+t.alloc || 0), 0);
function personLoad(pid){
  let d = 0; Object.values(N).forEach(x => (x.team||[]).forEach(t => { if(t.p === pid) d += (+t.alloc||0); }));
  return d;
}

/* =============================================================================
   Scoring
   ============================================================================= */
const DIMS = {
  schedule:{name:'Schedule', formula:'100 − (slip ÷ baseline duration × 300)', f:e=>{
    const dur = days(e.bStart,e.bEnd), slip = days(e.bEnd,e.fEnd);
    if(!dur || dur<=0) return [null,'No baseline set'];
    return [clamp(100-(slip/dur)*300), slip>0?`+${slip}d against a ${dur}d baseline`:`On baseline (${dur}d)`];
  }},
  delivery:{name:'Delivery', formula:'progress ÷ elapsed time × 100', f:e=>{
    const exp = Math.round(elapsed(e)*100), act = progress(e.id);
    if(exp<=0) return [null,'Not started'];
    return [clamp(act/exp*100), `${act}% complete against ${exp}% of elapsed time`];
  }},
  cost:{name:'Cost', formula:'100 − overspend × 2.5, or underspend × 1.0', f:e=>{
    const b = budgetOf(e.id); if(!b) return [null,'No budget'];
    const exp = b*elapsed(e); if(exp<=0) return [null,'Not started'];
    const v = (spendOf(e.id)-exp)/b*100;
    return [clamp(100 - (v>0 ? v*2.5 : Math.abs(v))), `${money(spendOf(e.id))} of ${money(b)}, ${v>0?'+':''}${v.toFixed(0)}% against profile`];
  }},
  risk:{name:'Risk', formula:'100 − (highest × 2.5 + √total load × 3)', f:e=>{
    const rs = openRisks(e.id); if(!rs.length) return [100,'No open risks'];
    const top = Math.max(...rs.map(r=>r.p*r.i)), load = rs.reduce((s,r)=>s+r.p*r.i,0);
    return [clamp(100-(top*2.5+Math.sqrt(load)*3)), `${rs.length} open, highest scoring ${top}`];
  }},
  dependency:{name:'Dependency', formula:'100 − (at risk × 22) − (no agreed date × 10)', f:e=>{
    const ds = scopeDeps(e.id); if(!ds.length) return [100,'None recorded'];
    const ar = ds.filter(x=>x.state==='at_risk').length;
    const ua = ds.filter(x=>!x.agreed && x.state!=='delivered' && x.state!=='at_risk').length;
    return [clamp(100-ar*22-ua*10), `${ds.length} in scope, ${ar} at risk, ${ua} with no agreed date`];
  }},
  outcome:{name:'Outcome', formula:'progress of the measure toward its target', f:e=>{
    // for a goal, its own measure; for anything else, the goals it serves
    if(e.type === 'goal'){
      const p = goalProgressPct(e.id);
      return p === null ? [null,'No measure set'] : [p, `${e.base}${e.unit==='£'?'':' '+e.unit} → ${e.target}, now ${e.current} (${p}%)`];
    }
    const gs = new Set();
    ancestors(e.id).forEach(a => { if(N[a].type==='goal') gs.add(a); });
    ALIGNMENT.filter(a=>a.node===e.id).forEach(a=>gs.add(a.goal));
    const v = [...gs].map(goalProgressPct).filter(x=>x!==null);
    if(!v.length) return [null,'No goal reached'];
    const m = Math.round(v.reduce((a,b)=>a+b,0)/v.length);
    return [m, `${v.length} goal${v.length>1?'s':''} reached, average ${m}% to target`];
  }},
};

const WEIGHTS = {
  goal:        {outcome:40, delivery:25, schedule:15, risk:10, dependency:10},
  strategy:    {delivery:30, outcome:25, schedule:20, cost:10, risk:10, dependency:5},
  sub_strategy:{delivery:30, outcome:25, schedule:20, cost:10, risk:10, dependency:5},
  program:     {delivery:25, schedule:25, cost:15, risk:15, dependency:10, outcome:10},
  project:     {schedule:30, delivery:25, cost:20, risk:15, dependency:10},
  /* procurement and resourcing are judged on being in place, on cost, and on
     the exposure if they are not — there is no percentage complete to read */
  licence:     {schedule:35, cost:30, risk:20, outcome:15},
  people:      {schedule:35, cost:30, risk:20, outcome:15},
  portfolio:   {delivery:30, schedule:20, cost:20, risk:15, dependency:15},
};

function scorecard(id){
  const e = N[id], w = WEIGHTS[e.type];
  const rows = Object.keys(w).map(k => {
    const [v, ev] = DIMS[k].f(e);
    return {key:k, name:DIMS[k].name, weight:w[k], value:v, evidence:ev, formula:DIMS[k].formula};
  });
  const live = rows.filter(r => r.value !== null);
  const tw = live.reduce((s,r)=>s+r.weight,0);
  return {rows, total: tw ? Math.round(live.reduce((s,r)=>s+r.value*r.weight,0)/tw) : 0, redistributed: tw !== 100};
}

/* A portfolio is scored on the work it OWNS, budget weighted. Hosted work is
   someone else's to deliver, so it is reported but not scored here. */
function portfolioScorecard(pfId){
  const owned = portfolioMembers(pfId).filter(m => m.membership === 'owned');
  const w = WEIGHTS.portfolio;
  const rows = Object.keys(w).map(k => {
    let num=0, den=0, any=false;
    owned.forEach(m => {
      const [v] = DIMS[k].f(N[m.node]);
      if(v === null) return;
      const wt = Math.max(budgetOf(m.node),1);
      num += v*wt; den += wt; any = true;
    });
    return {key:k, name:DIMS[k].name, weight:w[k], formula:DIMS[k].formula,
            value: any ? clamp(num/den) : null,
            evidence: any ? `budget-weighted across ${owned.length} owned record${owned.length>1?'s':''}` : 'nothing owned to score'};
  });
  const live = rows.filter(r => r.value !== null);
  const tw = live.reduce((s,r)=>s+r.weight,0);
  return {rows, total: tw ? Math.round(live.reduce((s,r)=>s+r.value*r.weight,0)/tw) : 0, redistributed: tw !== 100};
}

const band = s => s>=80 ? ['a','On track'] : s>=65 ? ['b','Watch'] : s>=50 ? ['c','Concern'] : ['d','Intervene'];

const hash = s => { let h=0; for(const c of s) h=(h*31+c.charCodeAt(0))|0; return Math.abs(h); };
const prevDim = (id,key,value,delta) => clamp(value - Math.round(delta * (0.4 + (hash(id+key)%120)/100)));


/* =============================================================================
   RAID — risks, issues, actions, decisions — and change control.
   Risks already exist above. Issues are realised risks and share the shape.
   ============================================================================= */

const ISSUES = [
  {id:'I-014',node:'PJ-KYC', t:'Pilot cohort suspended after the third failed SLA window',      sev:'high',  raised:'2026-06-12',owner:'p9', state:'open',      impact:'Pilot cannot resume until the supplier evidences throughput at volume.'},
  {id:'I-021',node:'PJ-DEC', t:'Shadow run reconciliation gap larger than the tolerance',       sev:'high',  raised:'2026-05-20',owner:'p7', state:'mitigating',impact:'Wave one cutover cannot be authorised while the gap is open.'},
  {id:'I-009',node:'PJ-LIN', t:'Four tier two source owners have not responded in eight weeks', sev:'medium',raised:'2026-05-04',owner:'p7', state:'escalated', impact:'Tier two lineage cannot be scoped, so downstream returns stay manual.'},
  {id:'I-027',node:'PJ-NOTI',t:'Event backbone dropped messages under load test',                sev:'medium',raised:'2026-07-02',owner:'p11',state:'open',      impact:'Alert catalogue cannot be sized until partitioning is resolved.'},
  {id:'I-031',node:'PJ-CASE',t:'Second case type blocked on an unmigrated reference table',      sev:'low',   raised:'2026-07-08',owner:'p4', state:'mitigating',impact:'Milestone three weeks late and counting.'},
  {id:'I-006',node:'PJ-ONB', t:'Design tokens diverged between journey build and design system', sev:'low',   raised:'2026-04-18',owner:'p10',state:'closed',    impact:'Resolved by a fortnightly joint review.'},
];

const ACTIONS = [
  {id:'A-102',node:'PG-ORIG',t:'Obtain extended support quote for the legacy origination stack', owner:'p1', due:'2026-08-08',state:'open',      source:'Portfolio board, 3 Jul'},
  {id:'A-103',node:'PJ-KYC', t:'Complete technical qualification of the second identity supplier',owner:'p9', due:'2026-08-29',state:'in_progress',source:'Risk R-041'},
  {id:'A-104',node:'PJ-KYC', t:'Submit change freeze exemption request to the change board',      owner:'p5', due:'2026-08-14',state:'open',      source:'Risk R-038'},
  {id:'A-105',node:'PJ-DEC', t:'Extend the two rule authors\u2019 contracts to end of Q4',        owner:'p7', due:'2026-07-04',state:'overdue',   source:'Issue I-021'},
  {id:'A-106',node:'PJ-LIN', t:'Table tier two source owner escalation at data governance forum', owner:'p7', due:'2026-08-05',state:'in_progress',source:'Issue I-009'},
  {id:'A-107',node:'PJ-NOTI',t:'Run partitioning spike and size the remediation',                 owner:'p11',due:'2026-09-04',state:'open',      source:'Issue I-027'},
  {id:'A-108',node:'PJ-CTRL',t:'Take the attestation evidence standard to September risk committee',owner:'p6',due:'2026-09-11',state:'open',     source:'Risk R-031'},
  {id:'A-109',node:'PJ-TRAIN',t:'Confirm reduced cohort size with operations resourcing',         owner:'p8', due:'2026-08-22',state:'in_progress',source:'Risk R-055'},
  {id:'A-110',node:'PG-SERV',t:'Publish containment baseline for the next ten intents',           owner:'p5', due:'2026-08-28',state:'open',      source:'Programme review'},
  {id:'A-111',node:'PJ-SANC',t:'Confirm legacy engine decommission window with infrastructure',   owner:'p9', due:'2026-08-15',state:'in_progress',source:'Milestone dependency'},
  {id:'A-112',node:'PG-ORIG',t:'Secure written Q3 and Q4 commitments from capability teams',      owner:'p4', due:'2026-08-19',state:'open',      source:'Programme review'},
  {id:'A-098',node:'PJ-ONB', t:'Establish fortnightly joint design review with the design system',owner:'p10',due:'2026-05-02',state:'closed',    source:'Issue I-006'},
];

const DECISIONS = [
  {id:'D-044',node:'PG-ORIG',t:'Proceed with parallel identity supplier qualification',       by:'p1', date:'2026-07-03',state:'approved',
   rationale:'Single supplier exposure on the critical path was judged unacceptable against the March 2027 support deadline.', impactNote:'Adds an estimated £340k not currently in the forecast.'},
  {id:'D-045',node:'PJ-DEC', t:'Split cutover into two waves rather than one',                by:'p4', date:'2026-04-17',state:'approved',
   rationale:'A single cutover concentrated too much risk in one change window.', impactNote:'Adds four weeks to the project but reduces rollback exposure.'},
  {id:'D-046',node:'PJ-TRAIN',t:'Reduce first cohort from twenty-four to twelve',             by:'p3', date:'2026-06-25',state:'approved',
   rationale:'Operations could not release the colleagues without breaching service levels.', impactNote:'Second cohort added in Q1, pushing full embedding by one quarter.'},
  {id:'D-047',node:'PG-EVID',t:'Adopt the group evidence standard rather than a bespoke one', by:'p2', date:'2026-03-12',state:'approved',
   rationale:'A bespoke standard would not have survived external review.', impactNote:'No schedule impact; removes a category of rework.'},
  {id:'D-048',node:'PG-ORIG',t:'Defer wave two into the next financial year',                 by:'p1', date:null,        state:'pending',
   rationale:'Under consideration at the August board. Depends on the extended support quote.', impactNote:'Would breach the vendor support date unless support is extended.'},
  {id:'D-049',node:'PJ-BRANDX',t:'placeholder',by:'p5',date:null,state:'withdrawn',rationale:'',impactNote:''},
  {id:'D-050',node:'PG-SERV',t:'Prioritise the top ten intents ahead of the notification catalogue',by:'p5',date:'2026-02-06',state:'approved',
   rationale:'Containment gains were available sooner from intents than from proactive alerts.', impactNote:'Notifications start three months later than first planned.'},
];

const CHANGES = [
  {id:'C-071',node:'PJ-KYC', t:'Extend identity migration to 30 September',       type:'schedule',state:'approved', raised:'2026-06-05',by:'p9',approver:'p1',
   days:124, cost:0,   note:'Rebaseline following the third failed supplier SLA window.'},
  {id:'C-072',node:'PJ-KYC', t:'Add second identity supplier to scope',           type:'scope',   state:'submitted',raised:'2026-07-10',by:'p9',approver:'p1',
   days:0,   cost:340, note:'Qualification and contracting for a parallel supplier.'},
  {id:'C-073',node:'PJ-DEC', t:'Split cutover into two waves',                    type:'schedule',state:'approved', raised:'2026-04-10',by:'p7',approver:'p4',
   days:27,  cost:0,   note:'Reduces rollback exposure at the cost of four weeks.'},
  {id:'C-074',node:'PJ-LIN', t:'Extend tier two lineage to 18 December',          type:'schedule',state:'approved', raised:'2026-05-15',by:'p7',approver:'p6',
   days:84,  cost:0,   note:'Source owner engagement not resolved in the original window.'},
  {id:'C-075',node:'PJ-TRAIN',t:'Reduce cohort size and add a second cohort',     type:'scope',   state:'approved', raised:'2026-06-20',by:'p8',approver:'p3',
   days:30,  cost:0,   note:'Operations resourcing constraint.'},
  {id:'C-076',node:'PJ-NOTI',t:'Add partitioning remediation to scope',           type:'scope',   state:'draft',    raised:'2026-07-16',by:'p11',approver:'p5',
   days:30,  cost:120, note:'Sizing pending the load test outcome.'},
  {id:'C-077',node:'PG-ORIG',t:'Extend legacy stack vendor support by nine months',type:'cost',   state:'submitted',raised:'2026-07-04',by:'p1',approver:'p1',
   days:0,   cost:890, note:'Required if wave two moves into the next financial year.'},
  {id:'C-078',node:'PJ-ONB', t:'Align component set with the design system',      type:'scope',   state:'rejected', raised:'2026-03-28',by:'p10',approver:'p5',
   days:0,   cost:75,  note:'Rejected; absorbed into business as usual design review instead.'},
];

/* the placeholder above exists to prove the filters drop unresolvable rows */
const RAID_OK = r => !!N[r.node] || !!PORTFOLIOS[r.node];

const inScope = (nodeId, list) => list.filter(r => RAID_OK(r) && subtree(nodeId).includes(r.node));
const raidFor = id => ({
  risks:     RISKS.filter(r => subtree(id).includes(r.node) && r.state !== 'closed'),
  issues:    inScope(id, ISSUES).filter(r => r.state !== 'closed'),
  actions:   inScope(id, ACTIONS).filter(r => r.state !== 'closed'),
  decisions: inScope(id, DECISIONS).filter(r => r.state !== 'withdrawn'),
});
const changesFor = id => inScope(id, CHANGES);
const isOverdue = a => a.state !== 'closed' && a.due < TODAY;

/* =============================================================================
   Update function — a period update mutates the record and everything
   derived from it recomputes. This is what a team actually does monthly.
   ============================================================================= */
function applyUpdate(id, patch){
  const e = N[id];
  const before = {score: null, health: computedHealth(id)};
  Object.keys(patch).forEach(k => {
    if(patch[k] === '' || patch[k] == null) return;
    if(k === 'msActual'){
      Object.entries(patch.msActual).forEach(([i, v]) => { e.ms[+i][2] = v || null; });
    } else e[k] = patch[k];
  });
  return {before, after:{health: computedHealth(id)}};
}

/* =============================================================================
   Filtering — one predicate used by every list in the application
   ============================================================================= */
function matches(id, f){
  const e = N[id];
  if((e.tenant || 'T1') !== activeTenant()) return false;
  if(f.q){
    const hay = (e.name + ' ' + (e.code||'') + ' ' + (e.measure||'')).toLowerCase();
    if(!hay.includes(f.q.toLowerCase())) return false;
  }
  if(f.org && !matchesFunction(id, f.org)) return false;
  if(f.kind && (e.kind || 'work') !== f.kind) return false;
  if(f.health && computedHealth(id) !== f.health) return false;
  if(f.band){
    const b = band(scorecard(id).total)[1];
    if(b !== f.band) return false;
  }
  if(f.goal){
    const gs = new Set(ancestors(id).filter(a => N[a].type === 'goal'));
    ALIGNMENT.filter(a => a.node === id).forEach(a => gs.add(a.goal));
    if(!gs.has(f.goal)) return false;
  }
  return true;
}
const nodesOfType = (t, f) => Object.values(N).filter(x =>
  x.type === t && (x.tenant || 'T1') === activeTenant() && (!f || matches(x.id, f)));

/* =============================================================================
   CSV — used by every download button
   ============================================================================= */
function toCSV(headers, rows){
  const q = v => {
    const s = v == null ? '' : String(v);
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g,'""') + '"' : s;
  };
  return headers.map(q).join(',') + '\n' + rows.map(r => r.map(q).join(',')).join('\n');
}


/* =============================================================================
   Initiative types.

   Under a strategy or sub-strategy you first decide what kind of thing this
   is, and only then what record it becomes:

     Work     → a programme or a project
     Licence  → software to buy or renew
     People   → headcount to add or extend

   Licence and people are first-class records rather than tags, because they
   have a different financial shape: a licence is seats times unit cost over a
   term, headcount is a day rate times days. Both roll into the same forecast
   and actuals as delivery work.
   ============================================================================= */

const INITIATIVE = {
  work:    {label:'Work',    becomes:['program','project'],
            note:'Delivery effort. Becomes a programme or a project.'},
  licence: {label:'Licence', becomes:['licence'],
            note:'Software to buy new or renew. Cost is seats times unit cost over the term.'},
  people:  {label:'People',  becomes:['people'],
            note:'Headcount to add or extend. Cost is day rate times days across the period.'},
};
const INITIATIVE_OF = {program:'work', project:'work', licence:'licence', people:'people'};

/* annualised cost of a licence or people record, from its own fields */
function initiativeCost(id){
  const e = N[id];
  if(e.type === 'licence'){
    const seats = +e.seats || 0, unit = +e.unitCost || 0;
    return Math.round(seats * unit / 1000);           // £k a year
  }
  if(e.type === 'people'){
    const heads = +e.headcount || 0, rate = +e.dayRate || 0, days = +e.daysPerYear || 220;
    return Math.round(heads * rate * days / 1000);    // £k a year
  }
  return null;
}
function licenceStatus(e){
  if(e.type !== 'licence' || !e.termEnd) return null;
  const left = days(TODAY, e.termEnd);
  if(left < 0) return ['red', 'Expired ' + Math.abs(left) + ' days ago'];
  if(left <= 90) return ['amber', 'Renews in ' + left + ' days'];
  return ['green', 'Renews in ' + left + ' days'];
}

/* =============================================================================
   Budgeting.

   Every record carries its own budget line. A parent is either
     bottom-up  its number is whatever its children add up to, or
     top-down   its number is an envelope, and the children are drawn from it.

   Top-down is the interesting one, because the envelope and the sum of the
   children can disagree — that gap is either unallocated headroom or an
   overcommitment, and it is the thing a portfolio board actually argues about.
   ============================================================================= */

let BUDGET = [];   // {node, period, kind:'forecast'|'actual', amount}
const BUDGET_KIND = ['forecast', 'actual'];

const budgetMode = id => (N[id] || {}).budgetMode || 'bottomup';
const ownEnvelope = id => (N[id] || {}).budget || 0;

/* what this record and everything under it is expected to cost */
function plannedTotal(id){
  const e = N[id];
  if(!e) return 0;
  if(budgetMode(id) === 'topdown') return ownEnvelope(id);
  const own = ownEnvelope(id) + (initiativeCost(id) || 0);
  return own + kids(id).reduce((s, k) => s + plannedTotal(k.id), 0);
}
/* what the children actually add up to, whatever the parent says */
const childDemand = id => kids(id).reduce((s, k) => s + plannedTotal(k.id), 0);

function allocation(id){
  if(budgetMode(id) !== 'topdown') return null;
  const env = ownEnvelope(id), dem = childDemand(id);
  return {envelope:env, demand:dem, gap:env - dem,
          state: dem > env ? 'over' : env - dem > env * 0.1 ? 'unallocated' : 'balanced'};
}

const lines = (id, kind) => BUDGET.filter(b => b.node === id && (!kind || b.kind === kind));
const lineSum = (id, kind, upTo) => lines(id, kind)
  .filter(b => !upTo || PERIODS.indexOf(b.period) <= PERIODS.indexOf(upTo))
  .reduce((s, b) => s + b.amount, 0);

/* roll a phased figure up the tree */
function phased(id, kind, upTo){
  return lineSum(id, kind, upTo) + kids(id).reduce((s, k) => s + phased(k.id, kind, upTo), 0);
}
const actualToDate = id => phased(id, 'actual');
const forecastTotal = id => phased(id, 'forecast');

function budgetVariance(id){
  const plan = plannedTotal(id), fc = forecastTotal(id), act = actualToDate(id);
  return {plan, forecast:fc, actual:act,
          variance: plan - fc,
          variancePct: plan ? Math.round((plan - fc) / plan * 1000) / 10 : 0,
          burn: plan ? Math.round(act / plan * 100) : 0};
}

/* Phase each record's money across the eight periods. Actuals for periods that
   have passed, forecast for the rest, with the forecast reflecting whatever
   overspend the actuals already show. */
function seedBudget(){
  BUDGET = [];
  Object.values(N).forEach(e => {
    const total = ownEnvelope(e.id) + (initiativeCost(e.id) || 0);
    if(!total) return;
    const elapsedFrac = Math.max(0.05, Math.min(1, elapsed(e)));
    const perPeriod = total * elapsedFrac / PERIODS.length;
    const drift = 1 + (hash(e.id) % 26 - 8) / 100;      // -8% to +17%, stable per record
    PERIODS.forEach((p, i) => {
      const past = i < 7;
      const amount = Math.round(perPeriod * (past ? drift : 1));
      if(!amount) return;
      BUDGET.push({node:e.id, period:p, kind:past ? 'actual' : 'forecast', amount});
      if(past) BUDGET.push({node:e.id, period:p, kind:'forecast', amount:Math.round(perPeriod)});
    });
  });
}

function validateBudgetLine(d){
  const p = [];
  if(!d.node || !N[d.node]) p.push('node|Choose the record.');
  if(!d.period) p.push('period|Choose a period.');
  if(BUDGET_KIND.indexOf(d.kind) < 0) p.push('kind|Choose forecast or actual.');
  if(d.amount === '' || d.amount == null || isNaN(+d.amount)) p.push('amount|Enter an amount.');
  else if(+d.amount < 0) p.push('amount|Amounts cannot be negative.');
  if(d.kind === 'actual' && d.period && PERIODS.indexOf(d.period) > 6)
    p.push('period|An actual cannot be recorded for a period that has not finished.');
  return p;
}
function createBudgetLine(d){
  const existing = BUDGET.find(b => b.node === d.node && b.period === d.period && b.kind === d.kind);
  if(existing){ existing.amount = +d.amount; return existing; }
  const b = {node:d.node, period:d.period, kind:d.kind, amount:+d.amount};
  BUDGET.push(b);
  return b;
}
function setBudgetMode(id, mode){ N[id].budgetMode = mode; }

/* =============================================================================
   Validation for the two new record types
   ============================================================================= */
function validateLicence(d){
  const p = [];
  if(!(d.vendor || '').trim()) p.push('vendor|Name the supplier.');
  if(!(d.product || '').trim()) p.push('product|Name the product.');
  if(!(+d.seats > 0)) p.push('seats|How many seats or units?');
  if(!(+d.unitCost > 0)) p.push('unitCost|What does one cost per year?');
  if(!d.termStart) p.push('termStart|When does the term start?');
  if(!d.termEnd) p.push('termEnd|When does it end or come up for renewal?');
  else if(d.termStart && d.termEnd <= d.termStart) p.push('termEnd|The term must end after it starts.');
  if(['new','renewal'].indexOf(d.renewal) < 0) p.push('renewal|Is this new, or a renewal?');
  return p;
}
function validatePeopleReq(d){
  const p = [];
  if(!(d.roleTitle || '').trim()) p.push('roleTitle|What is the role?');
  if(!d.discipline) p.push('discipline|Which discipline?');
  if(!(+d.headcount > 0)) p.push('headcount|How many people?');
  if(!(+d.dayRate > 0)) p.push('dayRate|What is the day rate?');
  if(!d.basis) p.push('basis|Permanent, or contract?');
  if(!d.bStart) p.push('bStart|When do they start?');
  if(!d.bEnd) p.push('bEnd|Until when?');
  else if(d.bStart && d.bEnd <= d.bStart) p.push('bEnd|The end must fall after the start.');
  return p;
}

/* =============================================================================
   Stage gates. Every delivery record gets a default set on creation; extra
   gates can be added by hand. A gate is the point where somebody decides
   whether the thing carries on, so it carries a chair and an outcome rather
   than just a tick.
   ============================================================================= */

const INITIATIVE_KIND = {
  work:   {label:'Work',    note:'Delivery effort — build, change, migration'},
  licence:{label:'Licence', note:'Software licence or subscription to acquire or renew'},
  people: {label:'People',  note:'Capability, training or resourcing initiative'},
};

const GATE_SETS = {
  project:  [['G0','Concept',0],['G1','Business case',1],['G2','Design signed off',2],
             ['G3','Build complete',3],['G4','Go live',4],['G5','Benefits realised',5]],
  program:  [['P0','Mandate',0],['P1','Blueprint',1],['P2','Tranche 1 close',2],
             ['P3','Tranche 2 close',3],['P4','Programme close',4]],
  portfolio:[['F0','Portfolio mandate',0],['F1','Annual plan approved',1],
             ['F2','Mid-year review',2],['F3','Year end review',3]],
};
const GATE_STATE = ['planned','passed','passed_with_conditions','failed','waived','deferred'];
const GATE_LABEL = {planned:'Planned', passed:'Passed', passed_with_conditions:'Passed with conditions',
                    failed:'Failed', waived:'Waived', deferred:'Deferred'};

let GATES = [];

function seedGates(){
  GATES = [];
  Object.values(N).filter(x => x.type === 'project' || x.type === 'program').forEach(e => {
    const set = GATE_SETS[e.type] || [];
    const span = days(e.bStart, e.bEnd) || 365;
    const prog = progress(e.id);
    set.forEach(([code, name, seq]) => {
      const at = e.bStart
        ? new Date(new Date(e.bStart).getTime() + span * ((seq + 1) / (set.length + 1)) * 86400000)
            .toISOString().slice(0, 10)
        : null;
      const past = at && at < TODAY;
      const reached = prog >= Math.round((seq + 1) / (set.length + 1) * 100);
      let state = 'planned', actual = null, outcome = '';
      if(past && reached){ state = 'passed'; actual = at; outcome = 'Approved to proceed.'; }
      else if(past && !reached){
        if(seq === 0){ state = 'passed'; actual = at; outcome = 'Approved to proceed.'; }
        else { state = 'deferred'; outcome = 'Not held — prerequisites not met.'; }
      }
      GATES.push({id:e.id + '-' + code, node:e.id, code, name, seq, planned:at, actual, state,
                  chair:e.lead || null, outcome, conditions:''});
    });
  });
  /* portfolios get an annual governance cycle rather than a delivery one */
  Object.keys(PORTFOLIOS).forEach(pf => {
    GATE_SETS.portfolio.forEach(([code, name, seq]) => {
      const at = ['2026-01-30','2026-03-27','2026-07-31','2026-12-18'][seq];
      const past = at < TODAY;
      GATES.push({id:pf + '-' + code, node:pf, code, name, seq,
                  planned:at, actual:past ? at : null, state:past ? 'passed' : 'planned',
                  chair:PORTFOLIOS[pf].owner, outcome:past ? 'Held and minuted.' : '', conditions:''});
    });
  });

  /* a couple of real outcomes so the log is not uniform */
  const cond = GATES.find(g => g.node === 'PJ-DEC' && g.code === 'G2');
  if(cond){ cond.state = 'passed_with_conditions'; cond.actual = cond.planned;
    cond.outcome = 'Design approved subject to the reconciliation gap being closed before build sign-off.';
    cond.conditions = 'Close the shadow-run reconciliation gap. Evidence to the design authority by end of Q3.'; }
  const failed = GATES.find(g => g.node === 'PJ-KYC' && g.code === 'G3');
  if(failed){ failed.state = 'failed'; failed.actual = failed.planned;
    failed.outcome = 'Not approved. Supplier failed the throughput test at pilot volumes for the third time.'; }
}

function gatesFor(id){
  let scope;
  if(N[id]) scope = subtree(id);
  else if(PORTFOLIOS[id]) scope = [id].concat(
    portfolioMembers(id).filter(x => x.membership === 'owned').map(x => x.node));
  else scope = [id];
  return GATES.filter(g => scope.indexOf(g.node) >= 0)
    .sort((a, b) => ((a.planned || '9999') < (b.planned || '9999') ? -1 : 1));
}
const ownGates = id => GATES.filter(g => g.node === id).sort((a, b) => a.seq - b.seq);
const gateOverdue = g => (g.state === 'planned' || g.state === 'deferred') && g.planned && g.planned < TODAY;
const nextGate = id => ownGates(id).find(g => g.state === 'planned' || g.state === 'deferred') || null;

function gateHealth(id){
  const g = gatesFor(id);
  const failed = g.filter(x => x.state === 'failed').length;
  const overdue = g.filter(gateOverdue).length;
  const cond = g.filter(x => x.state === 'passed_with_conditions').length;
  if(failed) return ['red', failed + ' gate' + (failed > 1 ? 's' : '') + ' failed'];
  if(overdue) return ['amber', overdue + ' gate' + (overdue > 1 ? 's' : '') + ' past its date'];
  if(cond) return ['amber', cond + ' passed with conditions outstanding'];
  return ['green', 'no gate overdue'];
}

function validateGate(d){
  const p = [];
  if(!(d.name || '').trim()) p.push('name|Name the gate.');
  if(!d.node || !scopeExists(d.node)) p.push('node|Choose the record or portfolio.');
  if(!d.planned) p.push('planned|Give it a planned date.');
  if(!d.chair) p.push('chair|Name who chairs it.');
  if(['passed', 'passed_with_conditions', 'failed'].indexOf(d.state) >= 0){
    if(!d.actual) p.push('actual|A gate that has happened needs the date it happened.');
    else if(d.actual > TODAY) p.push('actual|That date is in the future.');
    if(!(d.outcome || '').trim()) p.push('outcome|Record what was decided.');
  }
  if(d.state === 'passed_with_conditions' && !(d.conditions || '').trim())
    p.push('conditions|Conditional means there are conditions. List them.');
  return p;
}

function createGate(d){
  const n = ownGates(d.node).length;
  const g = {id:d.node + '-X' + (n + 1), node:d.node, code:'X' + (n + 1), name:d.name.trim(),
             seq:100 + n, planned:d.planned, actual:d.actual || null, state:d.state || 'planned',
             chair:d.chair, outcome:d.outcome || '', conditions:d.conditions || ''};
  GATES.push(g);
  return g.id;
}

/* =============================================================================
   Status commentary. One comment per record per period. A parent can pull a
   draft together from everything beneath it, which is then edited by hand.
   ============================================================================= */

let COMMENTS = [];
const commentFor = (id, period) => COMMENTS.find(c => c.node === id && c.period === (period || PERIODS[7]));

function saveComment(id, period, text, author, source){
  const p = period || PERIODS[7];
  const existing = commentFor(id, p);
  if(existing){
    existing.text = text;
    existing.source = source || existing.source;
    existing.author = author || existing.author;
    existing.at = TODAY;
    return existing;
  }
  const c = {id:'CM-' + (COMMENTS.length + 1), node:id, period:p, text,
             author:author || (N[id] || {}).lead || null, source:source || 'manual', at:TODAY};
  COMMENTS.push(c);
  return c;
}

function seedComments(){
  COMMENTS = [];
  Object.values(N).forEach(e => {
    if(e.narr && e.narr.length) saveComment(e.id, PERIODS[7], e.narr.join('\n\n'), e.lead, 'manual');
  });
}

const firstSentence = t => {
  const s = String(t || '').trim().split(/\.\s/)[0];
  return s ? (s.endsWith('.') ? s : s + '.') : '';
};
const lowerFirst = t => t ? t.charAt(0).toLowerCase() + t.slice(1) : t;

/* Compose a draft roll-up from the children. Deterministic rather than
   generative: it reads the numbers and each child's own comment and assembles
   prose the author then edits. What it cannot see, it says it cannot see. */
function rollUpDraft(id){
  const e = N[id], ks = kids(id);
  if(!ks.length) return null;
  const rows = ks.map(k => ({k, sc:scorecard(k.id).total, h:computedHealth(k.id),
                             slip:days(k.bEnd, k.fEnd) || 0, cm:commentFor(k.id)}))
                 .sort((a, b) => a.sc - b.sc);
  const worst = rows[0], best = rows[rows.length - 1];
  const red = rows.filter(x => x.h === 'red'), amber = rows.filter(x => x.h === 'amber');
  const slipped = rows.filter(x => x.slip > 30);
  const word = {goal:'strategy', strategy:'programme', sub_strategy:'programme',
                program:'project', project:'workstream'}[e.type] || 'record';
  const plural = ks.length === 1 ? word : word + 's';
  const sc = scorecard(id);

  const para = [];
  para.push('Across ' + ks.length + ' ' + plural + ', the composite is ' + sc.total
    + ' (' + band(sc.total)[1].toLowerCase() + '), with ' + red.length + ' calculating red and '
    + amber.length + ' amber. '
    + (slipped.length
        ? slipped.length + ' ' + (slipped.length === 1 ? word + ' is' : word + 's are')
          + ' more than thirty days past baseline.'
        : 'Nothing is more than thirty days past baseline.'));

  const gh = gateHealth(id);
  if(gh[0] !== 'green') para.push('On governance, ' + gh[1] + '.');

  if(worst && worst.sc < 70){
    para.push(worst.k.name + ' is the constraint at ' + worst.sc + '. '
      + (worst.cm ? 'Its own report this period: ' + firstSentence(worst.cm.text)
                  : 'It has not reported this period, which is itself worth chasing.'));
  }
  if(best && best.sc >= 80 && best !== worst){
    para.push(best.k.name + ' is the strongest at ' + best.sc
      + (best.cm ? ', reporting ' + lowerFirst(firstSentence(best.cm.text)) : '.'));
  }

  const asks = ks.flatMap(k => (k.asks || []).map(a => a));
  if(asks.length) para.push('Decisions sought from below: ' + asks.join(' '));

  const silent = rows.filter(x => !x.cm).map(x => x.k.name);
  if(silent.length) para.push('No commentary received from ' + silent.join(', ') + '.');

  return para.join('\n\n');
}

/* =============================================================================
   RAID scope widened: an item can sit on any node OR on a portfolio.
   ============================================================================= */

const isPortfolioScope = ref => !!PORTFOLIOS[ref];
const scopeExists = ref => !!N[ref] || !!PORTFOLIOS[ref];
const scopeName = ref => N[ref] ? N[ref].name : PORTFOLIOS[ref] ? PORTFOLIOS[ref].name : ref;

function raidForPortfolio(pf){
  const owned = portfolioMembers(pf).filter(x => x.membership === 'owned').map(x => x.node);
  const inScope = ref => ref === pf || owned.indexOf(ref) >= 0;
  return {
    risks:     RISKS.filter(r => inScope(r.node) && r.state !== 'closed'),
    issues:    ISSUES.filter(r => inScope(r.node) && r.state !== 'closed'),
    actions:   ACTIONS.filter(r => inScope(r.node) && r.state !== 'closed'),
    decisions: DECISIONS.filter(r => inScope(r.node) && r.state !== 'withdrawn'),
  };
}
const changesForPortfolio = pf => {
  const owned = portfolioMembers(pf).filter(x => x.membership === 'owned').map(x => x.node);
  return CHANGES.filter(c => c.node === pf || owned.indexOf(c.node) >= 0);
};

/* =============================================================================
   Tenancy and access.

   Four roles, in a straight line of decreasing reach:

     Super admin   the platform itself. Every tenant, billing, and the power to
                   act as someone else. There should be very few of these.
     System admin  platform operations. Configuration, integrations and health,
                   but not a tenant's business data and not billing.
     Tenant admin  everything inside one tenant: its users, its reference data,
                   its settings and its records.
     Tenant user   reads their tenant, writes commentary and raises RAID. They
                   do not create records or move money.

   Two things worth being explicit about. Reach is not the same as permission:
   a system admin outranks a tenant admin but deliberately cannot read a
   tenant's records, because operating the platform does not require it. And
   a tenant user's edit rights come from being named on a record, not from the
   role — the role sets the ceiling, the assignment opens the door.
   ============================================================================= */

const CAPS = {
  'platform.tenants':   'Create, suspend and configure tenants',
  'platform.users':     'Manage platform-level accounts',
  'platform.billing':   'Plans, seats and invoicing',
  'platform.impersonate':'Act as another user',
  'platform.audit':     'Read the platform audit log',
  'system.settings':    'Authentication, retention and regional settings',
  'system.integrations':'Connect and configure external systems',
  'system.health':      'Service health and job status',
  'tenant.settings':    'Scoring thresholds, periods, currency, gate sets',
  'tenant.users':       'Invite, deactivate and re-role users in this tenant',
  'tenant.reference':   'Departments, disciplines and people',
  'record.view':        'Read records in this tenant',
  'record.create':      'Create goals, strategies and initiatives',
  'record.edit':        'Edit records and submit period updates',
  'record.delete':      'Remove records',
  'budget.view':        'See plan, forecast and actuals',
  'budget.edit':        'Set envelopes and enter budget lines',
  'gate.view':          'See stage gates',
  'gate.approve':       'Record a gate outcome',
  'raid.create':        'Raise risks, issues, actions and decisions',
  'comment.write':      'Write status commentary',
  'report.view':        'Open and export reports',
};

const ROLES = {
  super_admin: {label:'Super admin', rank:0, scope:'platform',
    note:'The platform. Every tenant, and the ability to act as anyone.',
    caps:['platform.tenants','platform.users','platform.billing','platform.impersonate','platform.audit',
          'system.settings','system.integrations','system.health',
          'tenant.settings','tenant.users','tenant.reference',
          'record.view','record.create','record.edit','record.delete',
          'budget.view','budget.edit','gate.view','gate.approve','raid.create','comment.write','report.view']},
  system_admin:{label:'System admin', rank:1, scope:'platform',
    note:'Runs the platform. Deliberately cannot read a tenant\u2019s records.',
    caps:['platform.tenants','platform.audit','system.settings','system.integrations','system.health']},
  tenant_admin:{label:'Tenant admin', rank:2, scope:'tenant',
    note:'Everything inside one tenant, including its users and settings.',
    caps:['tenant.settings','tenant.users','tenant.reference',
          'record.view','record.create','record.edit','record.delete',
          'budget.view','budget.edit','gate.view','gate.approve','raid.create','comment.write','report.view']},
  tenant_user: {label:'Tenant user', rank:3, scope:'tenant',
    note:'Reads the tenant, writes commentary, raises RAID. Edits only where named on the record.',
    caps:['record.view','budget.view','gate.view','raid.create','comment.write','report.view']},
};
const ROLE_ORDER = ['super_admin','system_admin','tenant_admin','tenant_user'];

const TENANTS = {
  T1:{name:'Northwind Bank',      code:'NWB', plan:'Enterprise', seats:250, used:0,
      region:'United Kingdom', created:'2025-01-06', active:true,
      settings:{currency:'GBP', fyStart:'04-01', amberSlip:7, redSlip:30, amberRisk:12, redRisk:20,
                onTrack:80, watch:65, concern:50, period:'monthly',
                approveBoard:1000, approvePortfolio:250}},
  T2:{name:'Kestrel Insurance',   code:'KES', plan:'Growth', seats:60, used:0,
      region:'Ireland', created:'2026-02-17', active:true,
      settings:{currency:'EUR', fyStart:'01-01', amberSlip:10, redSlip:45, amberRisk:12, redRisk:20,
                onTrack:75, watch:60, concern:45, period:'monthly',
                approveBoard:400, approvePortfolio:100}},
  T3:{name:'Halden Utilities',    code:'HAL', plan:'Growth', seats:40, used:0,
      region:'Norway', created:'2026-05-04', active:false,
      settings:{currency:'NOK', fyStart:'01-01', amberSlip:7, redSlip:30, amberRisk:12, redRisk:20,
                onTrack:80, watch:65, concern:50, period:'quarterly',
                approveBoard:300, approvePortfolio:75}},
};

const USERS = {
  u1: {name:'Ines Duarte',     email:'ines.duarte@meridian.example',   role:'super_admin',  tenant:null, person:null, active:true, mfa:true,  last:'2026-07-25'},
  u2: {name:'Callum Reid',     email:'callum.reid@meridian.example',   role:'system_admin', tenant:null, person:null, active:true, mfa:true,  last:'2026-07-24'},
  u3: {name:'Sofia Marchetti', email:'sofia.marchetti@meridian.example',role:'system_admin',tenant:null, person:null, active:false,mfa:true,  last:'2026-04-02'},
  u4: {name:'Amara Osei',      email:'amara.osei@example.com',         role:'tenant_admin', tenant:'T1', person:'p1', active:true, mfa:true,  last:'2026-07-25'},
  u5: {name:'Tomas Weber',     email:'tomas.weber@example.com',        role:'tenant_admin', tenant:'T1', person:'p2', active:true, mfa:false, last:'2026-07-23'},
  u6: {name:'Joel Lindqvist',  email:'joel.lindqvist@example.com',     role:'tenant_user',  tenant:'T1', person:'p4', active:true, mfa:true,  last:'2026-07-25'},
  u7: {name:'Maya Srinivasan', email:'maya.srinivasan@example.com',    role:'tenant_user',  tenant:'T1', person:'p5', active:true, mfa:true,  last:'2026-07-25'},
  u8: {name:'Elena Kowalski',  email:'elena.kowalski@example.com',     role:'tenant_user',  tenant:'T1', person:'p7', active:true, mfa:false, last:'2026-07-22'},
  u9: {name:'Nadia Farouk',    email:'nadia.farouk@example.com',       role:'tenant_user',  tenant:'T1', person:'p9', active:true, mfa:true,  last:'2026-07-24'},
  u10:{name:'Rob Hendry',      email:'rob.hendry@example.com',         role:'tenant_user',  tenant:'T1', person:'p8', active:true, mfa:true,  last:'2026-07-21'},
  u11:{name:'Daniel Boateng',  email:'daniel.boateng@example.com',     role:'tenant_user',  tenant:'T1', person:'p6', active:true, mfa:false, last:'2026-07-20'},
  u12:{name:'Sam Okonjo',      email:'sam.okonjo@example.com',         role:'tenant_user',  tenant:'T1', person:'p10',active:false,mfa:false, last:'2026-06-11'},
  u13:{name:'Orla Byrne',      email:'orla.byrne@kestrel.example',     role:'tenant_admin', tenant:'T2', person:'k1', active:true, mfa:true,  last:'2026-07-25'},
  u14:{name:'Fionn Walsh',     email:'fionn.walsh@kestrel.example',    role:'tenant_user',  tenant:'T2', person:'k2', active:true, mfa:true,  last:'2026-07-24'},
  u15:{name:'Ingrid Solberg',  email:'ingrid.solberg@halden.example',  role:'tenant_admin', tenant:'T3', person:'h1', active:true, mfa:false, last:'2026-06-28'},
};

/* Personal preferences live on the account, not on the person record. */
const PREFS = {
  landing:'dash', density:'comfortable', dateStyle:'short',
  notifyGate:true, notifyOverdue:true, notifyDigest:'weekly', notifyMention:true,
};

let SESSION = {user:'u1', impersonating:null, tenantOverride:'T1'};

const currentUser  = () => USERS[SESSION.impersonating || SESSION.user] || USERS.u1;
const realUser     = () => USERS[SESSION.user] || USERS.u1;
const actingRole   = () => (typeof TROUBLESHOOT !== 'undefined' && TROUBLESHOOT
  && USERS[SESSION.user] && USERS[SESSION.user].role === 'super_admin') ? 'tenant_admin' : currentUser().role;
const isPlatform   = () => ROLES[actingRole()].scope === 'platform';
const activeTenant = () => (typeof TROUBLESHOOT !== 'undefined' && TROUBLESHOOT) ? TROUBLESHOOT.tenant
  : isPlatform() ? (SESSION.tenantOverride || 'T1') : currentUser().tenant;
const can          = cap => ROLES[actingRole()].caps.indexOf(cap) >= 0;
const outranks     = (a, b) => ROLES[a].rank < ROLES[b].rank;

/* A tenant user edits only where they are named on the record. */
function canEdit(id){
  if(typeof TROUBLESHOOT !== 'undefined' && TROUBLESHOOT && TROUBLESHOOT.readOnly) return false;
  if(can('record.edit') && actingRole() !== 'tenant_user') return true;
  if(!can('record.view')) return false;
  const me = currentUser().person;
  if(!me || !N[id]) return false;
  if(N[id].lead === me) return true;
  return (N[id].team || []).some(t => t.p === me);
}

/* ---- audit -------------------------------------------------------------- */
let AUDIT = [];
function logAudit(action, detail){
  AUDIT.unshift({at:TODAY, who:realUser().name, as:SESSION.impersonating ? currentUser().name : null,
                 role:actingRole(), tenant:activeTenant(), action, detail});
  return AUDIT[0];
}
function seedAudit(){
  AUDIT = [
    {at:'2026-07-24', who:'Callum Reid', as:null, role:'system_admin', tenant:'T2',
     action:'Tenant suspended then restored', detail:'Kestrel Insurance — payment method updated'},
    {at:'2026-07-22', who:'Ines Duarte', as:'Orla Byrne', role:'super_admin', tenant:'T2',
     action:'Impersonation started', detail:'Support ticket KES-1184, ended after 14 minutes'},
    {at:'2026-07-20', who:'Amara Osei', as:null, role:'tenant_admin', tenant:'T1',
     action:'Role changed', detail:'Sam Okonjo deactivated on leaving'},
    {at:'2026-07-18', who:'Ines Duarte', as:null, role:'super_admin', tenant:'T3',
     action:'Tenant created', detail:'Halden Utilities on the Growth plan, 40 seats'},
    {at:'2026-07-15', who:'Amara Osei', as:null, role:'tenant_admin', tenant:'T1',
     action:'Scoring thresholds changed', detail:'Amber slippage 5 days to 7 days'},
  ];
}

/* ---- tenant-scoped accessors -------------------------------------------- */
const pick = (obj, t) => {
  const out = {};
  Object.keys(obj).forEach(k => { if((obj[k].tenant || 'T1') === t) out[k] = obj[k]; });
  return out;
};
const tN          = () => pick(N, activeTenant());
const tORG        = () => pick(ORG, activeTenant());
const tPEOPLE     = () => pick(PEOPLE, activeTenant());
const tPORTFOLIOS = () => pick(PORTFOLIOS, activeTenant());
const inTenant    = id => (N[id] ? (N[id].tenant || 'T1') : PORTFOLIOS[id] ? (PORTFOLIOS[id].tenant || 'T1') : null) === activeTenant();

function tenantStats(t){
  const nodes = Object.values(N).filter(x => (x.tenant || 'T1') === t);
  const users = Object.values(USERS).filter(u => u.tenant === t);
  return {
    nodes: nodes.length,
    delivery: nodes.filter(x => isDelivery(x.type)).length,
    portfolios: Object.values(PORTFOLIOS).filter(p => (p.tenant || 'T1') === t).length,
    users: users.length,
    activeUsers: users.filter(u => u.active).length,
    budget: nodes.reduce((s, x) => s + (x.budget || 0), 0),
  };
}

function validateUser(d, existingId){
  const p = [];
  if(!(d.name || '').trim()) p.push('name|Enter a name.');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email || '')) p.push('email|Enter a valid email.');
  else if(Object.keys(USERS).some(k => k !== existingId && USERS[k].email.toLowerCase() === d.email.toLowerCase()))
    p.push('email|That email already has an account.');
  if(!ROLES[d.role]) p.push('role|Choose a role.');
  else {
    if(ROLES[d.role].scope === 'tenant' && !d.tenant) p.push('tenant|A tenant role needs a tenant.');
    if(ROLES[d.role].scope === 'platform' && d.tenant) p.push('tenant|A platform role is not tied to a tenant.');
    if(!outranks(actingRole(), d.role) && actingRole() !== d.role)
      p.push('role|You cannot grant a role above your own.');
    if(d.role === 'super_admin' && actingRole() !== 'super_admin')
      p.push('role|Only a super admin can create another super admin.');
  }
  return p;
}
function createUser(d){
  let n = 1; while(USERS['u' + n]) n++;
  const id = 'u' + n;
  USERS[id] = {name:d.name.trim(), email:d.email, role:d.role, tenant:d.tenant || null,
               person:d.person || null, active:true, mfa:false, last:'never'};
  logAudit('User invited', d.name + ' as ' + ROLES[d.role].label + (d.tenant ? ' in ' + TENANTS[d.tenant].name : ''));
  return id;
}
function setUserRole(uid, role){
  const before = USERS[uid].role;
  USERS[uid].role = role;
  if(ROLES[role].scope === 'platform') USERS[uid].tenant = null;
  logAudit('Role changed', USERS[uid].name + ': ' + ROLES[before].label + ' to ' + ROLES[role].label);
}
function setUserActive(uid, on){
  USERS[uid].active = on;
  logAudit(on ? 'User reactivated' : 'User deactivated', USERS[uid].name);
}

function validateTenant(d){
  const p = [];
  if(!(d.name || '').trim()) p.push('name|Name the tenant.');
  else if(Object.values(TENANTS).some(t => t.name.toLowerCase() === d.name.trim().toLowerCase()))
    p.push('name|A tenant with that name already exists.');
  if(!/^[A-Z]{3}$/.test(d.code || '')) p.push('code|Code must be three capitals.');
  else if(Object.values(TENANTS).some(t => t.code === d.code)) p.push('code|That code is taken.');
  if(!(+d.seats > 0)) p.push('seats|How many seats?');
  if(!d.region) p.push('region|Which region hosts the data?');
  return p;
}
function createTenant(d){
  let n = 1; while(TENANTS['T' + n]) n++;
  const id = 'T' + n;
  TENANTS[id] = {name:d.name.trim(), code:d.code, plan:d.plan || 'Growth', seats:+d.seats, used:0,
                 region:d.region, created:TODAY, active:true,
                 settings:{currency:d.currency || 'GBP', fyStart:'04-01', amberSlip:7, redSlip:30,
                           amberRisk:12, redRisk:20, onTrack:80, watch:65, concern:50, period:'monthly'}};
  logAudit('Tenant created', d.name + ' on the ' + (d.plan || 'Growth') + ' plan, ' + d.seats + ' seats');
  return id;
}
function setTenantActive(t, on){
  TENANTS[t].active = on;
  logAudit(on ? 'Tenant restored' : 'Tenant suspended', TENANTS[t].name);
}
function startImpersonation(uid){
  SESSION.impersonating = uid;
  logAudit('Impersonation started', 'Acting as ' + USERS[uid].name);
}
function stopImpersonation(){
  const who = currentUser().name;
  SESSION.impersonating = null;
  logAudit('Impersonation ended', 'Stopped acting as ' + who);
}

/* =============================================================================
   Approvals.

   Six things get approved: a record moving past proposed, a stage gate, a
   change request, a budget envelope, a budget line, and a portfolio plan.
   Who may approve is not a single role — it depends on what is being asked
   and how big it is. A £40k change and a £900k change are not the same
   decision, and the system should not pretend they are.

   Two rules hold everywhere:
     - the level required is derived from the request, never chosen by the
       person raising it, and
     - nobody approves their own request. Separation of duties is the whole
       point of an approval, and a tool that lets you tick your own box has
       simply added a delay.
   ============================================================================= */

const APPROVAL_LEVEL = {
  lead:      {rank:1, label:'Delivery lead',     note:'The person named as lead on the record'},
  portfolio: {rank:2, label:'Portfolio owner',   note:'Whoever owns the portfolio the record sits in'},
  board:     {rank:3, label:'Investment board',  note:'A tenant administrator, acting for the board'},
};

const APPROVAL_TYPE = {
  record:    {label:'Record approval',  note:'Moving a record past proposed into approved'},
  gate:      {label:'Stage gate',       note:'Recording the outcome of a gate'},
  change:    {label:'Change request',   note:'A change to scope, schedule or cost'},
  budget:    {label:'Budget envelope',  note:'Setting or moving a top-down envelope'},
  budgetline:{label:'Budget line',      note:'A forecast or actual entered against a period'},
  plan:      {label:'Portfolio plan',   note:'The annual plan for a whole portfolio'},
  access:    {label:'Access request',   note:'Someone outside the function asking to read a record'},
};

/* The level is derived from the request. Thresholds are tenant settings so a
   smaller tenant is not forced into the same governance as a large one. */
function requiredLevel(type, ref, amount, days){
  const t = TENANTS[activeTenant()] || TENANTS.T1;
  const big = (t.settings.approveBoard || 1000);      // £k
  const mid = (t.settings.approvePortfolio || 250);   // £k
  const e = N[ref];
  if(type === 'access') return 'portfolio';
  if(type === 'plan') return 'board';
  if(type === 'budget') return (+amount || 0) >= big ? 'board' : 'portfolio';
  if(type === 'budgetline') return (+amount || 0) >= mid ? 'portfolio' : 'lead';
  if(type === 'change'){
    if((+amount || 0) >= mid || (+days || 0) > 60) return 'board';
    if((+amount || 0) > 0 || (+days || 0) > 7) return 'portfolio';
    return 'lead';
  }
  if(type === 'gate') return e && e.type === 'program' ? 'board' : 'portfolio';
  if(type === 'record'){
    if(!e) return 'board';
    if(e.type === 'goal' || e.type === 'strategy' || e.type === 'sub_strategy') return 'board';
    if(e.type === 'program') return 'board';
    return (plannedTotal(ref) >= mid) ? 'board' : 'portfolio';
  }
  return 'portfolio';
}

/* Which portfolio a record answers to, for the portfolio-owner level */
function owningPortfolio(ref){
  const e = N[ref];
  if(!e) return PORTFOLIOS[ref] ? ref : null;
  if(e.owner) return portfolioOf(e.owner);
  const a = ancestors(ref).map(x => N[x]).reverse().find(x => x.owner);
  return a ? portfolioOf(a.owner) : null;
}

function canApproveAt(level, ref){
  const u = currentUser();
  if(!can('record.view')) return false;
  if(troubleshoot() && troubleshoot().readOnly) return false;
  const rank = APPROVAL_LEVEL[level].rank;
  if(actingRole() === 'tenant_admin' || actingRole() === 'super_admin') return true;
  if(rank >= APPROVAL_LEVEL.board.rank) return false;
  if(rank === APPROVAL_LEVEL.portfolio.rank){
    const pf = owningPortfolio(ref);
    return !!(pf && PORTFOLIOS[pf] && PORTFOLIOS[pf].owner === u.person);
  }
  return !!(N[ref] && N[ref].lead === u.person);
}

let APPROVALS = [];

function approvalsFor(ref){ return APPROVALS.filter(a => a.ref === ref || a.node === ref); }
const pendingApprovals = () => APPROVALS.filter(a => a.state === 'pending' && a.tenant === activeTenant());
function myApprovals(){
  return pendingApprovals().filter(a => canApproveAt(a.level, a.node) && a.raisedBy !== currentUser().person);
}
const blockedByOwnRequest = a => a.raisedBy === currentUser().person;

function validateApproval(d){
  const p = [];
  if(!APPROVAL_TYPE[d.type]) p.push('type|Choose what is being approved.');
  if(!d.node || !scopeExists(d.node)) p.push('node|Choose the record.');
  if(!(d.title || '').trim()) p.push('title|Say in one line what is being asked for.');
  if(d.type === 'budget' || d.type === 'budgetline' || d.type === 'change'){
    if(d.amount === '' || d.amount == null || isNaN(+d.amount)) p.push('amount|Enter the amount.');
    else if(+d.amount < 0) p.push('amount|Amounts cannot be negative.');
  }
  return p;
}

function createApproval(d){
  const level = requiredLevel(d.type, d.node, d.amount, d.days);
  const a = {id:'AP-' + String(APPROVALS.length + 1).padStart(3, '0'),
             type:d.type, node:d.node, ref:d.ref || d.node, tenant:activeTenant(),
             title:d.title.trim(), amount:d.amount === '' || d.amount == null ? null : +d.amount,
             days:+d.days || 0, level, state:'pending',
             raisedBy:currentUser().person || null, raisedByName:currentUser().name,
             raisedAt:TODAY, decidedBy:null, decidedAt:null, note:d.note || '', outcome:''};
  APPROVALS.push(a);
  logAudit('Approval requested', APPROVAL_TYPE[d.type].label + ' on ' + scopeName(d.node)
    + ' — needs ' + APPROVAL_LEVEL[level].label.toLowerCase());
  return a.id;
}

function decideApproval(id, state, note){
  const a = APPROVALS.find(x => x.id === id);
  if(!a) return {ok:false, why:'No such request.'};
  if(a.state !== 'pending') return {ok:false, why:'That request has already been decided.'};
  if(blockedByOwnRequest(a)) return {ok:false, why:'You raised this. Somebody else has to decide it.'};
  if(!canApproveAt(a.level, a.node))
    return {ok:false, why:'This needs ' + APPROVAL_LEVEL[a.level].label.toLowerCase() + ' approval.'};
  a.state = state;
  a.decidedBy = currentUser().name;
  a.decidedAt = TODAY;
  a.outcome = note || '';
  applyApproval(a);
  logAudit('Approval ' + state, a.title + ' on ' + scopeName(a.node));
  return {ok:true, approval:a};
}

/* An approval that changes nothing is theatre, so approving actually moves
   the thing it was approving. */
function applyApproval(a){
  if(a.state !== 'approved') return;
  if(a.type === 'access'){ grantFromApproval(a); return; }
  if(a.type === 'record' && N[a.node]) N[a.node].lifecycle = 'approved';
  if(a.type === 'gate'){
    const g = GATES.find(x => x.id === a.ref);
    if(g && g.state === 'planned'){ g.state = 'passed'; g.actual = TODAY;
      g.outcome = a.outcome || 'Approved to proceed.'; }
  }
  if(a.type === 'change'){
    const c = CHANGES.find(x => x.id === a.ref);
    if(c) c.state = 'approved';
  }
  if(a.type === 'budget' && N[a.node] && a.amount != null){
    N[a.node].budget = a.amount;
    N[a.node].budgetMode = 'topdown';
  }
}

function seedApprovals(){
  APPROVALS = [];
  const mk = (type, node, ref, title, amount, days, raiser, state, decided) => {
    const level = requiredLevel(type, node, amount, days);
    APPROVALS.push({id:'AP-' + String(APPROVALS.length + 1).padStart(3, '0'),
      type, node, ref:ref || node, tenant:'T1', title, amount:amount == null ? null : amount,
      days:days || 0, level, state, raisedBy:raiser, raisedByName:(PEOPLE[raiser] || {}).name || '',
      raisedAt:'2026-07-14', decidedBy:decided || null, decidedAt:decided ? '2026-07-18' : null,
      note:'', outcome:decided ? 'Approved at the July board.' : ''});
  };
  mk('change','PJ-KYC','C-072','Add a second identity supplier to scope', 340, 0, 'p9', 'pending');
  mk('change','PG-ORIG','C-077','Extend legacy stack vendor support by nine months', 890, 0, 'p1', 'pending');
  mk('budget','S1', null, 'Raise the origination envelope to £10.4m', 10400, 0, 'p1', 'pending');
  mk('gate','PJ-DEC','PJ-DEC-G3','Build complete gate for the decisioning engine', null, 0, 'p7', 'pending');
  mk('record','PE-DAI', null, 'Approve three contract data engineers from September', 422, 0, 'p7', 'pending');
  mk('budgetline','PJ-LIN', null, 'Additional £180k forecast for tier two lineage', 180, 0, 'p7', 'pending');
  mk('change','PJ-TRAIN','C-075','Reduce cohort size and add a second cohort', 0, 30, 'p8', 'approved', 'Priya Raman');
  mk('gate','PJ-SANC','PJ-SANC-G4','Go live gate for sanctions screening', null, 0, 'p9', 'approved', 'Tomas Weber');
  mk('record','LI-OBS', null, 'Approve the lineage tooling renewal', 74, 0, 'p7', 'approved', 'Amara Osei');
  APPROVALS.push({id:'AP-010', type:'change', node:'PJ-ONB', ref:'C-078',
    title:'Align component set with the design system', tenant:'T1', amount:75, days:0,
    level:requiredLevel('change','PJ-ONB',75,0), state:'rejected', raisedBy:'p10', raisedByName:'Sam Okonjo',
    raisedAt:'2026-03-28', decidedBy:'Maya Srinivasan', decidedAt:'2026-04-02', note:'',
    outcome:'Absorbed into the fortnightly design review instead. No separate change needed.'});
}

/* =============================================================================
   Troubleshoot access.

   Impersonation is a blunt instrument: it makes you somebody else with no
   record of why. Troubleshooting is the narrow version — a super admin takes
   tenant administrator rights inside one tenant, for a stated reason, for a
   fixed number of minutes, read-only unless they say otherwise. It is the
   thing you actually want when a customer raises a ticket.
   ============================================================================= */

let TROUBLESHOOT = null;

const troubleshoot = () => TROUBLESHOOT;
function validateTroubleshoot(d){
  const p = [];
  if(!d.tenant || !TENANTS[d.tenant]) p.push('tenant|Choose the tenant.');
  if((d.reason || '').trim().length < 10)
    p.push('reason|Give a reason. A ticket number on its own is not a reason.');
  if(!(+d.minutes > 0)) p.push('minutes|How long do you need?');
  return p;
}
function startTroubleshoot(d){
  TROUBLESHOOT = {tenant:d.tenant, reason:d.reason.trim(), minutes:+d.minutes,
                  readOnly:d.readOnly !== false, startedBy:realUser().name, startedAt:TODAY,
                  expires:'in ' + d.minutes + ' minutes'};
  SESSION.tenantOverride = d.tenant;
  logAudit('Troubleshoot session started',
    TENANTS[d.tenant].name + ' · ' + (TROUBLESHOOT.readOnly ? 'read only' : 'read and write')
    + ' · ' + d.minutes + ' minutes · ' + TROUBLESHOOT.reason);
  return TROUBLESHOOT;
}
function endTroubleshoot(){
  if(!TROUBLESHOOT) return;
  logAudit('Troubleshoot session ended', TENANTS[TROUBLESHOOT.tenant].name);
  TROUBLESHOOT = null;
}
/* while troubleshooting, a super admin acts with tenant admin rights only */
function effectiveRole(){
  if(TROUBLESHOOT && SESSION.user && USERS[SESSION.user].role === 'super_admin') return 'tenant_admin';
  return currentUser().role;
}
const readOnlyNow = () => !!(TROUBLESHOOT && TROUBLESHOOT.readOnly);

/* =============================================================================
   Bulk actions
   ============================================================================= */
const BULK = {
  submit:  {label:'Submit for approval', cap:'record.edit',
            note:'Raises a record approval for each. The level is worked out per record.'},
  health:  {label:'Set reported health', cap:'record.edit', note:'Overwrites the health each owner reported.'},
  owner:   {label:'Change owning unit',  cap:'record.edit', note:'Moves them between portfolios. Budget follows.'},
  state:   {label:'Set lifecycle state', cap:'record.edit', note:'Past proposed the charter checks apply.'},
  approve: {label:'Approve',             cap:'record.edit', note:'Only requests you are allowed to decide.'},
};

function bulkApply(action, ids, value){
  const done = [], skipped = [];
  ids.forEach(id => {
    if(readOnlyNow()){ skipped.push([id, 'read-only session']); return; }
    if(!canEdit(id)){ skipped.push([id, 'you cannot edit it']); return; }
    if(action === 'health'){ N[id].reported = value; done.push(id); }
    else if(action === 'owner'){
      if(!isDelivery(N[id].type)){ skipped.push([id, 'only delivery records have an owner']); return; }
      N[id].owner = value; done.push(id);
    }
    else if(action === 'state'){ N[id].lifecycle = value; done.push(id); }
    else if(action === 'submit'){
      if(approvalsFor(id).some(a => a.state === 'pending' && a.type === 'record')){
        skipped.push([id, 'already awaiting a decision']); return; }
      createApproval({type:'record', node:id, title:'Approve ' + N[id].name,
                      amount:plannedTotal(id), days:0});
      done.push(id);
    }
  });
  if(done.length) logAudit('Bulk ' + BULK[action].label.toLowerCase(), done.length + ' records');
  return {done, skipped};
}

/* =============================================================================
   Company registration and business functions.

   A tenant registers its company, then creates business functions with an
   owner, and only then creates goals — because a goal with nobody accountable
   for it is a wish. The function is the top of the tree the tenant actually
   recognises: everything beneath a goal inherits its function, and the
   function's portfolio is the same set seen from the delivery side.
   ============================================================================= */

const INDUSTRIES = ['Banking','Insurance','Utilities','Healthcare','Retail','Manufacturing',
                    'Public sector','Telecommunications','Transport','Other'];
const ORG_SIZES = ['Under 250','250 to 1,000','1,000 to 5,000','5,000 to 20,000','Over 20,000'];

function companyOf(t){ return (TENANTS[t] || {}).company || null; }
function companyComplete(t){
  const c = companyOf(t);
  return !!(c && c.legalName && c.registrationNo && c.industry && c.size && c.address && c.contact);
}
function validateCompany(d){
  const p = [];
  if(!(d.legalName || '').trim()) p.push('legalName|Enter the registered company name.');
  if(!(d.registrationNo || '').trim()) p.push('registrationNo|Enter the company registration number.');
  if(!d.industry) p.push('industry|Choose an industry.');
  if(!d.size) p.push('size|Choose an organisation size.');
  if(!(d.address || '').trim()) p.push('address|Enter a registered address.');
  if(!d.contact) p.push('contact|Name a primary contact.');
  if(d.website && !/^https?:\/\/.+\..+/.test(d.website)) p.push('website|A website needs to start with http:// or https://');
  return p;
}
function saveCompany(t, d){
  TENANTS[t].company = Object.assign({}, TENANTS[t].company || {}, d);
  logAudit('Company details saved', TENANTS[t].name);
  return TENANTS[t].company;
}

/* ---- business functions -------------------------------------------------- */
const businessFunctions = t => Object.entries(ORG)
  .filter(([, v]) => (v.tenant || 'T1') === (t || activeTenant()))
  .map(([k, v]) => Object.assign({id:k}, v));

function validateFunction(d, existingId){
  const p = [];
  if(!(d.name || '').trim()) p.push('name|Name the function.');
  else if(Object.entries(ORG).some(([k, v]) => k !== existingId
    && (v.tenant || 'T1') === activeTenant()
    && v.name.toLowerCase() === d.name.trim().toLowerCase()))
    p.push('name|A function with that name already exists in this tenant.');
  if(!d.code || !/^OU-[A-Z0-9]{2,8}$/.test(d.code)) p.push('code|Code must look like OU-XXX.');
  else if(ORG[d.code] && d.code !== existingId) p.push('code|That code is already in use.');
  if(!d.head) p.push('head|Every function needs an owner. Without one its goals have nobody behind them.');
  if(!d.kind) p.push('kind|Is this a department, a capability function, or a business area?');
  if((d.purpose || '').trim().length < 15)
    p.push('purpose|Say in a sentence what this function is for. It appears on every goal beneath it.');
  return p;
}
function createFunction(d){
  ORG[d.code] = {name:d.name.trim(), kind:d.kind, head:d.head, purpose:d.purpose.trim(),
                 costCentre:d.costCentre || '', tenant:activeTenant(), active:true};
  if(d.withPortfolio !== false){
    const pid = 'PF-' + d.code.slice(3);
    PORTFOLIOS[pid] = {org:d.code, name:d.name.trim(), owner:d.head, tenant:activeTenant()};
  }
  logAudit('Business function created', d.name + ' owned by ' + (PEOPLE[d.head] || {}).name);
  return d.code;
}
const goalsOfFunction = fn => Object.values(N)
  .filter(x => x.type === 'goal' && (x.tenant || 'T1') === activeTenant() && x.owner === fn);
/* A business function's view of the estate is two things at once: the work it
   owns, wherever that sits, and everything under the goals it is accountable
   for. Matching on the owner alone would drop every strategy, because a
   strategy inherits its function rather than carrying one. */
function matchesFunction(id, fn){
  const e = N[id];
  if(!e) return false;
  if(e.owner === fn) return true;
  return functionOf(id) === fn;
}

/* The function the signed-in user belongs to, if any. Platform accounts have
   no person record and therefore no function. */
function myFunction(){
  const u = currentUser();
  if(!u || !u.person) return null;
  const p = PEOPLE[u.person];
  if(!p || !p.org) return null;
  return (ORG[p.org] && (ORG[p.org].tenant || 'T1') === activeTenant()) ? p.org : null;
}

const functionOf = id => {
  const e = N[id];
  if(!e) return null;
  if(e.type === 'goal') return e.owner || null;
  const g = ancestors(id).map(a => N[a]).find(a => a.type === 'goal');
  return g ? g.owner || null : (e.owner || null);
};

/* ---- onboarding ---------------------------------------------------------- */
function setupSteps(t){
  t = t || activeTenant();
  const fns = businessFunctions(t);
  const ppl = Object.values(PEOPLE).filter(p => (p.tenant || 'T1') === t);
  const goals = Object.values(N).filter(x => x.type === 'goal' && (x.tenant || 'T1') === t);
  const init = Object.values(N).filter(x => isDelivery(x.type) && (x.tenant || 'T1') === t);
  return [
    {k:'company',  label:'Register the company',   done:companyComplete(t),
     note:'Legal name, registration number and a primary contact.', go:'settings'},
    {k:'people',   label:'Add people',             done:ppl.length > 0, count:ppl.length,
     note:'You need at least one person before a function can have an owner.', go:'ref'},
    {k:'functions',label:'Create business functions', done:fns.length > 0 && fns.every(f => f.head), count:fns.length,
     note:'Each one needs an owner. Goals are created underneath them.', go:'functions'},
    {k:'goals',    label:'Set the first goal',     done:goals.length > 0, count:goals.length,
     note:'A measurable outcome, owned by one of your functions.', go:'type:goal'},
    {k:'work',     label:'Add the first initiative', done:init.length > 0, count:init.length,
     note:'Work, a licence or people — whatever the goal needs.', go:'type:project'},
  ];
}
const setupProgress = t => {
  const s = setupSteps(t);
  return {done:s.filter(x => x.done).length, total:s.length, steps:s,
          complete:s.every(x => x.done), next:s.find(x => !x.done) || null};
};

/* =============================================================================
   Integrations.

   Optional per tenant. Nothing syncs until a tenant admin turns it on and maps
   the fields, and nothing is written back to a source system unless the
   direction says so. A connector that silently overwrites a finance ledger is
   worse than no connector.
   ============================================================================= */

const INTEGRATIONS = {
  oracle: {label:'Oracle Fusion Financials', domain:'budget', vendor:'Oracle',
    note:'Pulls actuals and commitments from the general ledger against each record\u2019s cost centre.',
    auth:'OAuth 2.0 client credentials', docs:'/erp/fscmRestApi/resources/11.13.18.05',
    fields:[['Cost centre','SEGMENT2','Matched to the owning unit\u2019s cost centre'],
            ['Period','PERIOD_NAME','Mapped to the reporting period'],
            ['Actual','ACCOUNTED_DR - ACCOUNTED_CR','Becomes an actual budget line'],
            ['Commitment','PO_ENCUMBRANCE','Held separately from actuals'],
            ['Currency','CURRENCY_CODE','Converted at the tenant rate']]},
  sap: {label:'SAP S/4HANA', domain:'budget', vendor:'SAP',
    note:'Alternative ledger source. Same shape as Oracle, different field names.',
    auth:'OAuth 2.0', docs:'/sap/opu/odata/sap/API_JOURNALENTRYITEMBASIC_SRV',
    fields:[['Cost centre','CostCenter',''],['Period','FiscalPeriod',''],['Actual','AmountInCompanyCodeCurrency','']]},
  workday: {label:'Workday', domain:'resource', vendor:'Workday',
    note:'Pulls the worker list, their organisation, job profile and cost, so people records stay current.',
    auth:'OAuth 2.0 with a refresh token', docs:'/ccx/api/v1/{tenant}/workers',
    fields:[['Person','workerId','Becomes the person record key'],
            ['Name','legalName.name',''],
            ['Email','primaryWorkEmail','Must be unique across the tenant'],
            ['Organisation','organizations[type=SUPERVISORY]','Matched to a business function'],
            ['Job profile','jobProfile.name','Mapped to a discipline'],
            ['Day rate','compensation.hourly × 8','Used for people initiative costing'],
            ['Availability','scheduledWeeklyHours ÷ 8','Becomes days per week capacity']]},
  successfactors: {label:'SAP SuccessFactors', domain:'resource', vendor:'SAP',
    note:'Alternative worker source.', auth:'OAuth 2.0', docs:'/odata/v2/User',
    fields:[['Person','userId',''],['Name','displayName',''],['Organisation','department','']]},
};

let CONNECTORS = {};

function seedConnectors(){
  CONNECTORS = {
    'T1:oracle': {tenant:'T1', key:'oracle', enabled:true, direction:'in', schedule:'nightly',
      endpoint:'https://fin-prod.northwind.example/fscmRestApi', clientId:'nwb-meridian-fin',
      lastSync:'2026-07-25', lastStatus:'ok', rows:184, mapped:5,
      history:[['2026-07-25','ok','184 lines, 3 unmatched cost centres'],
               ['2026-07-24','ok','179 lines'],
               ['2026-07-23','warn','162 lines, ledger closed mid-run, retried'],
               ['2026-07-22','ok','171 lines']]},
    'T1:workday': {tenant:'T1', key:'workday', enabled:true, direction:'in', schedule:'daily',
      endpoint:'https://wd3-impl.northwind.example/ccx/api/v1', clientId:'nwb-meridian-hcm',
      lastSync:'2026-07-25', lastStatus:'warn', rows:24, mapped:7,
      history:[['2026-07-25','warn','24 workers, 2 without a matching discipline'],
               ['2026-07-24','ok','24 workers'],
               ['2026-07-23','ok','24 workers'],
               ['2026-07-20','fail','authentication refused, refresh token expired']]},
    'T2:oracle': {tenant:'T2', key:'oracle', enabled:false, direction:'in', schedule:'nightly',
      endpoint:'', clientId:'', lastSync:null, lastStatus:null, rows:0, mapped:0, history:[]},
  };
}
const connector = (key, t) => CONNECTORS[(t || activeTenant()) + ':' + key] || null;
const connectorsFor = domain => Object.entries(INTEGRATIONS)
  .filter(([, v]) => !domain || v.domain === domain)
  .map(([k, v]) => ({key:k, def:v, conf:connector(k)}));

function validateConnector(d){
  const p = [];
  if(!d.enabled) return p;                      // switching it off needs nothing
  if(!/^https:\/\/.+\..+/.test(d.endpoint || '')) p.push('endpoint|Enter an https endpoint.');
  if(!(d.clientId || '').trim()) p.push('clientId|Enter the client identifier.');
  if(!d.schedule) p.push('schedule|Choose how often it runs.');
  if(!d.direction) p.push('direction|Choose the direction.');
  if(d.direction !== 'in' && !d.confirmWrite)
    p.push('confirmWrite|Writing back changes the source system. Confirm you mean it.');
  return p;
}
function saveConnector(key, d){
  const id = activeTenant() + ':' + key;
  const prev = CONNECTORS[id] || {history:[]};
  CONNECTORS[id] = Object.assign({}, prev, d, {tenant:activeTenant(), key:key});
  logAudit(d.enabled ? 'Integration enabled' : 'Integration disabled',
    INTEGRATIONS[key].label + ' for ' + TENANTS[activeTenant()].name
    + (d.enabled ? ' — ' + d.direction + ', ' + d.schedule : ''));
  return CONNECTORS[id];
}
/* A run is simulated, and says so. What is real is the shape of the result:
   how many rows came back and how many could not be matched. */
function runConnector(key){
  const c = connector(key);
  if(!c || !c.enabled) return {ok:false, why:'That connector is switched off.'};
  const def = INTEGRATIONS[key];
  let rows = 0, unmatched = 0;
  if(def.domain === 'budget'){
    rows = Object.values(tN()).filter(x => isDelivery(x.type)).length * 3;
    unmatched = Object.values(tN()).filter(x => isDelivery(x.type) && !x.owner).length;
  } else {
    rows = Object.keys(tPEOPLE()).length;
    unmatched = Object.values(tPEOPLE()).filter(p => !DISCIPLINES[p.disc]).length;
  }
  const status = unmatched ? 'warn' : 'ok';
  const detail = rows + (def.domain === 'budget' ? ' lines' : ' workers')
    + (unmatched ? ', ' + unmatched + ' unmatched' : '');
  c.lastSync = TODAY; c.lastStatus = status; c.rows = rows;
  c.history = [[TODAY, status, detail]].concat(c.history || []).slice(0, 8);
  logAudit('Integration run', def.label + ' — ' + detail);
  return {ok:true, rows, unmatched, status, detail, simulated:true};
}
function testConnector(d){
  if(!/^https:\/\/.+\..+/.test(d.endpoint || '')) return {ok:false, why:'That is not an https endpoint.'};
  if(!(d.clientId || '').trim()) return {ok:false, why:'No client identifier.'};
  return {ok:true, why:'Endpoint and credentials look well formed. Nothing was actually called — this build has no network.'};
}

/* =============================================================================
   Authentication.

   There is no server, so this is not real authentication and the code says so
   rather than pretending. What it does model faithfully is the shape: you are
   signed out until you sign in, an account can be locked out, and signing out
   clears the session rather than just hiding the chrome.
   ============================================================================= */

const DEMO_PASSWORD = 'meridian';          // every seeded account, deliberately obvious
let AUTH = {signedIn:false, attempts:{}, lastError:null, remember:false};

function findAccount(email){
  const k = Object.keys(USERS).find(k => USERS[k].email.toLowerCase() === String(email || '').trim().toLowerCase());
  return k ? {id:k, user:USERS[k]} : null;
}
function signIn(email, password){
  const found = findAccount(email);
  const key = String(email || '').trim().toLowerCase();
  const tries = AUTH.attempts[key] || 0;
  if(tries >= 5) return {ok:false, why:'Too many attempts. This account is locked for now.'};
  if(!found || password !== DEMO_PASSWORD){
    AUTH.attempts[key] = tries + 1;
    const left = 5 - AUTH.attempts[key];
    return {ok:false, why:'We do not recognise that email and password together.'
      + (left <= 2 && left > 0 ? ' ' + left + ' attempt' + (left === 1 ? '' : 's') + ' left.' : '')};
  }
  if(!found.user.active) return {ok:false, why:'That account has been deactivated. Ask an administrator.'};
  if(found.user.tenant && TENANTS[found.user.tenant] && !TENANTS[found.user.tenant].active)
    return {ok:false, why:'That tenant is suspended. Ask your administrator.'};
  AUTH.attempts[key] = 0;
  AUTH.signedIn = true;
  AUTH.lastError = null;
  SESSION.user = found.id;
  SESSION.impersonating = null;
  SESSION.tenantOverride = found.user.tenant || 'T1';
  found.user.last = TODAY;
  logAudit('Signed in', found.user.name);
  return {ok:true, id:found.id};
}
function signOut(){
  const who = currentUser().name;
  if(typeof TROUBLESHOOT !== 'undefined' && TROUBLESHOOT) endTroubleshoot();
  SESSION.impersonating = null;
  AUTH.signedIn = false;
  logAudit('Signed out', who);
  return who;
}
const isSignedIn = () => AUTH.signedIn;

/* =============================================================================
   Function-scoped access.

   A tenant user works inside the business function they belong to. Everything
   else in the tenant is visible as a line — its name, its function, who owns
   it — but not readable, and they can ask for it.

   Showing that something exists is deliberate. Hiding it entirely produces
   duplicated work and the sense that the tool is keeping secrets; showing the
   line and nothing else tells someone exactly who to ask.
   ============================================================================= */

let GRANTS = [];   // {node, person, by, at}
const hasGrant = (id, person) => GRANTS.some(g => g.node === id && g.person === person);

/** 'full' or 'restricted' */
function accessTo(id){
  if(!N[id] && !PORTFOLIOS[id]) return 'restricted';
  if(actingRole() === 'tenant_admin' || actingRole() === 'super_admin') return 'full';
  if(!can('record.view')) return 'restricted';
  const me = currentUser().person;
  const mine = myFunction();
  if(!mine) return 'full';                       // platform accounts are not function-scoped
  if(PORTFOLIOS[id]) return PORTFOLIOS[id].org === mine ? 'full' : 'restricted';
  if(matchesFunction(id, mine)) return 'full';
  if(me && (N[id].lead === me || (N[id].team || []).some(t => t.p === me))) return 'full';
  if(me && hasGrant(id, me)) return 'full';
  return 'restricted';
}
const canRead = id => accessTo(id) === 'full';

/** Does this record actually touch my function, or is it simply elsewhere?
    Something that shares a goal, or sits either side of a dependency, is the
    case worth surfacing — that is work cutting across the organisation. */
function crossesMyFunction(id){
  const mine = myFunction();
  if(!mine || !N[id]) return false;
  if(matchesFunction(id, mine)) return false;
  const myIds = Object.values(N).filter(x => (x.tenant || 'T1') === activeTenant() && matchesFunction(x.id, mine))
                                .map(x => x.id);
  if(myIds.some(m => ancestors(m).indexOf(id) >= 0 || ancestors(id).indexOf(m) >= 0)) return true;
  if(DEPS.some(d => (d.from === id && myIds.indexOf(d.to) >= 0) || (d.to === id && myIds.indexOf(d.from) >= 0))) return true;
  const host = hostProgramme(id);
  if(host && myIds.indexOf(host) >= 0) return true;
  return false;
}
function crossFunctionWork(){
  return Object.values(N).filter(x => (x.tenant || 'T1') === activeTenant() && crossesMyFunction(x.id));
}
/** counts for a "there is more here" note, without leaking anything */
function outsideMyFunction(){
  const all = Object.values(N).filter(x => (x.tenant || 'T1') === activeTenant());
  return {total:all.length, mine:all.filter(x => canRead(x.id)).length,
          crossing:all.filter(x => crossesMyFunction(x.id)).length};
}

function validateAccessRequest(d){
  const p = [];
  if(!d.node || !N[d.node]) p.push('node|Choose the record.');
  else if(canRead(d.node)) p.push('node|You can already read that one.');
  if((d.reason || '').trim().length < 10)
    p.push('reason|Say why you need it. Whoever owns it has to weigh that up.');
  return p;
}
function requestAccess(d){
  const fn = functionOf(d.node) || (N[d.node] || {}).owner;
  const pf = fn ? portfolioOf(fn) : null;
  const id = createApproval({type:'access', node:d.node, ref:d.node,
    title:'Access to ' + N[d.node].name, amount:null, days:0, note:d.reason.trim()});
  const a = APPROVALS.find(x => x.id === id);
  if(a){ a.reason = d.reason.trim(); a.forPerson = currentUser().person; a.owningFunction = fn; }
  return id;
}
function grantFromApproval(a){
  if(a.type !== 'access' || a.state !== 'approved' || !a.forPerson) return;
  if(!hasGrant(a.node, a.forPerson))
    GRANTS.push({node:a.node, person:a.forPerson, by:a.decidedBy, at:TODAY});
}
const myAccessRequests = () => APPROVALS.filter(a => a.type === 'access'
  && a.forPerson === currentUser().person && a.tenant === activeTenant());
const pendingAccessFor = id => APPROVALS.find(a => a.type === 'access' && a.node === id
  && a.state === 'pending' && a.forPerson === currentUser().person);

/* =============================================================================
   Subscriptions.

   Plans are defined by the super admin. A tenant does not become active by
   clicking a button — an invoice is raised, the money arrives by bank
   transfer, and somebody records that it did. That is slower than a card
   payment and it is what most organisations of this size actually do.
   ============================================================================= */

const BANK = {name:'Desobra Ltd', bank:'Lloyds Bank plc', sortCode:'30-96-26',
              account:'71428390', iban:'GB29 LOYD 3096 2671 4283 90', swift:'LOYDGB21012'};

let PLANS = {
  starter: {name:'Starter', price:450, currency:'GBP', period:'monthly', seats:25, active:true,
    note:'One business function, the full delivery model, no integrations.',
    features:['Up to 25 seats','1 business function','Goals, strategies and initiatives',
              'Stage gates and RAID','Scorecards and reports','Email support']},
  growth:  {name:'Growth', price:1250, currency:'GBP', period:'monthly', seats:100, active:true,
    note:'Several functions, approvals and budgeting. Where most customers start.',
    features:['Up to 100 seats','Unlimited business functions','Everything in Starter',
              'Approvals with role-based levels','Budgeting, top-down and bottom-up',
              'One finance or resource integration','Next business day support']},
  enterprise:{name:'Enterprise', price:3400, currency:'GBP', period:'monthly', seats:500, active:true,
    note:'Everything, with the integrations and the assurance a large organisation asks for.',
    features:['Up to 500 seats','Everything in Growth','All integrations',
              'Single sign-on and SCIM','Audit export','Named customer success contact',
              'Four-hour response']},
};
const PLAN_ORDER = ['starter','growth','enterprise'];
const SUB_STATE = {
  trial:            {label:'Trial',            note:'Evaluating. Full access, ends on the date shown.'},
  awaiting_payment: {label:'Awaiting payment', note:'Invoice raised. Activates when the transfer is recorded.'},
  active:           {label:'Active',           note:'Paid and running.'},
  overdue:          {label:'Overdue',          note:'Past the due date. Access continues for now.'},
  suspended:        {label:'Suspended',        note:'Access withdrawn until payment is received.'},
};

let INVOICES = [];
const nextInvoiceNo = () => 'INV-' + String(1041 + INVOICES.length);

function validatePlan(d, existingKey){
  const p = [];
  if(!(d.name || '').trim()) p.push('name|Name the plan.');
  else if(Object.entries(PLANS).some(([k, v]) => k !== existingKey
    && v.name.toLowerCase() === d.name.trim().toLowerCase())) p.push('name|A plan with that name exists.');
  if(!(+d.price >= 0)) p.push('price|Enter a price. Zero is allowed for an internal plan.');
  if(!(+d.seats > 0)) p.push('seats|How many seats does it include?');
  if(!d.period) p.push('period|Monthly or annual?');
  return p;
}
function savePlan(key, d){
  const k = key || d.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const isNew = !PLANS[k];
  PLANS[k] = {name:d.name.trim(), price:+d.price, currency:d.currency || 'GBP',
              period:d.period, seats:+d.seats, active:d.active !== false,
              note:d.note || '', features:(d.features || '').split('\n').map(x => x.trim()).filter(Boolean)};
  if(isNew && PLAN_ORDER.indexOf(k) < 0) PLAN_ORDER.push(k);
  logAudit(isNew ? 'Plan created' : 'Plan changed', PLANS[k].name + ' at ' + money(PLANS[k].price / 1000)
    .replace('£0.5m', '') + ' ' + PLANS[k].currency + ' ' + PLANS[k].period);
  return k;
}

function raiseInvoice(tenantKey, planKey){
  const t = TENANTS[tenantKey], plan = PLANS[planKey];
  if(!t || !plan) return null;
  const inv = {no:nextInvoiceNo(), tenant:tenantKey, plan:planKey, amount:plan.price,
               currency:plan.currency, period:plan.period, issued:TODAY,
               due:new Date(new Date(TODAY).getTime() + 30 * 86400000).toISOString().slice(0, 10),
               reference:t.code + '-' + nextInvoiceNo().slice(4), state:'awaiting', paid:null, paidBy:null};
  INVOICES.push(inv);
  t.planKey = planKey;
  t.plan = plan.name;
  t.seats = plan.seats;
  t.subscription = 'awaiting_payment';
  logAudit('Invoice raised', inv.no + ' to ' + t.name + ' for ' + plan.name
    + ', ' + plan.currency + ' ' + plan.price.toLocaleString('en-GB'));
  return inv;
}
function recordPayment(invoiceNo, note){
  const inv = INVOICES.find(i => i.no === invoiceNo);
  if(!inv) return {ok:false, why:'No such invoice.'};
  if(inv.state === 'paid') return {ok:false, why:'That invoice is already settled.'};
  inv.state = 'paid';
  inv.paid = TODAY;
  inv.paidBy = currentUser().name;
  inv.note = note || '';
  const t = TENANTS[inv.tenant];
  t.subscription = 'active';
  t.active = true;
  t.paidUntil = new Date(new Date(TODAY).getTime()
    + (inv.period === 'annual' ? 365 : 30) * 86400000).toISOString().slice(0, 10);
  logAudit('Payment recorded', inv.no + ' from ' + t.name + ' — tenant activated');
  return {ok:true, invoice:inv};
}
const invoicesFor = t => INVOICES.filter(i => i.tenant === t);
const awaitingPayment = () => INVOICES.filter(i => i.state === 'awaiting');
const subscriptionOf = t => (TENANTS[t] || {}).subscription || 'trial';

function seedBilling(){
  INVOICES = [];
  TENANTS.T1.planKey = 'enterprise'; TENANTS.T1.subscription = 'active'; TENANTS.T1.paidUntil = '2027-01-06';
  INVOICES.push({no:'INV-1041', tenant:'T1', plan:'enterprise', amount:3400, currency:'GBP', period:'monthly',
    issued:'2026-01-06', due:'2026-02-05', reference:'NWB-1041', state:'paid', paid:'2026-01-14',
    paidBy:'Ines Duarte', note:'Annual prepayment, twelve months.'});
  TENANTS.T2.planKey = 'growth'; TENANTS.T2.subscription = 'active'; TENANTS.T2.paidUntil = '2026-08-17';
  INVOICES.push({no:'INV-1042', tenant:'T2', plan:'growth', amount:1250, currency:'GBP', period:'monthly',
    issued:'2026-07-17', due:'2026-08-16', reference:'KES-1042', state:'paid', paid:'2026-07-21',
    paidBy:'Ines Duarte', note:''});
  TENANTS.T3.planKey = 'growth'; TENANTS.T3.subscription = 'awaiting_payment';
  TENANTS.T3.active = false;
  INVOICES.push({no:'INV-1043', tenant:'T3', plan:'growth', amount:1250, currency:'GBP', period:'monthly',
    issued:'2026-07-04', due:'2026-08-03', reference:'HAL-1043', state:'awaiting', paid:null, paidBy:null});
}

/* =============================================================================
   Templates.

   Two kinds:

     delivery  a way of working — the gates it has to pass and the milestones
               it is expected to hit, positioned as a percentage of the
               record's own dates rather than as fixed dates, so the same
               template fits a six month project and a two year programme.

     budget    a spending shape — how the money is expected to phase across
               the life of the thing. A delivery project does not spend evenly;
               it ramps.

   Applying one writes ordinary records. Nothing is locked afterwards: the
   gates, milestones and budget lines a template produces are the same objects
   you would have typed by hand, and are edited the same way.

   Anyone can turn their own record into a template. It arrives as a draft that
   only they can see until a tenant administrator publishes it, because a
   template library that anyone can add to stops being a library.
   ============================================================================= */

const TEMPLATE_KIND = {
  delivery:{label:'Delivery', note:'Gates and milestones, positioned across the record\u2019s own dates'},
  budget:  {label:'Budget',   note:'How spend is expected to phase over the life of the record'},
};
const TEMPLATE_STATE = {
  draft:     {label:'Draft',     note:'Only you can see it. A tenant administrator has to publish it.'},
  published: {label:'Published', note:'In the library for everyone in this tenant.'},
  system:    {label:'Built in',  note:'Supplied with the platform. Copy it to make your own version.'},
};

let TEMPLATES = {};

function seedTemplates(){
  TEMPLATES = {};
  const add = t => { TEMPLATES[t.id] = t; };

  /* ---- delivery ---------------------------------------------------------- */
  add({id:'tpl-waterfall', kind:'delivery', name:'Waterfall', scope:'system', tenant:null, state:'system',
    note:'Sequential, with a decision point at the end of each phase. Suits work where the requirement is known and change is expensive.',
    method:'waterfall', createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    gates:[['W0','Concept approved',0.02],['W1','Requirements signed off',0.18],
           ['W2','Design signed off',0.36],['W3','Build complete',0.62],
           ['W4','Test complete',0.82],['W5','Go live',0.94],['W6','Benefits realised',1.0]],
    milestones:[['Requirements baselined',0.18],['Design baselined',0.36],['Build complete',0.62],
                ['System test complete',0.78],['User acceptance complete',0.88],['In production',0.94]]});

  add({id:'tpl-agile', kind:'delivery', name:'Agile', scope:'system', tenant:null, state:'system',
    note:'Fixed cadence, variable scope. Fewer gates, and they fund the next increment rather than approving a specification.',
    method:'agile', createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    gates:[['A0','Discovery complete',0.12],['A1','Alpha assessment',0.3],
           ['A2','Private beta',0.55],['A3','Public beta',0.78],['A4','Live assessment',0.95]],
    milestones:[['Discovery complete',0.12],['First increment in production',0.3],
                ['Private beta with real users',0.55],['Public beta',0.78],
                ['Live and iterating',0.92],['Retrospective and handover',1.0]],
    cadence:{sprint:14, review:'fortnightly', showcase:'fortnightly'}});

  add({id:'tpl-hybrid', kind:'delivery', name:'Hybrid', scope:'system', tenant:null, state:'system',
    note:'Staged funding around an iterative build. The gates ask whether to keep paying; the increments decide what gets built.',
    method:'hybrid', createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    gates:[['H0','Mandate',0.03],['H1','Business case approved',0.16],
           ['H2','Architecture agreed',0.32],['H3','First increment accepted',0.5],
           ['H4','Scale decision',0.7],['H5','Service transition',0.9],['H6','Benefits review',1.0]],
    milestones:[['Business case approved',0.16],['Architecture agreed',0.32],
                ['Increment one accepted',0.5],['Increment two accepted',0.66],
                ['Scaled to all users',0.82],['Transitioned to run',0.92]],
    cadence:{sprint:14, review:'monthly', showcase:'fortnightly'}});

  /* ---- budget ------------------------------------------------------------ */
  add({id:'tpl-b12-ramp', kind:'budget', name:'12 months, delivery ramp', scope:'system', tenant:null, state:'system',
    note:'Slow start while the team forms, heaviest through build, tapering into transition. The usual shape for delivery work.',
    months:12, createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    profile:[4, 6, 8, 10, 11, 12, 12, 11, 9, 7, 6, 4]});

  add({id:'tpl-b12-even', kind:'budget', name:'12 months, even', scope:'system', tenant:null, state:'system',
    note:'A twelfth a month. Right for a licence or a standing team, wrong for delivery.',
    months:12, createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    profile:[1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]});

  add({id:'tpl-b6', kind:'budget', name:'6 months, delivery ramp', scope:'system', tenant:null, state:'system',
    note:'The same shape compressed. Suits a single increment or a short remediation.',
    months:6, createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    profile:[10, 16, 22, 22, 18, 12]});

  add({id:'tpl-b3-disc', kind:'budget', name:'3 months, discovery', scope:'system', tenant:null, state:'system',
    note:'Front-loaded — a discovery spends most of its money on people in the first weeks.',
    months:3, createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    profile:[40, 35, 25]});

  add({id:'tpl-blicence', kind:'budget', name:'Licence, annual in advance', scope:'system', tenant:null, state:'system',
    note:'The whole term paid at the start. Nothing after month one.',
    months:12, createdBy:'Anthropic', createdAt:'2026-01-06', usedBy:0,
    profile:[100, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]});

  /* one already published by a tenant, so the library is not all built-in */
  add({id:'tpl-nwb-reg', kind:'delivery', name:'Regulatory delivery', scope:'tenant', tenant:'T1', state:'published',
    note:'What Compliance expects on anything with a regulatory deadline: evidence gates before build, not after.',
    method:'waterfall', createdBy:'Daniel Boateng', createdAt:'2026-04-11', usedBy:2,
    gates:[['R0','Obligation confirmed',0.05],['R1','Control design agreed',0.2],
           ['R2','Evidence approach agreed',0.34],['R3','Build complete',0.6],
           ['R4','Independent assurance',0.8],['R5','Regulator submission',0.95]],
    milestones:[['Obligation mapped',0.05],['Controls designed',0.2],['Evidence approach agreed',0.34],
                ['Shadow running',0.62],['Assurance sign-off',0.8],['Submitted',0.95]]});
}

/* what a given person may pick from */
function templatesFor(kind){
  return Object.values(TEMPLATES).filter(t =>
    (!kind || t.kind === kind) &&
    (t.scope === 'system'
      || (t.tenant === activeTenant() && (t.state === 'published' || t.createdBy === currentUser().name))));
}
const templateDrafts = () => Object.values(TEMPLATES)
  .filter(t => t.state === 'draft' && t.tenant === activeTenant());

/* ---- applying ------------------------------------------------------------ */
const atFraction = (e, f) => {
  const start = e.bStart || e.fStart, end = e.bEnd || e.fEnd;
  if(!start || !end) return null;
  const span = days(start, end);
  return new Date(new Date(start).getTime() + span * f * 86400000).toISOString().slice(0, 10);
};

function applyDeliveryTemplate(id, tplId, opts){
  const e = N[id], t = TEMPLATES[tplId];
  if(!e || !t || t.kind !== 'delivery') return {ok:false, why:'No such delivery template.'};
  /* Gates and milestones belong to things that are delivered. A goal is an
     outcome someone is chasing, not a piece of work with a build phase. */
  if(!isDelivery(e.type))
    return {ok:false, why:'A delivery template belongs on a programme, project, licence or people record — not on a ' + LEVEL[e.type].toLowerCase() + '.'};
  if(!e.bStart || !e.bEnd) return {ok:false, why:'Set the baseline dates first — a template positions itself against them.'};
  opts = opts || {};
  const replace = opts.replace !== false;
  let gatesAdded = 0, msAdded = 0, removed = 0;

  if(replace){
    removed = GATES.filter(g => g.node === id).length;
    GATES = GATES.filter(g => g.node !== id);
  }
  (t.gates || []).forEach(([code, name, f], i) => {
    const at = atFraction(e, f);
    GATES.push({id:id + '-' + code, node:id, code, name, seq:i, planned:at, actual:null,
                state:'planned', chair:e.lead || null, outcome:'', conditions:''});
    gatesAdded++;
  });
  if(replace) e.ms = [];
  (t.milestones || []).forEach(([name, f]) => {
    e.ms.push([name, atFraction(e, f), null]);
    msAdded++;
  });
  e.method = t.method || t.name;
  e.templateId = tplId;
  t.usedBy = (t.usedBy || 0) + 1;
  logAudit('Delivery template applied', t.name + ' to ' + e.name
    + ' — ' + gatesAdded + ' gates, ' + msAdded + ' milestones');
  return {ok:true, gates:gatesAdded, milestones:msAdded, removed};
}

function applyBudgetTemplate(id, tplId, opts){
  const e = N[id], t = TEMPLATES[tplId];
  if(!e || !t || t.kind !== 'budget') return {ok:false, why:'No such budget template.'};
  opts = opts || {};
  const total = opts.total != null ? +opts.total : (ownEnvelope(id) + (initiativeCost(id) || 0));
  if(!(total > 0)) return {ok:false, why:'This record has no budget to phase. Enter one first.'};
  const weights = t.profile || [];
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const removed = BUDGET.filter(b => b.node === id && b.kind === 'forecast').length;
  BUDGET = BUDGET.filter(b => !(b.node === id && b.kind === 'forecast'));
  let added = 0, placed = 0;
  weights.forEach((w, i) => {
    if(i >= PERIODS.length) return;
    const amount = Math.round(total * (w / sum));
    if(!amount) return;
    BUDGET.push({node:id, period:PERIODS[i], kind:'forecast', amount});
    added++; placed += amount;
  });
  e.budgetTemplateId = tplId;
  logAudit('Budget template applied', t.name + ' to ' + e.name + ' — ' + money(placed) + ' phased');
  return {ok:true, lines:added, placed, removed,
    truncated:weights.length > PERIODS.length ? weights.length - PERIODS.length : 0};
}

/* ---- making one from a record -------------------------------------------- */
function validateTemplateFrom(d){
  const p = [];
  if(!d.node || !N[d.node]) p.push('node|Choose the record to copy.');
  if(!(d.name || '').trim()) p.push('name|Name the template.');
  else if(Object.values(TEMPLATES).some(t => t.name.toLowerCase() === d.name.trim().toLowerCase()
    && (t.scope === 'system' || t.tenant === activeTenant())))
    p.push('name|A template with that name is already in your library.');
  if((d.note || '').trim().length < 15)
    p.push('note|Say when someone should reach for this one. That is the whole value of a library.');
  if(!TEMPLATE_KIND[d.kind]) p.push('kind|Delivery or budget?');
  if(d.kind === 'delivery'){
    const e = N[d.node] || {};
    if(!ownGates(d.node).length && !(e.ms || []).length)
      p.push('node|That record has no gates and no milestones, so there is nothing to copy.');
  }
  if(d.kind === 'budget'){
    if(!lines(d.node, 'forecast').length) p.push('node|That record has no forecast to copy.');
  }
  return p;
}

function templateFromRecord(d){
  const e = N[d.node];
  const id = 'tpl-' + d.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 32)
    + '-' + Object.keys(TEMPLATES).length;
  const base = {id, kind:d.kind, name:d.name.trim(), note:d.note.trim(),
                scope:'tenant', tenant:activeTenant(), state:'draft',
                createdBy:currentUser().name, createdAt:TODAY, usedBy:0, fromRecord:d.node};
  if(d.kind === 'delivery'){
    const span = days(e.bStart, e.bEnd) || 1;
    const frac = when => when ? Math.max(0, Math.min(1, days(e.bStart, when) / span)) : 0;
    base.method = e.method || 'custom';
    base.gates = ownGates(d.node).map((g, i) => [g.code, g.name, Math.round(frac(g.planned) * 100) / 100]);
    base.milestones = (e.ms || []).filter(m => m[1]).map(m => [m[0], Math.round(frac(m[1]) * 100) / 100]);
  } else {
    const ls = lines(d.node, 'forecast');
    const byPeriod = PERIODS.map(p => ls.filter(x => x.period === p).reduce((a, b) => a + b.amount, 0));
    const last = byPeriod.reduce((acc, v, i) => v > 0 ? i : acc, 0);
    base.months = last + 1;
    base.profile = byPeriod.slice(0, last + 1);
  }
  TEMPLATES[id] = base;
  logAudit('Template drafted', base.name + ' from ' + e.name + ' — awaiting publication');
  return id;
}

function publishTemplate(id){
  const t = TEMPLATES[id];
  if(!t) return {ok:false, why:'No such template.'};
  if(t.state === 'system') return {ok:false, why:'That one is built in.'};
  if(!can('tenant.settings')) return {ok:false, why:'Only a tenant administrator can publish to the library.'};
  t.state = t.state === 'published' ? 'draft' : 'published';
  logAudit(t.state === 'published' ? 'Template published' : 'Template withdrawn',
    t.name + ' — ' + (t.state === 'published' ? 'now visible to everyone in the tenant' : 'back to draft'));
  return {ok:true, state:t.state};
}
function deleteTemplate(id){
  const t = TEMPLATES[id];
  if(!t || t.state === 'system') return false;
  delete TEMPLATES[id];
  logAudit('Template removed', t.name);
  return true;
}

/* ---- import and export --------------------------------------------------- */
function exportTemplate(id){
  const t = TEMPLATES[id];
  if(!t) return null;
  const {usedBy, fromRecord, ...rest} = t;
  return JSON.stringify(Object.assign({}, rest, {exported:TODAY, from:'Meridian'}), null, 2);
}
function importTemplate(text){
  let raw;
  try { raw = JSON.parse(text); }
  catch(e){ return {ok:false, why:'That is not valid JSON.'}; }
  if(!raw || !TEMPLATE_KIND[raw.kind]) return {ok:false, why:'No recognisable template kind in that file.'};
  if(!(raw.name || '').trim()) return {ok:false, why:'The template has no name.'};
  if(raw.kind === 'delivery' && !Array.isArray(raw.gates) && !Array.isArray(raw.milestones))
    return {ok:false, why:'A delivery template needs gates or milestones.'};
  if(raw.kind === 'budget' && !Array.isArray(raw.profile))
    return {ok:false, why:'A budget template needs a profile.'};
  if(raw.kind === 'budget' && raw.profile.some(x => isNaN(+x) || +x < 0))
    return {ok:false, why:'The profile has to be a list of numbers, none negative.'};
  let name = raw.name.trim(), n = 1;
  while(Object.values(TEMPLATES).some(t => t.name.toLowerCase() === name.toLowerCase()))
    name = raw.name.trim() + ' (' + (++n) + ')';
  const id = 'tpl-imported-' + Object.keys(TEMPLATES).length;
  TEMPLATES[id] = Object.assign({}, raw, {id, name, scope:'tenant', tenant:activeTenant(),
    state:'draft', createdBy:currentUser().name, createdAt:TODAY, usedBy:0});
  logAudit('Template imported', name + ' — arrived as a draft');
  return {ok:true, id, name, renamed:name !== raw.name.trim()};
}

/* =============================================================================
   Creation. Everything the UI can add goes through here, so the rules live in
   one place and the same validation runs whatever screen you are on.
   ============================================================================= */

let _seq = 1000;
const PREFIX = {goal:'G', strategy:'S', sub_strategy:'SS', program:'PG', project:'PJ'};
function nextNodeId(type){
  let id;
  do { id = PREFIX[type] + '-' + (++_seq); } while(N[id]);
  return id;
}
const nextRef = (list, p) => {
  let n = 1;
  while(list.some(x => x.id === p + '-' + String(n).padStart(3,'0'))) n++;
  return p + '-' + String(n).padStart(3,'0');
};

/* ---- hierarchy node ---------------------------------------------------- */
function validateNode(d, existingId){
  const p = [];
  const F = f => { p.push(f); };
  if(!(d.name||'').trim()) p.push('name|The record has no name.');
  if(d.code && !/^[A-Z0-9][A-Z0-9-]*$/.test(d.code)) p.push('code|Code must be capitals, numbers and hyphens only.');
  if(d.code && Object.values(N).some(x => x.code === d.code && x.id !== existingId))
    p.push('code|That code is already in use.');

  const parentType = d.parent ? (N[d.parent] ? N[d.parent].type : null) : null;
  if(d.type !== 'goal' && !d.parent) p.push('parent|A ' + LEVEL[d.type].toLowerCase() + ' must sit under something.');
  if(d.parent && !canNest(d.type, parentType))
    p.push('parent|A ' + LEVEL[d.type].toLowerCase() + ' may not sit under a ' + LEVEL[parentType].toLowerCase() + '.');
  if(d.parent && existingId && (d.parent === existingId || ancestors(d.parent).includes(existingId)))
    p.push('parent|That parent sits beneath this record, which would make a loop.');

  const delivery = isDelivery(d.type);
  if(delivery && !d.owner) p.push('owner|Choose an owning department or function.');
  if(d.type === 'goal' && !d.owner)
    p.push('owner|A goal belongs to a business function. Create the function first if it does not exist.');
  if((d.type === 'strategy' || d.type === 'sub_strategy') && d.owner)
    p.push('owner|A strategy inherits its function from the goal above it.');

  if(d.bStart && d.bEnd && d.bEnd < d.bStart) p.push('bEnd|Baseline end falls before baseline start.');
  if(d.fStart && d.fEnd && d.fEnd < d.fStart) p.push('fEnd|Forecast end falls before forecast start.');
  if(d.budget !== '' && d.budget != null && +d.budget < 0) p.push('budget|Budget cannot be negative.');

  if(d.type === 'goal'){
    if(!(d.measure||'').trim()) p.push('measure|Say how this goal is measured.');
    if(d.base === '' || d.base == null || isNaN(+d.base)) p.push('base|Enter a baseline value.');
    if(d.target === '' || d.target == null || isNaN(+d.target)) p.push('target|Enter a target value.');
    if(d.base !== '' && d.target !== '' && +d.base === +d.target)
      p.push('target|Target and baseline are the same, so there is nothing to achieve.');
    else if(d.base !== '' && d.target !== ''){
      const up = +d.target > +d.base;
      if(up && d.betterIs === 'lower') p.push('target|Target is above baseline but the goal says lower is better.');
      if(!up && d.betterIs === 'higher') p.push('target|Target is below baseline but the goal says higher is better.');
    }
    if(!d.targetDate) p.push('targetDate|Set a target date.');
    else if(d.targetDate <= TODAY) p.push('targetDate|Target date is in the past.');
  }
  if(d.type === 'licence') validateLicence(d).forEach(x => p.push(x));
  if(d.type === 'people')  validatePeopleReq(d).forEach(x => p.push(x));
  (d.ms||[]).forEach((m,i) => {
    if(!(m[0]||'').trim()) p.push('ms|Milestone ' + (i+1) + ' has no name.');
    if(m[2] && m[2] > TODAY) p.push('ms|"' + m[0] + '" has an actual date in the future. A milestone is only achieved once the date has passed.');
  });
  if(d.state && d.state !== 'proposed' && d.type !== 'goal'){
    if((d.problem||'').trim().length < 40) p.push('problem|An approved record needs a problem statement.');
    if((d.value||'').trim().length < 40) p.push('value|An approved record needs a value proposition.');
  }
  return p;
}

function createNode(d){
  const id = nextNodeId(d.type);
  const e = {
    id, type:d.type, parent:d.parent || null, name:d.name.trim(), code:d.code || null,
    owner:d.owner || null, lead:d.lead || null,
    bStart:d.bStart||null, bEnd:d.bEnd||null, fStart:d.fStart||d.bStart||null, fEnd:d.fEnd||d.bEnd||null,
    budget:d.budget === '' || d.budget == null ? null : +d.budget,
    spend:d.spend === '' || d.spend == null ? null : +d.spend,
    reported:(d.type==='program'||d.type==='project') ? (d.reported||'not_reported') : null,
    ms:(d.ms||[]).filter(m => (m[0]||'').trim()).map(m => [m[0], m[1]||null, m[2]||null]),
    mix:{}, goals:d.goals || [], needs:d.needs || [], team:d.team || [], hist:[0,0,0,0,0,0,0],
    narr:d.narrText ? [d.narrText] : [], asks:[],
  };
  if(d.type === 'licence') Object.assign(e, {
    vendor:d.vendor, product:d.product, seats:+d.seats, unitCost:+d.unitCost,
    renewal:d.renewal, termStart:d.termStart, termEnd:d.termEnd, autoRenew:!!d.autoRenew });
  if(d.type === 'people') Object.assign(e, {
    roleTitle:d.roleTitle, discipline:d.discipline, headcount:+d.headcount,
    dayRate:+d.dayRate, daysPerYear:+d.daysPerYear || 220, basis:d.basis });
  if(d.type === 'goal') Object.assign(e, {
    measure:d.measure, unit:d.unit || '%', base:+d.base, target:+d.target,
    current:d.current === '' || d.current == null ? +d.base : +d.current,
    betterIs:d.betterIs || 'higher', targetDate:d.targetDate,
  });
  if(d.type !== 'goal' && (d.problem || d.value))
    e.charter = {problem:d.problem || '', value:d.value || ''};
  N[id] = e;
  return id;
}

/* ---- RAID and change --------------------------------------------------- */
function createRisk(d){
  const r = {id:nextRef(RISKS,'R'), node:d.node, t:d.t.trim(), cat:d.cat || 'Delivery',
             p:+d.p, i:+d.i, owner:d.owner, state:d.state || 'open'};
  RISKS.push(r); return r.id;
}
function createIssue(d){
  const r = {id:nextRef(ISSUES,'I'), node:d.node, t:d.t.trim(), sev:d.sev || 'medium',
             raised:d.raised || TODAY, owner:d.owner, state:d.state || 'open', impact:d.impact || ''};
  ISSUES.push(r); return r.id;
}
function createAction(d){
  const r = {id:nextRef(ACTIONS,'A'), node:d.node, t:d.t.trim(), owner:d.owner,
             due:d.due, state:d.state || 'open', source:d.source || 'Added manually'};
  ACTIONS.push(r); return r.id;
}
function createDecision(d){
  const r = {id:nextRef(DECISIONS,'D'), node:d.node, t:d.t.trim(), by:d.by,
             date:d.state === 'pending' ? null : (d.date || TODAY),
             state:d.state || 'approved', rationale:d.rationale || '', impactNote:d.impactNote || ''};
  DECISIONS.push(r); return r.id;
}
function createChange(d){
  const r = {id:nextRef(CHANGES,'C'), node:d.node, t:d.t.trim(), type:d.type || 'scope',
             state:d.state || 'draft', raised:d.raised || TODAY, by:d.by, approver:d.approver,
             days:+d.days || 0, cost:+d.cost || 0, note:d.note || ''};
  CHANGES.push(r); return r.id;
}

function validateRaid(kind, d){
  const p = [];
  if(!(d.t||'').trim()) p.push('t|Describe it in one line.');
  if(!d.node || !scopeExists(d.node)) p.push('node|Choose the record or portfolio it belongs to.');
  if(kind === 'risk'){
    if(!(+d.p >= 1 && +d.p <= 5)) p.push('p|Probability must be 1 to 5.');
    if(!(+d.i >= 1 && +d.i <= 5)) p.push('i|Impact must be 1 to 5.');
    if(!d.owner) p.push('owner|Name an owner.');
  }
  if(kind === 'issue'){
    if(!d.owner) p.push('owner|Name an owner.');
    if(d.raised && d.raised > TODAY) p.push('raised|An issue cannot be raised in the future.');
  }
  if(kind === 'action'){
    if(!d.owner) p.push('owner|Name an owner.');
    if(!d.due) p.push('due|Give it a due date, or nobody will chase it.');
  }
  if(kind === 'decision'){
    if(!d.by) p.push('by|Name who takes the decision.');
    if((d.rationale||'').trim().length < 15) p.push('rationale|Record why. A decision without a reason cannot be revisited.');
    if(d.state !== 'pending' && d.date && d.date > TODAY) p.push('date|A taken decision cannot be dated in the future.');
  }
  if(kind === 'change'){
    if(!d.approver) p.push('approver|Name who approves it.');
    if(+d.days < 0) p.push('days|Schedule impact cannot be negative.');
    if(+d.cost < 0) p.push('cost|Cost impact cannot be negative.');
    if(!(+d.days) && !(+d.cost) && d.type !== 'scope')
      p.push('days|A schedule or cost change with no impact recorded is not a change.');
  }
  return p;
}

function validateTeamMember(d){
  const p = [];
  if(!d.node || !N[d.node]) p.push('node|Choose the record.');
  if(!d.p) p.push('p|Choose a person.');
  else if((N[d.node]||{team:[]}).team.some(t => t.p === d.p)) p.push('p|They are already on this team.');
  if(!(d.role||'').trim()) p.push('role|Give them a role on this record.');
  if(d.alloc === '' || +d.alloc <= 0 || +d.alloc > 5) p.push('alloc|Days per week must be above 0 and no more than 5.');
  if(d.p && PEOPLE[d.p]){
    const free = PEOPLE[d.p].cap - personLoad(d.p);
    if(+d.alloc > free) p.push('alloc|' + PEOPLE[d.p].name + ' has ' + free + ' of ' + PEOPLE[d.p].cap + ' days a week left across everything they are on.');
  }
  return p;
}
function createTeamMember(d){
  N[d.node].team = N[d.node].team || [];
  N[d.node].team.push({p:d.p, role:d.role.trim(), alloc:+d.alloc});
  return d.p;
}
function removeTeamMember(nodeId, pid){
  N[nodeId].team = (N[nodeId].team || []).filter(t => t.p !== pid);
}

/* ---- reference data ---------------------------------------------------- */
function validateOrg(d){
  const p = [];
  if(!(d.name||'').trim()) p.push('name|Enter a name.');
  else if(Object.values(ORG).some(o => o.name.toLowerCase() === d.name.trim().toLowerCase()))
    p.push('name|A unit with that name already exists.');
  if(!d.code || !/^OU-[A-Z0-9]{2,6}$/.test(d.code)) p.push('code|Code must look like OU-XXX.');
  else if(ORG[d.code]) p.push('code|That code is already in use.');
  if(!d.head) p.push('head|Name the head of this unit.');
  return p;
}
function createOrg(d){
  ORG[d.code] = {name:d.name.trim(), kind:d.kind || 'department', head:d.head};
  if(d.withPortfolio){
    const pid = 'PF-' + d.code.slice(3);
    PORTFOLIOS[pid] = {org:d.code, name:d.name.trim(), owner:d.head};
  }
  return d.code;
}
function validateDiscipline(d){
  const p = [];
  if(!(d.name||'').trim()) p.push('name|Enter a name.');
  else if(Object.values(DISCIPLINES).some(x => x.name.toLowerCase() === d.name.trim().toLowerCase()))
    p.push('name|That discipline already exists.');
  if(!/^[A-Z0-9]{2,5}$/.test(d.code||'')) p.push('code|Code must be two to five capitals or numbers.');
  else if(DISCIPLINES[d.code]) p.push('code|That code is already in use.');
  if(d.chargeable && (d.rate === '' || +d.rate <= 0)) p.push('rate|Give a day rate, or mark it not chargeable.');
  return p;
}
function createDiscipline(d){
  DISCIPLINES[d.code] = {name:d.name.trim(), category:d.category || 'Delivery',
    rate:d.chargeable ? +d.rate : 0, system:false, colour:d.colour || '#6F7683',
    leads:d.leads || []};
  return d.code;
}
function validatePerson(d){
  const p = [];
  if(!(d.name||'').trim()) p.push('name|Enter a name.');
  if(!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email||'')) p.push('email|Enter a valid work email.');
  else if(Object.values(PEOPLE).some(x => (x.email||'').toLowerCase() === d.email.toLowerCase()))
    p.push('email|That email already belongs to someone else.');
  if(!d.org) p.push('org|Choose a department or function.');
  if(!d.pos) p.push('pos|Choose a position.');
  if(!d.disc) p.push('disc|Choose a discipline.');
  if(d.cap === '' || +d.cap < 0 || +d.cap > 5) p.push('cap|Days available must be between 0 and 5.');
  if(d.mgr){
    let seen = {}, cur = d.mgr;
    while(cur){ if(seen[cur]){ p.push('mgr|That line manager chain loops.'); break; }
      seen[cur] = 1; cur = (PEOPLE[cur]||{}).mgr; }
  }
  return p;
}
function createPerson(d){
  let n = 1; while(PEOPLE['p' + n]) n++;
  const id = 'p' + n;
  PEOPLE[id] = {name:d.name.trim(), email:d.email, org:d.org, pos:d.pos, disc:d.disc,
                mgr:d.mgr || null, cap:+d.cap};
  return id;
}
function validatePortfolio(d){
  const p = [];
  if(!d.org) p.push('org|Choose the department or function this portfolio covers.');
  else if(portfolioOf(d.org)) p.push('org|That unit already has a portfolio. One per unit, or work gets counted twice.');
  if(!d.owner) p.push('owner|Name a portfolio owner.');
  return p;
}
function createPortfolio(d){
  const id = 'PF-' + d.org.slice(3);
  PORTFOLIOS[id] = {org:d.org, name:d.name || ORG[d.org].name, owner:d.owner};
  return id;
}

seedConnectors();
seedBilling();
seedTemplates();
seedGates();
seedComments();
seedBudget();
seedAudit();
seedApprovals();
Object.keys(TENANTS).forEach(t => { TENANTS[t].used = Object.values(USERS).filter(u => u.tenant === t && u.active).length; });

if(typeof module !== 'undefined') module.exports = {
  N, ORG, PEOPLE, DISCIPLINES, PORTFOLIOS, RISKS, DEPS, ALIGNMENT, PERIODS, TODAY,
  kids, ancestors, descend, subtree, roots, hostProgramme, canNest, NODE_RULES, LEVEL,
  portfolioMembers, portfolioOf, portfolioGoals,
  progress, budgetOf, spendOf, ownBudget, ownSpend, computedHealth, diverges, goalProgressPct, openRisks, scopeDeps,
  overdueMs, scorecard, portfolioScorecard, band, prevDim, DIMS, WEIGHTS,
  ISSUES, ACTIONS, DECISIONS, CHANGES, raidFor, changesFor, isOverdue, applyUpdate,
  matches, nodesOfType, toCSV, inScope, RAID_OK,
  TEMPLATES, TEMPLATE_KIND, TEMPLATE_STATE, seedTemplates, templatesFor, templateDrafts,
  applyDeliveryTemplate, applyBudgetTemplate, validateTemplateFrom, templateFromRecord,
  publishTemplate, deleteTemplate, exportTemplate, importTemplate, atFraction,
  AUTH, DEMO_PASSWORD, signIn, signOut, isSignedIn, findAccount,
  GRANTS, hasGrant, accessTo, canRead, crossesMyFunction, crossFunctionWork, outsideMyFunction,
  validateAccessRequest, requestAccess, grantFromApproval, myAccessRequests, pendingAccessFor,
  BANK, PLANS, PLAN_ORDER, SUB_STATE, INVOICES, validatePlan, savePlan, raiseInvoice,
  recordPayment, invoicesFor, awaitingPayment, subscriptionOf, seedBilling, nextInvoiceNo,
  INDUSTRIES, ORG_SIZES, companyOf, companyComplete, validateCompany, saveCompany,
  matchesFunction, myFunction, businessFunctions, validateFunction, createFunction, goalsOfFunction, functionOf,
  setupSteps, setupProgress, INTEGRATIONS, CONNECTORS, seedConnectors, connector,
  connectorsFor, validateConnector, saveConnector, runConnector, testConnector,
  APPROVAL_LEVEL, APPROVAL_TYPE, APPROVALS, requiredLevel, owningPortfolio, canApproveAt,
  approvalsFor, pendingApprovals, myApprovals, blockedByOwnRequest, validateApproval,
  createApproval, decideApproval, seedApprovals,
  TROUBLESHOOT, troubleshoot, validateTroubleshoot, startTroubleshoot, endTroubleshoot,
  effectiveRole, readOnlyNow, BULK, bulkApply,
  CAPS, ROLES, ROLE_ORDER, TENANTS, USERS, PREFS, SESSION, AUDIT,
  currentUser, realUser, actingRole, isPlatform, activeTenant, can, canEdit, outranks,
  logAudit, seedAudit, tN, tORG, tPEOPLE, tPORTFOLIOS, inTenant, tenantStats,
  validateUser, createUser, setUserRole, setUserActive, validateTenant, createTenant,
  setTenantActive, startImpersonation, stopImpersonation,
  INITIATIVE, INITIATIVE_OF, DELIVERY_TYPES, isDelivery, initiativeCost, licenceStatus,
  BUDGET, BUDGET_KIND, budgetMode, ownEnvelope, plannedTotal, childDemand, allocation,
  lines, lineSum, phased, actualToDate, forecastTotal, budgetVariance, seedBudget,
  validateBudgetLine, createBudgetLine, setBudgetMode, validateLicence, validatePeopleReq,
  GATES, GATE_SETS, GATE_STATE, GATE_LABEL, INITIATIVE_KIND, seedGates, gatesFor, ownGates,
  nextGate, gateOverdue, gateHealth, validateGate, createGate,
  COMMENTS, commentFor, saveComment, seedComments, rollUpDraft,
  raidForPortfolio, changesForPortfolio, scopeName, scopeExists, isPortfolioScope,
  createNode, validateNode, createRisk, createIssue, createAction, createDecision, createChange,
  validateRaid, createOrg, validateOrg, createDiscipline, validateDiscipline,
  createPerson, validatePerson, createPortfolio, validatePortfolio, nextNodeId, nextRef,
  resourceMix, teamDays, personLoad, validateTeamMember, createTeamMember, removeTeamMember,
  days, money, fmtDate, clamp,
};
