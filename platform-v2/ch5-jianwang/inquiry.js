/* Completeness, immutable saved-chart resolution, and reference anchors. */
(function (g) {
  'use strict';
  const filled = v => !!String(v ?? '').trim();

  function missing(s) {
    const out = [];
    const add = (ok, step, field, label) => { if (!ok) out.push({ step, field, label }); };
    add(!!s.initialSeal, 1, 'claim', '足时静思与三问封存');
    add((s.evidence?.length || 0) >= 2, 2, 'excerptNote', `可追溯摘录（${s.evidence?.length || 0}/2项）`);
    add((s.charts?.length || 0) >= 2, 3, 'chartObservation', `已保存证据图（${s.charts?.length || 0}/2张）`);
    const chainOk = !!(
      s.chain &&
      s.chain.tableA &&
      s.chain.tableB &&
      s.chain.tableA !== s.chain.tableB &&
      filled(s.chain.observation) &&
      filled(s.chain.explanation) &&
      filled(s.chain.limitation) &&
      filled(s.chain.further)
    );
    add(chainOk, 4, 'observation', '两份不同原表的跨表与同比证据链');
    for (const [field, label] of [
      ['decision', '初判处理'],
      ['decisionReason', '处理理由'],
      ['conclusion', '个人调查结论'],
      ['suggestion', '建议与后续核查']
    ]) {
      add(filled(s.notes?.[field]), 5, field, label);
    }
    for (const [field, label] of [
      ['selfRating', '自评记录'],
      ['reflection', '自评反思']
    ]) {
      add(filled(s.notes?.[field]), 6, field, label);
    }
    add(!!(s.attachment?.contentBase64 && s.attachment?.sha256), 6, 'generateAttachment', '报告附卷（自动生成并附上，或上传）');
    return out;
  }

  function savedChart(charts, id) {
    if (!Array.isArray(charts) || !charts.length) return null;
    const found = id ? charts.find(c => c.id === id) : null;
    return found ? structuredClone(found) : null;
  }

  function resolveSavedChart(charts, preferredId) {
    if (!Array.isArray(charts) || !charts.length) return null;
    return savedChart(charts, preferredId) || structuredClone(charts[0]);
  }

  function referenceTargets(sub) {
    const ids = [...new Set([
      ...(sub?.evidence || []).map(e => e.table),
      ...(sub?.charts || []).map(c => c.config?.table),
      sub?.chain?.tableA,
      sub?.chain?.tableB
    ].filter(Boolean))];
    const map = {
      D01: { idx: 1, label: 'D01 总量与同比参考' },
      D02: { idx: 2, label: 'D02 天气数量与构成比参考' },
      D03: { idx: 4, label: 'D03 道路边际与暴露量边界' },
      D04: { idx: 3, label: 'D04 车型缺失值与分母边界' }
    };
    const items = [];
    const seen = new Set();
    const push = (idx, label) => {
      const k = idx + ':' + label;
      if (!seen.has(k)) { seen.add(k); items.push({ idx, label }); }
    };
    ids.forEach(id => { const m = map[id]; if (m) push(m.idx, m.label); });
    const cmp = sub?.chain?.comparison;
    if (cmp) {
      const isEdge = cmp.previous === 0 || cmp.previous === null || cmp.current === null;
      push(isEdge ? 3 : 1, isEdge ? '本次同比的零分母/缺失边界' : '本次同比计算对照');
    }
    push(4, '边际汇总与风险边界');
    push(5, '相关与因果及后续取证');
    return items;
  }

  g.JianwangInquiry = { missing, savedChart, resolveSavedChart, referenceTargets };
})(window);
