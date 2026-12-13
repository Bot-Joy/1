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
console.log('Chapter five data invariants passed.');
