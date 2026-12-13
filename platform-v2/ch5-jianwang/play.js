/* A complete individual inquiry. Stage writes only through the authenticated host. */
(() => {
  'use strict';
  const host = parent.DaoanCh5, db = JianwangData;
  const names = ['序 · 暮馆受命', '一 · 落笔初判', '二 · 开卷核数', '三 · 落图见势', '四 · 联卷追因', '五 · 归案立论', '六 · 自评呈卷', '终 · 鉴往知来'];
  const $ = s => document.querySelector(s), esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const raw = host.loadForStage();
  if (raw.packageSnapshot) db.usePackage(raw.packageSnapshot);
  const pack = db.pack;
  let s = raw.schemaVersion === 1 ? raw : { schemaVersion: 1, revision: 0, packageVersion: pack.version, step: 0, reached: 0, initial: {}, evidence: [], charts: [], notes: {}, aiChat: [], log: [], timer: { elapsed: 0, since: null } };
  s.packageSnapshot ||= structuredClone(pack);
  let paused = false, stale = false, mission = false, selectedCell = null, filter = '', zoom = 1, activeTable = 'D01', endTab = 'answer', reference = null;
  let chart = { table: 'D02', year: '*', category: '*', metric: 'accidents', measure: 'count', type: 'bar', title: '' }, compare = { a: 'D02', b: 'D03', category: '晴', metric: 'accidents', year: '2024' };
  if (s.chartConfig) chart = { ...chart, ...s.chartConfig };
  if (s.compareConfig) compare = { ...compare, ...s.compareConfig };
  const tables = () => pack.tables;
  const table = id => tables().find(t => t.id === id) || tables()[0];
  const shown = v => v === null ? '—' : Number.isInteger(v) ? String(v) : Number(v).toFixed(2);
  const btn = (action, text, disabled = false, cls = '') => `<button type="button" data-action="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${text}</button>`;
  const options = (items, v) => items.map(([value, label]) => `<option value="${esc(value)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(label)}</option>`).join('');
  function select(key, label, items, value, group = 'chart') { return `<label>${label}<select data-${group}="${key}" aria-label="${label}" ${s.submission ? 'disabled' : ''}>${options(items, value)}</select></label>`; }
  function field(key, label, placeholder = '', rows = 2, group = 'notes', readonly = !!s.submission) { return `<label class="${s.step === 1 ? 'sitQ' : ''}"><span class="sitQLabel">${label}</span><textarea class="${s.step === 1 ? 'sitInkField' : ''}" aria-label="${label}" data-field="${key}" data-group="${group}" maxlength="5000" rows="${rows}" placeholder="${placeholder}" ${readonly ? 'readonly' : ''}>${esc(s[group]?.[key])}</textarea></label>`; }
  function note(msg) { $('#notice').textContent = msg; $('#notice').classList.add('visible'); clearTimeout(note.t); note.t = setTimeout(() => $('#notice').classList.remove('visible'), 4000); }
  function save() {
    if (stale) return false;
    s.revision++; s.savedAt = Date.now(); s.chartConfig = { ...chart }; s.compareConfig = { ...compare };
    const ok = host.persist(s);
    $('#saveStatus').textContent = ok ? `本机已存 · v${s.revision}` : '未能保存 · 请先导出调查卷，再刷新';
    if (!ok) { stale = true; note('存档失败或已有其他标签更新。当前作答仍可导出，请刷新读取最新版本。'); }
    return ok;
  }
  function log(event) { s.log.push({ event, at: Date.now() }); }
  function elapsed() { return Math.min(300000, s.timer.elapsed + (s.timer.since ? Math.max(0, Date.now() - s.timer.since) : 0)); }
  function remaining() { return Math.max(0, Math.ceil((300000 - elapsed()) / 1000)); }
  function checkpoint() { if (s.timer.since) { s.timer.elapsed = elapsed(); s.timer.since = null; } }
  function resumeTimer() { if (!paused && s.step === 1 && s.started && !s.initialSeal && remaining()) s.timer.since = Date.now(); }
  function header() { host.receive({ step: s.step, label: names[s.step], steps: names.map((label, i) => ({ id: String(i), label, disabled: i > s.reached || (!!s.claimed && !s.initialSeal && i !== 1), done: i < s.reached })) }); }
  function go(n) {
    if (n < 0 || n > s.reached || (!s.initialSeal && s.claimed && n !== 1) || (n === 7 && !s.submission)) return;
    checkpoint(); s.step = n; resumeTimer(); if (save()) render();
  }
  function advance(n) { checkpoint(); s.reached = Math.max(s.reached, n); s.step = n; resumeTimer(); log(names[n]); if (save()) { render(); scrollTo(0, 0); } }
  function stamp() { parent.DaoanSFX?.playConfirm?.(); }
  function intro() {
    if (mission) return missionView();
    return `<section class="opening"><p class="eyebrow">第五回 · 根器「身本忧」</p><h1>鉴往知来</h1><h2>数据侦探</h2><div class="hair"></div><p>暮馆卷柜，藏着数字，也藏着尚未回答的问题。<br>留一笔初判，亲手核数成图，再据证立论。</p><p class="small">个人独立调查 · 300秒静思 · 四份可读演示原表</p>${btn('mission', '展开勘数委托书 →', false, 'primary')}</section>`;
  }
  function missionView() {
    return DaoanRitual.mission({ label: '卷五勘数委托书', left: `<div class="msKicker">暮馆勘数令 · 个人调查</div><h2 class="msTitle">数字能说明什么？</h2><p>调查虚构教学区域2022—2024年的事故记录。提出一条可检验的判断，核对口径，制作证据图，写出有边界的结论。</p><p class="demo">演示数据·非真实事故统计</p><p>当前四表为内部构造，21张真实原表尚待提供。本卷不要求编程。</p>`, right: `<h3>本卷行路</h3><ol><li>烧香五分钟，封存独立初判</li><li>检索原表，留下至少两项摘录</li><li>保存两张图，联卷与同比取证</li><li>归案、自评、附卷并正式呈卷</li></ol><p>不即时判对错。呈卷后开放参考，完整提交即解锁卷六；正式量表待补。</p>${s.submission ? btn('review', '已呈卷 · 返回回顾 →', false, 'primary') : btn('claim', '领命 · 落笔初判 →', false, 'primary')}` });
  }
  function initialView() {
    const sealed = !!s.initialSeal, initial = sealed ? s.initialSeal.answers : s.initial;
    const t = remaining();
    return `<div class="time"><strong id="timer">${s.started ? fmt(t) : '05:00'}</strong><span class="jinQuietBadge"><span class="jinMiniSeal">${sealed ? '封' : '禁'}</span><span id="timerLabel" class="jinQuietText">${sealed ? '原始初判已封存' : '禁字诀 · AI 暂退'}</span></span></div><section class="quiet"><header class="sitHeader"><div class="sitCountryTag">落笔初判 · 个人独立静思</div><h2 class="sitTitle">${sealed ? '封签回看' : '听香静思'}</h2></header>${!s.started ? `<p class="sitPrelude">先不翻表，为未来的核验留下一条判断。<br>点炉后静思五分钟，写下判断、理由与所需证据。<br>封存之后再开放老猴子。</p>${btn('light', '点炉入定 · 开始300秒 →', false, 'primary')}` : `<div class="sitForm">${['claim', 'reason', 'need'].map((k, i) => `<label class="sitQ"><span class="sitQLabel">${['一 · 你想检验的事故数据判断是什么？', '二 · 你目前为何这样判断？', '三 · 需要什么证据才能检验？'][i]}</span><textarea class="sitInkField" aria-label="${['初始判断', '初判理由', '所需证据'][i]}" data-field="${k}" data-group="initial" rows="2" maxlength="5000" ${sealed ? 'readonly' : ''}>${esc(initial[k])}</textarea></label>`).join('')}<div class="sitActionRow">${sealed ? btn('to2', '初判已封 · 开卷核数 →', false, 'primary') : btn('seal', '香尽可封签 · ' + fmt(t), t > 0, 'primary')}</div><p class="small">计时足300秒且三项完整后封存；原始初判永久保留。开启行囊会暂停计时。</p></div>`}</section>`;
  }
  function fmt(n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }
  function tableHtml(t, interactive = false) {
    return `<div class="table-scroll" tabindex="0" aria-label="${esc(t.title)}原表局部阅读区"><table style="font-size:${15 * zoom}px"><caption>${esc(t.id + ' · ' + t.title)}<span>${esc(pack.label + ' · ' + pack.version + ' · 表内可滚动')}</span></caption><thead><tr><th scope="col">${esc(t.dimension)}</th>${t.years.map(y => `<th scope="colgroup" colspan="${t.metrics.length}">${y}年</th>`).join('')}</tr><tr><th>类别</th>${t.years.map(() => t.metrics.map(m => `<th scope="col">${esc(pack.metrics[m].label)}<small>（${pack.metrics[m].unit}）</small></th>`).join('')).join('')}</tr></thead><tbody>${t.rows.map((r, ri) => `<tr><th scope="row">${esc(r.category)}</th>${t.years.map(y => t.metrics.map(m => `<td id="${t.id}-${ri}-${y}-${m}">${interactive ? `<button class="cell ${selectedCell?.table === t.id && selectedCell?.row === ri && selectedCell?.year === y && selectedCell?.metric === m ? 'chosen' : ''}" data-cell="${t.id}|${ri}|${y}|${m}" aria-label="${esc(`${t.id} ${r.category} ${y}年 ${pack.metrics[m].label} ${shown(r.values[y][m])}`)}">${shown(r.values[y][m])}</button>` : shown(r.values[y][m])}</td>`).join('')).join('')}</tr>`).join('')}</tbody></table></div><p class="source">范围：${esc(t.scope)} · 粒度：${esc(t.grain)}<br>来源：${esc(t.source)}<br>注：${esc(t.note)}</p>`;
  }
  function evidenceView() {
    const t = table(activeTable);
    return `<section class="chapter"><header><p class="eyebrow">二 · 开卷核数</p><h2>卷柜寻证</h2><p>按维度找表，点选数值，连同统计口径摘入个人证据簿。</p></header><div class="archive-grid"><nav class="cabinet" aria-label="档案卷柜"><label>检索现有材料<input id="search" type="search" value="${esc(filter)}" placeholder="表名、天气、道路…"></label><div id="tableList">${tableList()}</div><p class="small">共四份演示表；正式21表尚未到馆。</p></nav><article class="reading"><div class="row"><h3>${esc(t.title)}</h3><span>${btn('zoomOut', '缩小')}${btn('zoomIn', '放大')}</span></div>${tableHtml(t, true)}<div class="excerpt"><p id="cellInfo">${selectedCell ? esc(citation(selectedCell)) : '点选原表中的一个数值（含零或缺失标记）'}</p><label>我的口径备注<input id="excerptNote" maxlength="1000" placeholder="记录对象、范围或需核查的注释"></label>${btn('excerpt', '摘录入证据簿', !!s.submission)}</div></article><aside class="evidence-book"><h3>个人证据簿 · ${s.evidence.length}</h3><div class="local-scroll">${s.evidence.map((e, i) => `<article><button data-trace="${i}">${esc(citation(e))}</button><p>${esc(e.note)}</p>${!s.submission ? btn('removeEvidence-' + i, '撤回此条') : ''}</article>`).join('') || '<p>摘录保留表号、版本与单元格位置，可随时回溯。</p>'}</div></aside></div><div class="action-row"><span class="small">至少两项摘录 · 已留 ${s.evidence.length} 项</span>${btn('to3', '核数留痕 · 落图见势 →', s.evidence.length < 2, 'primary')}</div></section>`;
  }
  function tableList() { return tables().filter(t => `${t.title}${t.dimension}${t.id}`.includes(filter)).map(t => `<button class="shelf ${activeTable === t.id ? 'selected' : ''}" data-table="${t.id}"><small>${t.id} · ${t.dimension}</small><strong>${t.title}</strong><span>${t.years[0]}—${t.years.at(-1)} · ${t.rows.length}类</span></button>`).join('') || '<p>没有匹配的现有原表。</p>'; }
  function citation(e) { const t = table(e.table), r = t.rows[e.row]; return `${e.table} / ${pack.version} / ${r.category} / ${e.year}年 / ${pack.metrics[e.metric].label} ${shown(e.value)}${pack.metrics[e.metric].unit}`; }
  function chartSvg(c) {
    const d = db.series(c), vals = d.values, max = Math.max(1, ...vals.filter(v => v.value !== null).map(v => v.value));
    const width = 800, height = 350, left = 58, top = 36, right = 20, bottom = 80, plotW = width - left - right, plotH = height - top - bottom, band = plotW / Math.max(1, vals.length);
    const color = ['#e7c68c', '#a4b9b2', '#bda5a0'];
    const x = i => left + band * (i + .5), y = v => top + plotH - v / max * plotH;
    let mark = '';
    if (c.type === 'line') {
      const cats = [...new Set(vals.map(v => v.category))];
      cats.forEach((cat, ci) => {
        let points = [];
        vals.forEach((v, i) => { if (v.category !== cat) return; if (v.value === null) { if (points.length) mark += `<polyline points="${points.join(' ')}" fill="none" stroke="${color[ci % 3]}" stroke-width="2"/>`; points = []; } else points.push(`${x(i)},${y(v.value)}`); });
        if (points.length) mark += `<polyline points="${points.join(' ')}" fill="none" stroke="${color[ci % 3]}" stroke-width="2"/>`;
      });
    }
    mark += vals.map((v, i) => `${v.value === null ? '' : c.type === 'bar' ? `<rect x="${x(i) - band * .28}" y="${y(v.value)}" width="${band * .56}" height="${plotH - (y(v.value) - top)}" fill="${color[table(c.table).rows.findIndex(r => r.category === v.category) % 3]}" opacity=".85"/>` : `<circle cx="${x(i)}" cy="${y(v.value)}" r="4" fill="${color[table(c.table).rows.findIndex(r => r.category === v.category) % 3]}"/>`}<text x="${x(i)}" y="${v.value === null ? top + plotH / 2 : Math.max(18, y(v.value) - 7)}" text-anchor="middle" font-size="13">${shown(v.value)}</text><text x="${x(i)}" y="${height - 56}" text-anchor="middle" font-size="11">${v.year}</text><text x="${x(i)}" y="${height - 39}" text-anchor="middle" font-size="11">${esc(v.category)}</text>`).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(c.title || '个人证据图')}" style="background:#111b1b;color:#f2e5cd;font-family:sans-serif"><title>${esc(c.title || '个人证据图')}</title><g fill="currentColor"><text x="${left}" y="18" font-size="13">${esc(pack.metrics[c.metric].label)}（${d.unit}）${c.measure === 'share' ? ' · 分母为同表同年全部类别合计' : ''}</text>${[0, .5, 1].map(r => `<path d="M${left} ${y(max * r)}H${width - right}" stroke="#bca16d" opacity=".25"/><text x="${left - 8}" y="${y(max * r) + 4}" text-anchor="end" font-size="11">${shown(max * r)}</text>`).join('')}${mark}<text x="${width - right}" y="${height - 13}" font-size="11" text-anchor="end">年份 / 类别 · ${esc(d.table.id)} ${pack.version} · 演示数据·非真实事故统计</text></g></svg>`;
  }
  function chartView() {
    const t = table(chart.table), d = db.series(chart);
    return `<section class="chapter"><header><p class="eyebrow">三 · 落图见势</p><h2>亲手勘数成图</h2><p>选择原表、年份、类别与指标。图形按你的选择计算，不附标准结论。</p></header><div class="chart-grid"><aside class="controls">${select('table', '制图原表', tables().map(t => [t.id, `${t.id} ${t.title}`]), chart.table)}<div class="pair">${select('year', '年份', [['*', '全部年份'], ...t.years.map(y => [y, y + '年'])], chart.year)}${select('category', '类别', [['*', '全部类别'], ...t.rows.map(r => [r.category, r.category])], chart.category)}</div><div class="pair">${select('metric', '统计指标', t.metrics.map(m => [m, pack.metrics[m].label]), chart.metric)}${select('measure', '表达量', [['count', '数量'], ['share', '同表年内构成比']], chart.measure)}</div>${select('type', '图形', [['bar', '柱形图'], ['line', '折线图']], chart.type)}<label>图表标题<input data-chart="title" value="${esc(chart.title)}" maxlength="100" aria-label="图表标题"></label>${field('chartObservation', '我对这张图的观察', '', 2)}${btn('saveChart', '保存这张个人证据图', !!s.submission, 'primary')}</aside><article class="chart-desk"><h3 id="chartTitle">${esc(chart.title || '未命名证据图')}</h3><div id="chartPreview">${chartSvg(chart)}</div><p class="legend">图例：${(chart.category === '*' ? t.rows : t.rows.filter(r => r.category === chart.category)).map(r => esc(r.category)).join(' / ')} · “—”表示缺失，折线在缺失处断开</p><p class="source">来源：${esc(t.source)} · ${esc(t.scope)}<br>所绘数值：${d.values.map(v => `${esc(v.label)} ${shown(v.value)}${d.unit}`).join('；')}</p><div class="saved-charts"><h3>已入卷 ${s.charts.length} 张</h3>${s.charts.map((c, i) => `<button data-chart-open="${i}">${esc(c.config.title)} · ${c.data.values.length}项 ${!s.submission ? `<span data-delete-chart="${i}" aria-label="撤回图${i + 1}">［撤回］</span>` : ''}</button>`).join('')}</div></article></div><div class="action-row">${btn('back2', '← 回看原表')}<span class="small">至少保存两张个人证据图</span>${btn('to4', '两图入卷 · 联卷追因 →', s.charts.length < 2, 'primary')}</div></section>`;
  }
  function comparisonResult() { const t = table(compare.a), r = t.rows.find(r => r.category === compare.category) || t.rows[0], y = Number(compare.year), prev = r.values[y - 1]?.[compare.metric] ?? null, curr = r.values[y]?.[compare.metric] ?? null; return { table: t.id, category: r.category, metric: compare.metric, year: y, previousYear: y - 1, previous: prev, current: curr, ...db.yoy(prev, curr), unit: pack.metrics[compare.metric].unit, packageVersion: pack.version }; }
  function compareView() {
    const a = table(compare.a), b = table(compare.b), r = comparisonResult();
    return `<section class="chapter"><header><p class="eyebrow">四 · 联卷追因</p><h2>两卷并置，证据成链</h2></header><div class="compare-tools">${select('a', '并置原表甲', tables().map(t => [t.id, t.title]), compare.a, 'compare')}${select('b', '并置原表乙', tables().map(t => [t.id, t.title]), compare.b, 'compare')}${select('category', '甲表同比类别', a.rows.map(r => [r.category, r.category]), compare.category, 'compare')}${select('metric', '同比指标', a.metrics.map(m => [m, pack.metrics[m].label]), compare.metric, 'compare')}${select('year', '同比本期', a.years.slice(1).map(y => [y, `${y}比${y - 1}年`]), compare.year, 'compare')}</div><div class="compare-grid"><div class="two-tables"><article>${tableHtml(a)}</article><article>${tableHtml(b)}</article><div class="calculation"><strong>${r.previousYear}年 ${shown(r.previous)}${r.unit} → ${r.year}年 ${shown(r.current)}${r.unit}</strong><p>同比：${esc(r.text)}</p><p class="small">（本期－上期）÷上期×100% · 同对象、范围和单位；上期0或缺失不生成百分比。</p></div></div><article class="chain-writing">${field('observation', '观察 · 你看到了什么？')}${field('explanation', '可能解释 · 还可能有哪些解释？')}${field('limitation', '局限 · 当前材料不能支持什么？')}${field('further', '待补证据 · 下一步核查什么？')}<p class="small">当前两表均为边际汇总。并置不生成天气×车辆等联合数据，不定位事故黑点。</p>${btn('saveChain', '封存这组跨表与同比记录', !!s.submission, 'primary')}<p class="small">${s.chain ? '已留一组证据链；继续前会保留当前记录。' : '请主动选择两份不同原表并记录四项说明。'}</p></article></div><div class="action-row">${btn('back3', '← 回看证据图')}${btn('to5', '联卷已记 · 归案立论 →', !s.chain, 'primary')}</div></section>`;
  }
  function conclusionView() {
    return `<section class="chapter"><header><p class="eyebrow">五 · 归案立论</p><h2>回看那一笔初判</h2></header><div class="conclusion-grid"><article class="sealed-note"><span class="seal-mark">原判<br>封存</span><h3>最初的判断</h3><p>${esc(s.initialSeal.answers.claim)}</p><h3>当时的理由</h3><p>${esc(s.initialSeal.answers.reason)}</p><h3>所需证据</h3><p>${esc(s.initialSeal.answers.need)}</p><p class="small">${new Date(s.initialSeal.at).toLocaleString()} · 足时300秒 · 封存后不可覆盖</p></article><article>${select('decision', '我对初判的处理', [['', '请选择'], ['保留', '保留'], ['修正', '修正'], ['暂缓', '暂缓']], s.notes.decision, 'notes')}${field('decisionReason', '处理理由', '', 2)}${field('conclusion', '个人调查结论', '将判断连回表号、图与数值，写清适用条件。', 4)}${field('suggestion', '建议与后续核查', '', 3)}<div class="action-row">${btn('to6', '归案留论 · 自评呈卷 →', false, 'primary')}</div></article></div></section>`;
  }
  function summary() { return `<h3>个人调查摘要</h3><p>${esc(s.notes.conclusion)}</p><p>初判处理：${esc(s.notes.decision)} · ${esc(s.notes.decisionReason)}</p><p>建议：${esc(s.notes.suggestion)}</p><p>${s.evidence.length}项可追溯摘录 · ${s.charts.length}张证据图 · 一组跨表与同比</p><div class="mini-charts">${s.charts.map(c => `<figure><figcaption>${esc(c.config.title)}</figcaption>${c.svg}<p>${esc(c.observation)}</p></figure>`).join('')}</div>${btn('back5', '回看归案与原判')}${btn('export', '导出调查卷 HTML')}`; }
  function submissionView() {
    return `<section class="chapter submission"><header><p class="eyebrow">六 · 自评呈卷</p><h2>钤印个人调查卷</h2></header><div class="submit-grid"><article class="submission-summary local-scroll">${summary()}</article><article class="submit-form">${field('summary', '调查总结', '用自己的话概括最重要的发现与边界。', 2)}<label>自评记录 · 正式量表待补<select data-notes="selfRating" aria-label="自评记录" ${s.submission ? 'disabled' : ''}><option value="">请选择</option>${options([['尚需补证', '尚需补证'], ['基本完成', '基本完成'], ['证据较充分', '证据较充分']], s.notes.selfRating)}</select></label>${field('reflection', '自评反思 · 哪一步改变了你的认识？', '', 2)}<div class="attachment"><span>报告附件 · 与平台支持格式一致</span><label class="file-button">上传报告<input id="attachment" type="file" ${s.submission ? 'disabled' : ''} accept=".doc,.docx,.pdf,.txt,.md,.png,.jpg,.jpeg"></label>${btn('generateAttachment', '以当前调查生成TXT附卷', !!s.submission)}<p id="attachmentInfo" class="small">${s.attachment ? esc(s.attachment.name) + ' · ' + s.attachment.size + '字节 · 已存本机' : '可上传报告，或将当前调查卷生成可下载的TXT附件（≤4MB）。'}</p>${s.attachment ? btn('downloadAttachment', '下载已附报告') : ''}</div><p class="small">自评20%＋双师60%＋AI20%。正式量表待补，全部分值待评；AI评分不可手填。完整呈卷即解锁卷六。</p>${s.submission ? btn('review', '已呈卷 · 返回回顾 →', false, 'primary') : btn('submit', '钤印正式呈卷 →', false, 'primary seal-submit')}</article></div></section>`;
  }
  async function loadReference() { if (reference) return; try { const r = await fetch('reference.json'); if (!r.ok) throw Error(); reference = await r.json(); if (s.step === 7) render(); } catch (_) { note('参考卷暂未载入，可稍后重试。'); } }
  function endingView() {
    const sub = s.submission;
    if (!sub) return '<p>呈卷后开放。</p>';
    return `<section class="chapter ending"><header><p class="eyebrow">终 · 鉴往知来 · 根器「身本忧」</p><h2>据证立言，知所未明</h2><p>个人卷已封存 · 卷六已解锁 · 成绩待评</p></header><nav class="end-tabs">${[['answer', '原答与参考'], ['work', '个人调查卷'], ['trace', '修习留痕']].map(([id, title]) => `<button data-tab="${id}" aria-pressed="${endTab === id}">${title}</button>`).join('')}</nav><article class="end-body local-scroll" tabindex="0" aria-label="原答与参考局部阅读区">${endTab === 'answer' ? `<div class="answer-grid"><section><h3>学生原答 · 不可变快照</h3><h4>初判</h4><p>${esc(sub.initialSeal.answers.claim)}</p><p>初判理由：${esc(sub.initialSeal.answers.reason)}</p><p>所需证据：${esc(sub.initialSeal.answers.need)}</p><h4>归案</h4><p>${esc(sub.notes.decision)} · ${esc(sub.notes.decisionReason)}</p><p>${esc(sub.notes.conclusion)}</p><h4>跨表论证</h4><p>${esc(sub.chain.observation)}</p><p>${esc(sub.chain.explanation)}</p><p>${esc(sub.chain.limitation)}</p></section><section><h3>参考解析 · 条件与多种解释</h3>${reference ? reference.paragraphs.map(p => `<p>${esc(p)}</p>`).join('') : '<p>正在开启呈卷后参考卷…</p>'}</section></div>` : endTab === 'work' ? summary() : `<h3>修习留痕</h3><p>足时300秒 · 原始初判封存于 ${new Date(sub.initialSeal.at).toLocaleString()}</p><p>呈卷于 ${new Date(sub.at).toLocaleString()} · 数据包 ${esc(sub.packageVersion)}</p><p>自评20%：已封存记录，分数待正式量表；双师60%：待评；AI20%：待真实服务与量表。总分待评，缺项不当0。</p>${sub.log.map(e => `<p class="small">${new Date(e.at).toLocaleTimeString()} · ${esc(e.event)}</p>`).join('')}<p>演示数据与本机存档用于玩法验证。21张正式原表、真实DeepSeek、服务端计时与跨设备同步尚待接入。</p>`}</article><div class="action-row">${btn('exportJson', '导出不可变卷宗 JSON')}${host.isPreview() ? btn('newPreview', '另开教师预览') : ''}${btn('nextChapter', '启程卷六 · 审患护安 →', false, 'primary')}</div></section>`;
  }
  function render() {
    document.body.classList.toggle('sit', s.step === 1);
    document.body.classList.toggle('low', parent.state?.settings?.inkMotion === false || matchMedia('(prefers-reduced-motion: reduce)').matches);
    $('#scene').style.backgroundImage = `url('${s.step === 1 ? '../ch1-guanlan/assets/snow.jpg' : 'assets/archive-dusk.png'}')`;
    document.body.dataset.step = s.step;
    $('main').innerHTML = [intro, initialView, evidenceView, chartView, compareView, conclusionView, submissionView, endingView][s.step]();
    header(); renderMonkey(); if (s.step === 7) loadReference();
  }
  function renderMonkey() {
    const ai = host.ai.getState();
    $('#monkeyDock').innerHTML = `<button id="monkeyFab" class="monkey-fab" type="button" aria-label="老猴子 · ${ai.unlocked ? '方法问答' : '禁字封禁'}"><img src="../ch1-guanlan/assets/old-monkey-avatar.jpg" alt="老猴子"><span>${ai.unlocked ? '请教方法' : '禁字 · 暂退'}</span></button>`;
    $('#monkeyFab').onclick = () => { if (!ai.unlocked) note(ai.reason); else parent.DaoanChapterPack.openTool('faqi'); };
  }
  function requireFields(obj, keys) { const missing = keys.filter(k => !String(obj[k] || '').trim()); if (missing.length) { note('请补齐本幕尚未填写的项目。这里只检查完整性，不评判内容。'); document.querySelector(`[data-field="${missing[0]}"]`)?.focus(); return false; } return true; }
  function saveChart() {
    if (!chart.title.trim() || !s.notes.chartObservation?.trim()) return note('请填写图表标题与自己的观察。');
    const d = db.series(chart);
    s.charts.push({ id: 'chart-' + Date.now(), config: { ...chart }, data: structuredClone(d), svg: chartSvg(chart), observation: s.notes.chartObservation, at: Date.now(), packageVersion: pack.version, source: d.table.source });
    log('保存证据图：' + chart.title); if (save()) { stamp(); render(); note('证据图已记录。'); }
  }
  function saveChain() {
    if (compare.a === compare.b) { note('请选择两份不同原表并置。'); return false; }
    if (!requireFields(s.notes, ['observation', 'explanation', 'limitation', 'further'])) return false;
    s.chain = { tableA: compare.a, tableB: compare.b, comparison: comparisonResult(), ...Object.fromEntries(['observation', 'explanation', 'limitation', 'further'].map(k => [k, s.notes[k]])), at: Date.now(), packageVersion: pack.version };
    log('记录跨表与同比证据链'); if (!save()) return false; render(); note('证据链已记录。'); return true;
  }
  function reportText() { return [pack.label, '个人调查卷 · ' + host.owner().name, '数据包：' + pack.version, '初判：' + s.initialSeal.answers.claim, '初判理由：' + s.initialSeal.answers.reason, '所需证据：' + s.initialSeal.answers.need, '处理：' + s.notes.decision + '；' + s.notes.decisionReason, '结论：' + s.notes.conclusion, '建议：' + s.notes.suggestion, '总结：' + (s.notes.summary || ''), ...s.evidence.map(e => citation(e) + '；' + e.note + '；来源：' + table(e.table).source), ...s.charts.map(c => c.config.title + '：' + c.data.values.map(v => v.label + ' ' + shown(v.value) + c.data.unit).join('；') + '；观察：' + c.observation), '证据链：' + JSON.stringify(s.chain), '自评：' + (s.notes.selfRating || '') + '；' + (s.notes.reflection || ''), '自评20%＋双师60%＋AI20%；正式量表待补，分数待评。'].join('\n\n'); }
  function download(name, data, type) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type })); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); }
  function exportHtml() {
    const source = s.submission || s;
    const html = `<!doctype html><html lang="zh"><meta charset="utf-8"><title>个人调查卷</title><style>body{max-width:1000px;margin:40px auto;padding:20px;font:16px/1.8 serif}svg{width:100%}pre{white-space:pre-wrap}figure{break-inside:avoid}</style><h1>鉴往知来 · 个人调查卷</h1><p>${pack.label} · ${pack.version}</p><pre>${esc(s.initialSeal ? reportText() : JSON.stringify(source, null, 2))}</pre>${(source.charts || []).map(c => `<figure><h2>${esc(c.config.title)}</h2>${c.svg}<p>${esc(c.observation)}</p><p>来源：${esc(c.source)} · ${esc(c.packageVersion)}</p></figure>`).join('')}<h2>可追溯引用</h2>${(source.evidence || []).map(e => `<p>${esc(citation(e))}<br>${esc(table(e.table).scope + '；' + table(e.table).note)}</p>`).join('')}`;
    download('鉴往知来-个人调查卷.html', html, 'text/html;charset=utf-8');
  }
  async function makeAttachment(file) {
    if (s.submission) return;
    if (file.size > 4 * 1024 * 1024 || !/\.(docx?|pdf|txt|md|png|jpe?g)$/i.test(file.name)) return note('请选平台支持的报告格式，大小不超过4MB。');
    const data = await file.arrayBuffer(), hash = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(data); let binary = ''; for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    s.attachment = { name: file.name, size: file.size, type: file.type || 'application/octet-stream', sha256: [...new Uint8Array(hash)].map(v => v.toString(16).padStart(2, '0')).join(''), contentBase64: btoa(binary), at: Date.now() };
    log('报告附卷：' + file.name); if (save()) render();
  }
  function submit() {
    if (s.submission) return;
    if (!s.initialSeal || s.evidence.length < 2 || s.charts.length < 2 || !s.chain || !s.attachment || !requireFields(s.notes, ['decision', 'decisionReason', 'conclusion', 'suggestion', 'summary', 'selfRating', 'reflection'])) return note('请补齐静思、摘录、两图、证据链、结论、自评与报告附件。');
    const snapshot = structuredClone({ at: Date.now(), schemaVersion: 1, packageVersion: pack.version, packageSnapshot: pack, dataBoundary: pack.label, owner: host.owner(), initialSeal: s.initialSeal, evidence: s.evidence, charts: s.charts, chain: s.chain, notes: s.notes, attachment: s.attachment, aiChat: s.aiChat, log: s.log, scores: { self: null, dualTeacher: null, ai: null, total: null, weights: [20, 60, 20], rubricPending: true } });
    s.submission = snapshot; s.reached = 7; s.step = 7;
    if (save()) { stamp(); render(); } else { s.submission = null; s.step = 6; }
  }
  document.addEventListener('input', e => {
    if (e.target.id === 'search') { filter = e.target.value; $('#tableList').innerHTML = tableList(); return; }
    const key = e.target.dataset.field;
    if (key && !s.submission && !(e.target.dataset.group === 'initial' && s.initialSeal)) { s[e.target.dataset.group][key] = e.target.value; save(); }
    if (e.target.dataset.chart === 'title' && !s.submission) { chart.title = e.target.value; $('#chartTitle').textContent = chart.title || '未命名证据图'; save(); }
  });
  document.addEventListener('change', e => {
    if (s.submission) return;
    if (e.target.id === 'attachment') { if (e.target.files[0]) makeAttachment(e.target.files[0]); return; }
    for (const group of ['chart', 'compare', 'notes']) {
      const key = e.target.dataset[group]; if (!key) continue;
      const target = group === 'chart' ? chart : group === 'compare' ? compare : s.notes; target[key] = e.target.value;
      if (group === 'chart' && key === 'table') { chart.category = '*'; chart.metric = table(chart.table).metrics[0]; chart.year = '*'; }
      if (group === 'compare' && key === 'a') { compare.category = table(compare.a).rows[0].category; compare.metric = table(compare.a).metrics[0]; compare.year = String(table(compare.a).years.at(-1)); }
      if (save() && group !== 'notes') render();
    }
  });
  document.addEventListener('click', e => {
    const trace = e.target.closest('[data-trace]'); if (trace) { const v = s.evidence[Number(trace.dataset.trace)]; activeTable = v.table; selectedCell = { ...v }; render(); document.getElementById(`${v.table}-${v.row}-${v.year}-${v.metric}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
    const cell = e.target.closest('[data-cell]'); if (cell && !s.submission) { const [id, ri, year, metric] = cell.dataset.cell.split('|'); selectedCell = { table: id, row: Number(ri), year: Number(year), metric, value: table(id).rows[ri].values[year][metric] }; document.querySelectorAll('.cell.chosen').forEach(e => e.classList.remove('chosen')); cell.classList.add('chosen'); $('#cellInfo').textContent = citation(selectedCell); return; }
    const shelf = e.target.closest('[data-table]'); if (shelf) { activeTable = shelf.dataset.table; render(); return; }
    const tab = e.target.closest('[data-tab]'); if (tab) { endTab = tab.dataset.tab; render(); return; }
    const del = e.target.closest('[data-delete-chart]'); if (del && !s.submission) { s.charts.splice(Number(del.dataset.deleteChart), 1); save(); render(); return; }
    const open = e.target.closest('[data-chart-open]'); if (open) { const c = s.charts[Number(open.dataset.chartOpen)]; chart = { ...c.config }; if (!s.submission) s.notes.chartObservation = c.observation; render(); return; }
    const action = e.target.closest('[data-action]')?.dataset.action; if (!action) return;
    if (action === 'export') return exportHtml();
    if (action === 'exportJson') return download('鉴往知来-呈卷快照.json', JSON.stringify(s.submission, null, 2), 'application/json');
    if (action === 'nextChapter') return host.nextChapter();
    if (action === 'newPreview') return host.newPreview();
    if (action === 'review' && s.submission) return go(7);
    if (action === 'mission') { mission = true; render(); return; }
    if (action === 'downloadAttachment' && s.attachment) return download(s.attachment.name, Uint8Array.from(atob(s.attachment.contentBase64), c => c.charCodeAt(0)), s.attachment.type);
    if (/^back[235]$/.test(action)) return go(Number(action.at(-1)));
    if (s.submission && /^to[2-6]$/.test(action)) return go(Number(action.at(-1)));
    if (s.submission && !['zoomIn', 'zoomOut'].includes(action)) return;
    if (action === 'claim') { s.claimed = Date.now(); advance(1); }
    if (action === 'light' && !s.started) { s.started = Date.now(); resumeTimer(); log('点炉入定 · 300秒无AI'); if (save()) render(); }
    if (action === 'seal') { if (remaining() > 0) return note('香尚未尽。'); if (!requireFields(s.initial, ['claim', 'reason', 'need'])) return; checkpoint(); s.initialSeal = { at: Date.now(), durationMs: 300000, answers: structuredClone(s.initial) }; log('初判封存'); advance(2); }
    if (action === 'to2') advance(2);
    if (action === 'zoomIn' || action === 'zoomOut') { zoom = Math.min(1.6, Math.max(.8, zoom + (action === 'zoomIn' ? .1 : -.1))); render(); }
    if (action === 'excerpt') { if (!selectedCell) return note('先点选原表中的单元格。'); const n = $('#excerptNote').value.trim(); if (!n) return note('请记一句自己的口径备注。'); s.evidence.push({ ...selectedCell, note: n, packageVersion: pack.version, scope: table(selectedCell.table).scope, source: table(selectedCell.table).source, at: Date.now() }); log('摘录：' + citation(selectedCell)); if (save()) { stamp(); render(); } }
    if (action.startsWith('removeEvidence-')) { s.evidence.splice(Number(action.split('-')[1]), 1); save(); render(); }
    if (action === 'to3' && s.evidence.length >= 2) advance(3);
    if (action === 'saveChart') saveChart();
    if (action === 'to4' && s.charts.length >= 2) advance(4);
    if (action === 'saveChain') saveChain();
    if (action === 'to5' && saveChain()) advance(5);
    if (action === 'to6' && requireFields(s.notes, ['decision', 'decisionReason', 'conclusion', 'suggestion'])) advance(6);
    if (action === 'generateAttachment') makeAttachment(new File([reportText()], '鉴往知来-个人报告.txt', { type: 'text/plain;charset=utf-8' }));
    if (action === 'downloadAttachment' && s.attachment) download(s.attachment.name, Uint8Array.from(atob(s.attachment.contentBase64), c => c.charCodeAt(0)), s.attachment.type);
    if (action === 'submit') submit();
  });
  function pause(value) {
    document.body.classList.toggle('low', parent.state?.settings?.inkMotion === false || matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (paused === !!value) return;
    checkpoint(); paused = !!value; document.documentElement.classList.toggle('pack-paused', paused); resumeTimer(); save();
  }
  window.JianwangStage = { go, pause, syncAi: renderMonkey, conflict: () => { stale = true; $('#saveStatus').textContent = '其他标签已有更新 · 请刷新'; }, applyAi: messages => { s.aiChat = messages; return save(); } };
  addEventListener('pagehide', () => { checkpoint(); save(); });
  setInterval(() => {
    if (s.step !== 1 || !s.started || s.initialSeal || paused) return;
    const t = remaining(); if ($('#timer')) $('#timer').textContent = fmt(t);
    const b = $('[data-action="seal"]'); if (b) { b.disabled = t > 0; b.textContent = t > 0 ? '香尽可封签 · ' + fmt(t) : '封存原始初判 · 开卷核数 →'; }
    if ($('#timerLabel')) $('#timerLabel').textContent = t ? '禁字诀 · AI 暂退' : '香尽待封签 · 禁字仍封';
  }, 250);
  // Reuse the precise three original hand-painted ember coordinates from Guanlan FX.
  const canvas = $('#fxCanvas'), ctx = canvas.getContext('2d');
  let animation;
  function drawEmbers(now) {
    animation = requestAnimationFrame(drawEmbers);
    if (paused || s.step !== 1 || document.body.classList.contains('low')) return;
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2); if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    ctx.clearRect(0, 0, w, h);
    const r = $('#scene').getBoundingClientRect();
    if (s.started && remaining() === 0) return;
    [[.21083, .52763], [.21980, .52657], [.23056, .53082]].forEach(([u, v], i) => { const x = r.x + r.width * u, y = r.y + r.height * v, glow = ctx.createRadialGradient(x, y, 0, x, y, 4); glow.addColorStop(0, `rgba(255,196,118,${.45 + Math.sin(now * .0042 + i * 2.15) * .12})`); glow.addColorStop(1, 'rgba(218,52,18,0)'); ctx.fillStyle = glow; ctx.fillRect(x - 4, y - 4, 8, 8); });
  }
  checkpoint(); resumeTimer(); render(); animation = requestAnimationFrame(drawEmbers);
})();
