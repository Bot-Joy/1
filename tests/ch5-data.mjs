/* Pure data invariants; no fabricated browser completion fixtures. */
import fs from 'node:fs/promises';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const source = await fs.readFile(new URL('../platform-v2/ch5-jianwang/data.js', import.meta.url), 'utf8');
const context = { window: {}, structuredClone };
vm.runInNewContext(source, context);
const d = context.window.JianwangData;
assert.equal(d.yoy(120, 108).value, -10);
assert.equal(d.yoy(0, 6).value, null);
assert.equal(d.yoy(null, 26).value, null);
assert.equal(d.yoy(25, null).value, null);
const config = { table: 'D02', category: '雨', year: '*', metric: 'accidents', measure: 'count' };
assert.equal(JSON.stringify(d.series(config).values.map(v => v.value)), '[40,48,48]');
assert(Math.abs(d.series({ ...config, year: '2024', measure: 'share' }).values[0].value - 44.44444444444444) < 1e-9);
assert(d.series({ table: 'D04', category: '*', year: '2023', metric: 'injuries', measure: 'share' }).values.every(v => v.value === null));
for (const t of d.pack.tables.slice(1)) for (const y of d.pack.years) for (const m of ['accidents', 'deaths', 'injuries']) {
  const values = t.rows.map(r => r.values[y][m]);
  if (values.every(v => v !== null)) assert.equal(values.reduce((a, b) => a + b, 0), d.pack.tables[0].rows[0].values[y][m]);
}
assert.throws(() => d.validate({ version: 'broken', tables: [{}] }));
const replacement = structuredClone(d.pack); replacement.version = 'import-test';
d.usePackage(replacement); assert.equal(d.pack.version, 'import-test');
assert.equal(d.series(config).values[1].value, 48);
const records = new Map();
const app = { __DAOAN_AUTH__: { mode: 'student', studentSession: { account: 'A', name: 'A' } }, addEventListener() {} };
const adapter = { window: app, URL, URLSearchParams, location: { href: 'http://localhost/student.html?trial=sample', search: '?trial=sample' }, localStorage: { getItem: k => records.get(k) ?? null, setItem: (k, v) => records.set(k, v) } };
vm.runInNewContext(await fs.readFile(new URL('../platform-v2/ch5-jianwang.js', import.meta.url), 'utf8'), adapter);
const store = app.DaoanCh5;
assert.equal(store.storageKey(), 'daoan.jianwang.platform.v1:A'); // student ignores teacher trial parameter
app.__DAOAN_AUTH__.studentSession.account = 'B';
assert.equal(store.storageKey(), 'daoan.jianwang.platform.v1:B');
app.__DAOAN_AUTH__ = { mode: 'teacher_preview', teacherSession: { account: 'T', name: 'T' } };
assert.equal(store.storageKey(), 'daoan.jianwang.platform.v1:preview%3AT%3Atrial%3Asample');
store.loadForStage();
const draft = { initialSeal: { at: 1, answers: { claim: 'original' } } };
assert.equal(store.persist(draft), true);
assert.equal(store.persist({ ...draft, initialSeal: { at: 2, answers: { claim: 'replacement' } } }), false);
assert.equal(store.persist({ ...draft, submission: { at: 3, original: true } }), true);
assert.equal(store.persist({ ...draft, submission: { at: 4, original: false } }), false);
store.loadForStage();
records.set(store.storageKey(), JSON.stringify({ ...draft, submission: { at: 5, otherTab: true } }));
assert.equal(store.persist({ ...draft, submission: { at: 3, original: true } }), false);

// D1 / D2 / B3 inquiry state invariants (completeness, immutable chart switching, reference anchors)
const inquiryCtx = { window: {}, structuredClone };
vm.runInNewContext(await fs.readFile(new URL('../platform-v2/ch5-jianwang/inquiry.js', import.meta.url), 'utf8'), inquiryCtx);
const inq = inquiryCtx.window.JianwangInquiry;

// D2: only genuinely missing items are listed; mandatory summary is removed
const completeDraft = {
  initialSeal: { at: 1, answers: { claim: 'c', reason: 'r', need: 'n' } },
  evidence: [{ table: 'D01', row: 0, year: 2024, metric: 'accidents', value: 108, note: 'a' }, { table: 'D02', row: 1, year: 2024, metric: 'accidents', value: 48, note: 'b' }],
  charts: [
    { id: 'c1', config: { table: 'D01', relation: 'trend', title: '总量趋势' }, observation: '总量100→120→108' },
    { id: 'c2', config: { table: 'D02', relation: 'share', title: '雨天构成' }, observation: '雨天构成40%→40%→44.44%' }
  ],
  chain: { tableA: 'D01', tableB: 'D02', comparison: { table: 'D01', category: '全部事故', previous: 120, current: 108, text: '-10.00%' }, observation: 'o', explanation: 'e', limitation: 'l', further: 'f' },
  notes: { decision: '保留', decisionReason: 'r', conclusion: 'c', suggestion: 's', selfRating: '基本完成', reflection: 'ref' },
  attachment: { name: 'report.txt', size: 100, contentBase64: 'YWJj', sha256: 'deadbeef' }
};
assert.deepEqual([...inq.missing(completeDraft)], []); // no summary required
const onlySelfMissing = structuredClone(completeDraft);
onlySelfMissing.notes.selfRating = '';
onlySelfMissing.attachment = null;
assert.deepEqual([...inq.missing(onlySelfMissing).map(m => m.field)], ['selfRating', 'generateAttachment']);
const sameTableChain = structuredClone(completeDraft);
sameTableChain.chain.tableB = 'D01';
assert.deepEqual([...inq.missing(sameTableChain).map(m => m.field)], ['observation']);

// D1: resolving saved chart returns an immutable clone synced to exact chart ID without mutating snapshot
const pick2 = inq.resolveSavedChart(completeDraft.charts, 'c2');
const pick1 = inq.resolveSavedChart(completeDraft.charts, 'c1');
const pickFallback = inq.resolveSavedChart(completeDraft.charts, null);
assert.equal(pick2.observation, '雨天构成40%→40%→44.44%');
assert.equal(pick1.observation, '总量100→120→108');
assert.equal(pickFallback.id, 'c1');
pick1.observation = 'mutated-copy';
assert.equal(completeDraft.charts[0].observation, '总量100→120→108');

// B3: reference anchors correspond to student's chosen tables and zero/missing edge cases
const targetsNormal = inq.referenceTargets(completeDraft);
assert(targetsNormal.some(t => t.idx === 1 && t.label.includes('D01')));
assert(targetsNormal.some(t => t.idx === 2 && t.label.includes('D02')));
const edgeSub = structuredClone(completeDraft);
edgeSub.chain.comparison = { table: 'D02', category: '雪', previous: 0, current: 6, text: '上期为0，同比百分比不定义' };
assert(inq.referenceTargets(edgeSub).some(t => t.idx === 3 && t.label.includes('零分母')));

console.log('Chapter five data & inquiry state invariants passed.');
