/* Scoring is independent of chapter completion, unlocking and certification. */
(function (g) {
  'use strict';
  const S = g.DAOAN_ASSESSMENT;
  const roles = ['ai', 'teacher', 'industry', 'self'];
  const chapter = id => S.chapters.find(c => c.id === Number(id));
  const itemsFor = (id, role) => {
    if (!roles.includes(role)) throw Error('未知评价主体');
    return chapter(id).items.filter(i => i.block === (role === 'ai' ? 'process' : 'work'));
  };
  const valid = (value, max = 100) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= max;
  const round = n => n == null ? null : Math.round((n + Number.EPSILON) * 10) / 10;
  function roleResult(id, role, review) {
    const items = itemsFor(id, role);
    const points = items.reduce((n, i) => n + i.max, 0);
    const applicable = review?.version === S.version && review?.status === 'submitted';
    const done = items.filter(i => applicable && valid(review.items?.[i.id]?.score, i.max) && String(review.items[i.id].evidence || '').trim());
    return { value: done.length === items.length ? done.reduce((n, i) => n + review.items[i.id].score, 0) / points * 100 : null,
      coverage: done.reduce((n, i) => n + i.max, 0) / points, evaluated: done.length, count: items.length };
  }
  function chapterResult(id, record) {
    const results = Object.fromEntries(roles.map(role => [role, roleResult(id, role, record?.reviews?.[role])]));
    const complete = roles.every(role => results[role].value != null);
    const total = complete ? roles.reduce((n, role) => n + results[role].value * S.weights[role] / 100, 0) : null;
    return { roles: results, total, display: round(total), level: level(total) };
  }
  const level = score => score == null ? '待评' : score >= 90 ? 'A' : score >= 80 ? 'B' : score >= 70 ? 'C' : score >= 60 ? 'D' : 'E';
  function profile(records = []) {
    const byChapter = new Map(records.filter(r => r.version === S.version).map(r => [Number(r.chapterId), r]));
    const chapters = S.chapters.map(c => ({ id: c.id, weight: c.weight, ...chapterResult(c.id, byChapter.get(c.id)) }));
    const course = chapters.every(c => c.total != null) ? chapters.reduce((n, c) => n + c.weight * c.total / 100, 0) : null;
    const dimensions = S.dimensions.map(dim => {
      const actors = roles.map(role => {
        const applicable = S.chapters.flatMap(c => itemsFor(c.id, role).filter(i => i.dimension === dim.id).map(i => ({ chapterId: c.id, item: i, weight: c.weight * i.max })));
        const denominator = applicable.reduce((n, a) => n + a.weight, 0);
        const ready = applicable.filter(a => {
          const r = byChapter.get(a.chapterId)?.reviews?.[role];
          const v = r?.items?.[a.item.id];
          return r?.version === S.version && r.status === 'submitted' && valid(v?.score, a.item.max) && !!v.evidence?.trim();
        });
        const coverage = denominator ? ready.reduce((n, a) => n + a.weight, 0) / denominator : null;
        const value = denominator && coverage === 1 ? ready.reduce((n, a) => n + byChapter.get(a.chapterId).reviews[role].items[a.item.id].score / a.item.max * 100 * a.weight, 0) / denominator : null;
        return { role, applicable: !!denominator, value, coverage, items: applicable.map(a => a.item.id) };
      });
      const applicable = actors.filter(a => a.applicable);
      const denominator = applicable.reduce((n, a) => n + S.weights[a.role], 0);
      const value = applicable.every(a => a.value != null) ? applicable.reduce((n, a) => n + a.value * S.weights[a.role], 0) / denominator : null;
      return { ...dim, value, display: round(value), actors, coverage: denominator ? applicable.reduce((n, a) => n + (a.coverage || 0) * S.weights[a.role], 0) / denominator : 0 };
    });
    const index = dimensions.every(d => d.value != null) ? dimensions.reduce((n, d) => n + d.weight * d.value / 100, 0) : null;
    function itemValue(id, itemId) {
      const item = chapter(id).items.find(i => i.id === itemId);
      const actors = item.block === 'process' ? ['ai'] : ['teacher','industry','self'];
      const ready = actors.every(role => {
        const review = byChapter.get(id)?.reviews?.[role];
        return review?.version === S.version && review.status === 'submitted' && valid(review.items?.[itemId]?.score,item.max) && review.items[itemId].evidence?.trim();
      });
      return ready ? actors.reduce((n, role) => n + byChapter.get(id).reviews[role].items[itemId].score / item.max * 100 * S.weights[role],0) / actors.reduce((n,role)=>n+S.weights[role],0) : null;
    }
    const atLeast = (value, threshold) => value == null ? null : value >= threshold;
    const combine = values => values.some(v=>v===null) ? null : values.every(Boolean);
    const badges = [
      {label:'见习洞察者',met:combine([atLeast(chapters[0].total,0),atLeast(chapters[1].total,0),...dimensions.map(d=>atLeast(d.value,70))])},
      {label:'识因者',met:atLeast(itemValue(2,'c2-02'),80)},
      {label:'辨伪者',met:combine([atLeast(itemValue(3,'c3-06'),60),atLeast(itemValue(3,'c3-07'),80),atLeast(itemValue(3,'c3-09'),80)])},
      {label:'诊断者',met:combine(['c4-02','c4-03','c4-05'].map(id=>atLeast(itemValue(4,id),70)))},
      {label:'独判者',met:combine([atLeast(itemValue(5,'c5-06'),80),atLeast(itemValue(6,'c6-06'),80)])},
      {label:'守护者',met:combine([atLeast(course,90),atLeast(itemValue(6,'c6-09'),90)])}
    ];
    return { course, courseDisplay: round(course), courseLevel: level(course), chapters, dimensions, index, indexDisplay: round(index), badges, coverage: chapters.filter(c => c.total != null).reduce((n, c) => n + c.weight, 0) };
  }
  function validateReview(id, role, review) {
    const expected = itemsFor(id, role);
    if (!review || review.version !== S.version) throw Error('量表版本不一致');
    if (!['draft','submitted'].includes(review.status)) throw Error('无效评价状态');
    const allowed = new Set(expected.map(i => i.id));
    if (Object.keys(review.items || {}).some(id => !allowed.has(id))) throw Error('存在非本席位指标');
    for (const i of expected) {
      const score = review.items?.[i.id]?.score;
      if (score != null && !valid(score, i.max)) throw Error(i.title + '分数超出范围');
      if (score != null && !String(review.items[i.id].evidence || '').trim()) throw Error(i.title + '缺少评分证据');
    }
    if (role === 'self' && review.status === 'submitted') {
      if (!String(review.reflection || '').trim()) throw Error('请填写自评反思');
      if (expected.some(i => !valid(review.items?.[i.id]?.score, i.max) || !review.items[i.id].evidence?.trim())) throw Error('请完成全部自评指标和依据后再锁定；也可先保存草稿。');
    }
    return true;
  }
  g.DaoanAssessmentCore = { schema: S, roles, chapter, itemsFor, valid, round, level, roleResult, chapterResult, profile, validateReview };
})(typeof window === 'undefined' ? globalThis : window);
