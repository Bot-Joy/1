// Read-only diagnosis: evaluate existing rules against in-memory copies.
// This script never opens a browser or writes a course save.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const root = path.resolve(__dirname, '../../../../..');
const context = vm.createContext({window: {}, structuredClone});
for (const file of ['data.js', 'inquiry.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, 'platform-v2/ch5-jianwang', file), 'utf8'), context);
}
const D = context.window.JianwangData;
const R = context.window.JianwangInquiry;
const qa = JSON.parse(fs.readFileSync(path.join(root, 'docs/design/chapter-five/six-stage-real-submission.json'), 'utf8'));
function cloneQa() { return structuredClone(qa); }
function summarize(s) {
  const eligible = R.eligibleCharts(s);
  return {
    numericReadPassed: R.numericRead(s).every(c => c.pass),
    individualCharts: s.charts.map(c => ({id:c.id, table:c.table, qualified:c.qualified, passed:R.chart(s,c).passed})),
    readQualifiedCondition: R.numericRead(s).every(c => c.pass) && eligible.length >= 2 && Object.keys(D.metrics).every(m => eligible.some(c => c.data.some(r => r.metric === m))),
    allFourMetricsCovered: Object.keys(D.metrics).every(m => eligible.some(c => c.data.some(r => r.metric === m))),
    availableSourceIds: [...new Set(eligible.map(c => c.table))],
    differentSourcePairExists: eligible.some(a => eligible.some(b => a.table !== b.table)),
    allChartsFrozenByUiCondition: s.charts.every(c => c.qualified),
    uiOnlyHasSlots: [0, 1],
  };
}
const duplicate = cloneQa();
const original = structuredClone(duplicate.charts.find(c => c.table === '01'));
duplicate.charts = [0,1].map(i => ({...structuredClone(original), id:'chart-'+(i+1), qualified:true}));
const missingMetrics = cloneQa();
for (const c of missingMetrics.charts) {
  c.data = c.data.filter(r => ['accidents', 'deaths'].includes(r.metric));
  c.points = [{index:'0', value:c.data[0].value}, {index:'1', value:c.data[1].value}];
  c.qualified = R.chart(missingMetrics,c).passed;
}
const identity19 = cloneQa();
for (const id of ['01','03']) identity19.rounds.identity.accepted[id].passed = false;
const repeated = D.tables.filter(t => !['01','03','13'].includes(t.id));
const groups = Object.groupBy(repeated, t => JSON.stringify(t.rows.map(r=>r.values)));
console.log(JSON.stringify({
  method:'Existing rules, in-memory clone of sealed QA export; no UI completion asserted for these counterexamples.',
  duplicateSourceCharts:summarize(duplicate),
  incompleteMetricCharts:summarize(missingMetrics),
  nineteenSources:{qualifiedCount:D.tables.filter(t=>R.sourceOK(identity19,t.id)).length, required01:R.sourceOK(identity19,'01'),required03:R.sourceOK(identity19,'03'), uiGate:'play.js:185 requires both 01 and 03'},
  repeatedTableIds:repeated.map(t=>t.id),
  repeatedNumericGroups:Object.values(groups).map(ts=>ts.map(t=>t.id)),
  table19:{title:D.table('19').title,rows:D.table('19').rows,meta:D.table('19').meta},
  identityAuditCounts:Object.fromEntries(['无误','百分数换算','统计口径混用','子集冒充总体'].map(kind=>[kind,D.tables.filter(t=>t.audit.kind===kind).length])),
},null,2));
