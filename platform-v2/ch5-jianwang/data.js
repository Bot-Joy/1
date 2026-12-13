/* Replace this versioned package when the original tables arrive. Never infer joint records from marginals. */
(function (g) {
  const years = [2022, 2023, 2024];
  const metric = { accidents: { label: '事故起数', unit: '起' }, deaths: { label: '死亡人数', unit: '人' }, injuries: { label: '受伤人数', unit: '人' } };
  function table(id, title, dimension, rows, note) {
    return { id, title, dimension, years, metrics: Object.keys(metric), unit: metric, grain: '年度 × ' + dimension,
      scope: '虚构教学区域·全部已登记事故', source: '课程组内部构造，demo-1.0；非外部统计来源',
      note: note + ' 各类别互斥；同表类别可加总；各表是同一总量的边际汇总，不含个案或联合分布。', rows };
  }
  const row = (category, accidents, deaths, injuries) => ({ category, values: Object.fromEntries(years.map((y, i) => [y, { accidents: accidents[i], deaths: deaths[i], injuries: injuries[i] }])) });
  const tables = [
    table('D01', '年度事故总览', '区域合计', [row('全部事故', [100, 120, 108], [10, 12, 9], [80, 96, 81])], '事故为登记起数，伤亡为人数；无人口、里程或交通量暴露量。'),
    table('D02', '天气分类汇总', '天气', [row('晴', [60, 66, 54], [6, 6, 4], [46, 50, 39]), row('雨', [40, 48, 48], [4, 5, 4], [34, 40, 38]), row('雪', [0, 6, 6], [0, 1, 1], [0, 6, 4])], '天气按事故登记主天气分类；2022年雪类事故确为0，不能用作同比分母。'),
    table('D03', '道路分类汇总', '道路', [row('城市道路', [70, 78, 68], [6, 7, 5], [55, 60, 50]), row('公路', [30, 42, 40], [4, 5, 4], [25, 36, 31])], '按事故发生道路分类，未提供道路长度或车流量。'),
    table('D04', '车辆类型汇总', '主责车辆类型', [row('小客车', [72, 82, 72], [6, 7, 5], [55, 61, 55]), row('货车', [28, 38, 36], [4, 5, 4], [25, null, 26])], '以主责车辆单一分类计数，多车事故只计一次；2023年货车受伤人数原单元缺失，以“—”呈现，不能当0。')
  ];
  function validate(p) {
    if (!p || !p.version || !Array.isArray(p.tables) || !p.tables.length) throw Error('数据包须含版本和原表');
    const ids = new Set();
    p.tables.forEach(t => {
      if (!t.id || ids.has(t.id) || !t.title || !t.source || !t.note || !t.grain || !t.scope || !t.dimension || !t.years?.length || !t.rows?.length || !t.metrics?.length) throw Error('原表元信息不完整或表号重复');
      ids.add(t.id);
      t.metrics.forEach(m => { if (!p.metrics[m]?.unit || !p.metrics[m]?.label) throw Error('指标单位缺失'); });
      t.rows.forEach(r => t.years.forEach(y => t.metrics.forEach(m => { const v = r.values?.[y]?.[m]; if (v !== null && (!Number.isFinite(v) || v < 0)) throw Error('单元格须为非负数或null'); })));
    });
    return p;
  }
  let pack = validate({ schemaVersion: 1, version: 'demo-1.0', status: 'DEMO', label: '演示数据·非真实事故统计', years, metrics: metric, tables });
  function series(config) {
    const t = pack.tables.find(t => t.id === config.table);
    const selected = config.category === '*' ? t.rows : t.rows.filter(r => r.category === config.category);
    const ys = config.year === '*' ? t.years : [Number(config.year)];
    const values = [];
    ys.forEach(y => {
      const total = t.rows.reduce((s, r) => r.values[y][config.metric] === null || s === null ? null : s + r.values[y][config.metric], 0);
      selected.forEach(r => { const raw = r.values[y][config.metric]; values.push({ year: y, category: r.category, label: `${y} ${r.category}`, raw, value: config.measure === 'share' ? (raw === null || !total ? null : raw / total * 100) : raw }); });
    });
    return { table: t, values, unit: config.measure === 'share' ? '%' : pack.metrics[config.metric].unit };
  }
  function yoy(previous, current) {
    if (previous === null || current === null) return { value: null, text: '缺失值，不能计算同比' };
    if (previous === 0) return { value: null, text: '上期为0，同比百分比不定义' };
    const value = (current - previous) / previous * 100;
    return { value, text: value.toFixed(2) + '%' };
  }
  g.JianwangData = { pack, validate, series, yoy, usePackage(next) { pack = validate(structuredClone(next)); this.pack = pack; return pack; } };
})(window);
