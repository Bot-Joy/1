/* A complete individual inquiry. Stage writes only through the authenticated host. */
(() => {
  'use strict';
  const host = parent.DaoanCh5, db = JianwangData, inquiry = JianwangInquiry;
  const names = ['序 · 暮馆受命', '一 · 落笔初判', '二 · 开卷核数', '三 · 落图见势', '四 · 联卷追因', '五 · 归案立论', '六 · 自评呈卷', '终 · 鉴往知来'];
  const $ = s => document.querySelector(s);
  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const raw = host.loadForStage();
  if (raw.packageSnapshot) db.usePackage(raw.packageSnapshot);
  const pack = db.pack;
  let s = raw.schemaVersion === 1 ? raw : { schemaVersion: 1, revision: 0, packageVersion: pack.version, step: 0, reached: 0, initial: {}, evidence: [], charts: [], notes: {}, aiChat: [], log: [], timer: { elapsed: 0, since: null } };
  s.packageSnapshot ||= structuredClone(pack);
  let paused = false, stale = false, mission = false, selectedCell = null, filter = '', zoom = 1, activeTable = 'D01', endTab = 'answer', reference = null;
  let selectedChartId = null, summaryChartId = null, chartBoundFrom = '';
  let chart = { relation: '', table: 'D02', year: '*', category: '*', metric: 'accidents', measure: 'count', type: 'bar', title: '' };
  let compare = { a: 'D02', b: 'D03', category: '晴', bCategory: '城市道路', metric: 'accidents', year: '2024' };
  if (s.chartConfig) chart = { ...chart, ...s.chartConfig };
  if (s.compareConfig) compare = { ...compare, ...s.compareConfig };
  const tables = () => pack.tables;
  const table = id => tables().find(t => t.id === id) || tables()[0];
  const shown = v => v === null || v === undefined ? '—' : Number.isInteger(v) ? String(v) : Number(v).toFixed(2);
  const btn = (action, text, disabled = false, cls = '') => `<button type="button" data-action="${action}" class="${cls}" ${disabled ? 'disabled' : ''}>${text}</button>`;
  const options = (items, v) => items.map(([value, label]) => `<option value="${esc(value)}" ${String(v) === String(value) ? 'selected' : ''}>${esc(label)}</option>`).join('');
  function select(key, label, items, value, group = 'chart', disabled = !!s.submission) {
    return `<label>${label}<select data-${group}="${key}" aria-label="${label}" ${disabled ? 'disabled' : ''}>${options(items, value)}</select></label>`;
  }
  function field(key, label, placeholder = '', rows = 2, group = 'notes', readonly = !!s.submission, value = undefined) {
    return `<label class="${s.step === 1 ? 'sitQ' : ''}"><span class="sitQLabel">${label}</span><textarea class="${s.step === 1 ? 'sitInkField' : ''}" aria-label="${label}" data-field="${key}" data-group="${group}" maxlength="5000" rows="${rows}" placeholder="${placeholder}" ${readonly ? 'readonly' : ''}>${esc(value === undefined ? s[group]?.[key] : value)}</textarea></label>`;
  }
  function note(msg) { $('#notice').textContent = msg; $('#notice').classList.add('visible'); clearTimeout(note.t); note.t = setTimeout(() => $('#notice').classList.remove('visible'), 4000); }
  function updateSaveStatus(ok = true) {
    const el = $('#saveStatus');
    if (!el) return;
    if (!ok) { el.textContent = '未能保存 · 请先从作品菜单导出，再刷新'; return; }
    el.textContent = s.submission ? `已呈卷封存 · v${s.revision}` : `草稿已存 · v${s.revision}`;
  }
  function save() {
    if (stale) return false;
    s.revision++; s.savedAt = Date.now();
    if (!s.submission) { s.chartConfig = { ...chart }; s.compareConfig = { ...compare }; }
    const ok = host.persist(s);
    updateSaveStatus(ok);
    if (!ok) { stale = true; note('存档失败或已有其他标签更新。当前作答仍可导出，请刷新读取最新版本。'); }
    return ok;
  }
  function log(event) { s.log.push({ event, at: Date.now() }); }
  function elapsed() { return Math.min(300000, s.timer.elapsed + (s.timer.since ? Math.max(0, Date.now() - s.timer.since) : 0)); }
  function remaining() { return Math.max(0, Math.ceil((300000 - elapsed()) / 1000)); }
  function checkpoint() { if (s.timer.since) { s.timer.elapsed = elapsed(); s.timer.since = null; } }
  function resumeTimer() { if (!paused && s.step === 1 && s.started && !s.initialSeal && remaining()) s.timer.since = Date.now(); }
  function header() {
    host.receive({
      step: s.step,
      label: names[s.step],
      steps: names.map((label, i) => ({
        id: String(i),
        label,
        disabled: i > s.reached || (!!s.claimed && !s.initialSeal && i !== 1) || (i === 7 && !s.submission),
        done: i < s.reached
      }))
    });
  }
  function go(n) {
    if (n < 0 || n > s.reached || (!s.initialSeal && s.claimed && n !== 1) || (n === 7 && !s.submission)) return;
    checkpoint(); s.step = n; resumeTimer();
    if (s.submission) { render(); scrollTo(0, 0); return; }
    if (save()) { render(); scrollTo(0, 0); }
  }
  function advance(n) {
    checkpoint(); s.reached = Math.max(s.reached, n); s.step = n; resumeTimer(); log(names[n]);
    if (save()) { render(); scrollTo(0, 0); }
  }
  function stamp() { parent.DaoanSFX?.playConfirm?.(); }

  const question = '2022—2024年，这个虚构区域的事故数量和分类构成有哪些变化，哪些判断还需补证？';
  const tasks = [
    '',
    '依据题边问题与中性材料概览，独立静思300秒，写下含对象、年份、指标的待验判断、理由和所需证据；三项齐全后封存。',
    '选择能支持或质疑自己初判的至少两项数据，点选数值并说明取证用途与口径，摘入可回溯证据簿。',
    '先决定本图想比较哪种关系，再配置参数、命名并写个人观察；保存至少两张能检验初判的证据图。',
    '用甲乙两份不同原表交叉核验一条观察，并对甲表同一对象作相邻年同比；留下局部证据链。',
    '对照封存初判与左侧已有证据，说明保留、修正或暂缓的理由；在此整合一次正式结论与后续核查建议。',
    '核对自动汇总的正式结论、联卷与清晰大图，只补自评反思并确认报告附卷，成果齐备后正式呈卷。',
    '把自己的图、证据和同比算式与相关参考对读，保留不可变原答，准备进入卷六。'
  ];

  function materialOverview() {
    return `<div class="material-overview"><p><strong>调查范围：</strong>虚构教学区域全部已登记事故（2022—2024年）。</p><p><strong>四份演示原表：</strong>D01 年度事故总览（区域合计）、D02 天气分类汇总（晴/雨/雪）、D03 道路分类汇总（城市道路/公路）、D04 车辆类型汇总（小客车/货车）。</p><p><strong>可用指标：</strong>每表均含事故起数（起）、死亡人数（人）、受伤人数（人）；零值与缺失分别标记。</p><p class="small">边界提示：四表为同一总量的边际汇总，不含个案联合记录，也无交通量、行驶里程或人群暴露量。</p></div>`;
  }

  function citation(e, compact = false) {
    const t = table(e.table), r = t.rows[e.row] || t.rows[0];
    const m = pack.metrics[e.metric];
    return compact
      ? `${e.table} · ${r.category} · ${e.year}年 · ${m.label} ${shown(e.value)}${m.unit}`
      : `${e.table} / ${e.packageVersion || pack.version} / ${r.category} / ${e.year}年 / ${m.label} ${shown(e.value)}${m.unit}`;
  }

  function evidenceAccess() {
    const src = s.submission || s;
    const evList = src.evidence || [];
    const chList = src.charts || [];
    const chain = src.chain;
    return `<details class="inquiry-access"><summary>调查与证据 · ${evList.length}摘录 / ${chList.length}图 / ${chain ? 1 : 0}比较</summary><div class="inquiry-content"><section><h4>我的封存初判</h4><p>${esc(src.initialSeal?.answers?.claim || s.initial?.claim || '尚未封存初判')}</p><details class="sub-details"><summary>调查问题与中性材料概览</summary><p>${question}</p>${materialOverview()}</details></section><section><h4>已摘录证据（${evList.length}）</h4>${evList.map((e, i) => `<article class="mini-item"><button type="button" class="link-btn" data-trace="${i}">${esc(citation(e, true))}</button><p>${esc(e.note)}</p><div class="mini-actions">${!s.submission ? `<button type="button" data-use-evidence="${i}">用于制图</button><button type="button" data-compare-evidence="${i}">用作甲表</button>` : ''}${s.step === 5 && !s.submission ? `<button type="button" data-cite="evidence:${i}">引用入结论</button>` : ''}</div></article>`).join('') || '<p class="small">还没有摘录。</p>'}</section><section><h4>已保存证据图（${chList.length}）</h4>${chList.map((c, i) => `<article class="mini-item"><button type="button" class="link-btn" data-evidence-chart="${esc(c.id)}">图${i + 1} · ${esc(c.config.title)}</button><p>${esc(c.observation)}</p><div class="mini-actions"><button type="button" data-expand-chart="${esc(c.id)}">大图</button>${!s.submission ? `<button type="button" data-compare-chart="${esc(c.id)}">用作甲表</button>` : ''}${s.step === 5 && !s.submission ? `<button type="button" data-cite="chart:${i}">引用入结论</button>` : ''}</div></article>`).join('') || '<p class="small">还没有保存图。</p>'}</section><section><h4>当前联卷比较</h4>${chain ? `<p><strong>${esc(chain.tableA)} × ${esc(chain.tableB)}</strong> · ${esc(chain.comparison?.category)} · ${esc(chain.comparison?.text)}</p><p>${esc(chain.observation)}</p><p class="small">局限：${esc(chain.limitation)} · 待补：${esc(chain.further)}</p>${s.step === 5 && !s.submission ? '<div class="mini-actions"><button type="button" data-cite="chain">引用比较与算式</button><button type="button" data-action="carryFurther">带入待核查事项</button></div>' : ''}` : '<p class="small">尚未保存跨表证据链。</p>'}</section></div></details>`;
  }

  function taskAccess() {
    return `<div class="task-access">${s.step >= 2 ? evidenceAccess() : ''}<details class="route-access"><summary>全卷行路 · ${s.step + 1}/8幕</summary><nav aria-label="卷五全部八幕">${names.map((n, i) => {
      const disabled = i > s.reached || (!s.initialSeal && s.claimed && i !== 1) || (i === 7 && !s.submission);
      return `<button type="button" data-go="${i}" class="${i === s.step ? 'is-current' : i < s.reached ? 'is-done' : ''}" ${disabled ? 'disabled' : ''}><span>${n}</span><small>${i === s.step ? '当前' : disabled ? '未解锁' : '可回看'}</small></button>`;
    }).join('')}</nav></details>${s.submission ? '<span class="readonly-badge">已呈卷 · 只读回看</span>' : ''}</div>`;
  }

  function renderWorkMenu() {
    const wrap = $('#workMenuWrap');
    if (!wrap) return;
    wrap.innerHTML = `<details class="work-menu"><summary>作品与导出 ▴</summary><div class="work-menu-list">${btn('export', '导出调查卷 HTML')}${s.attachment ? btn('downloadAttachment', '下载已附报告') : ''}${s.submission ? btn('exportJson', '导出呈卷快照 JSON') : ''}</div></details>`;
  }

  const CHART_COLORS = ['#e7c68c', '#8fbab0', '#d19d94'];
  const LINE_DASHES = ['', '8 4', '3 3'];
  const LINE_CSS = ['solid', 'dashed', 'dotted'];

  function chartLegend(c) {
    const t = table(c.table);
    const rows = c.category === '*' ? t.rows : t.rows.filter(r => r.category === c.category);
    return `<p class="legend"><span class="legend-head">图例：</span>${rows.map(r => {
      const idx = Math.max(0, t.rows.indexOf(r)) % 3;
      const swatch = c.type === 'line'
        ? `<i class="swatch-line" style="border-top-color:${CHART_COLORS[idx]};border-top-style:${LINE_CSS[idx]}"></i>`
        : `<i class="swatch-bar" style="background:${CHART_COLORS[idx]}"></i>`;
      return `<span class="legend-item">${swatch}${esc(r.category)}</span>`;
    }).join('')}<span class="legend-note">· “—”为缺失，折线断开</span></p>`;
  }

  function dataReading(c, openByDefault = false) {
    const d = c.data || db.series(c.config || c);
    return `<details class="values-reading" ${openByDefault ? 'open' : ''}><summary>选用数值与来源 · ${d.values.length}项</summary><div class="table-scroll compact-table"><table><thead><tr><th>年份</th><th>类别</th><th>数值（${esc(d.unit)}）</th></tr></thead><tbody>${d.values.map(v => `<tr><td>${v.year}年</td><th scope="row">${esc(v.category)}</th><td>${shown(v.value)}</td></tr>`).join('')}</tbody></table></div><p class="source">${esc(d.table.id)} · ${esc(d.table.source)}<br>范围：${esc(d.table.scope)} · 粒度：${esc(d.table.grain)}<br>${esc(d.table.note)}</p></details>`;
  }

  function chartSvg(c) {
    const d = db.series(c), vals = d.values, max = Math.max(1, ...vals.filter(v => v.value !== null).map(v => v.value));
    const t = table(c.table);
    const width = Math.max(660, Math.min(820, 120 + vals.length * 78));
    const height = 384, left = 62, top = 74, right = 24, bottom = 84, plotW = width - left - right, plotH = height - top - bottom, band = plotW / Math.max(1, vals.length);
    const x = i => left + band * (i + .5), y = v => top + plotH - v / max * plotH;
    let mark = '';
    if (c.type === 'line') {
      const cats = [...new Set(vals.map(v => v.category))];
      cats.forEach(cat => {
        const idx = Math.max(0, t.rows.findIndex(r => r.category === cat)) % 3;
        const dash = LINE_DASHES[idx] ? ` stroke-dasharray="${LINE_DASHES[idx]}"` : '';
        let points = [];
        vals.forEach((v, i) => {
          if (v.category !== cat) return;
          if (v.value === null) {
            if (points.length) mark += `<polyline points="${points.join(' ')}" fill="none" stroke="${CHART_COLORS[idx]}" stroke-width="2.5"${dash}/>`;
            points = [];
          } else points.push(`${x(i)},${y(v.value)}`);
        });
        if (points.length) mark += `<polyline points="${points.join(' ')}" fill="none" stroke="${CHART_COLORS[idx]}" stroke-width="2.5"${dash}/>`;
      });
    }
    mark += vals.map((v, i) => {
      const idx = Math.max(0, t.rows.findIndex(r => r.category === v.category)) % 3;
      const shape = v.value === null ? ''
        : c.type === 'bar'
          ? `<rect x="${x(i) - Math.min(34, band * .28)}" y="${y(v.value)}" width="${Math.min(68, band * .56)}" height="${plotH - (y(v.value) - top)}" fill="${CHART_COLORS[idx]}" opacity=".88"/>`
          : `<circle cx="${x(i)}" cy="${y(v.value)}" r="4.5" fill="${CHART_COLORS[idx]}" stroke="#0d191b" stroke-width="1.5"/>`;
      return `${shape}<text x="${x(i)}" y="${v.value === null ? top + plotH / 2 : Math.max(54, y(v.value) - 10)}" text-anchor="middle" font-size="14" font-weight="600">${shown(v.value)}</text><text x="${x(i)}" y="${height - 56}" text-anchor="middle" font-size="13">${v.year}</text><text x="${x(i)}" y="${height - 36}" text-anchor="middle" font-size="13">${esc(v.category)}</text>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(c.title || '个人证据图')}" style="background:#0f1b1d;color:#f2e5cd;font-family:'PingFang SC',system-ui,sans-serif"><title>${esc(c.title || '个人证据图')}</title><g fill="currentColor"><text x="${left}" y="24" font-size="14" font-weight="600">${esc(pack.metrics[c.metric].label)}（${d.unit}）${c.measure === 'share' ? ' · 分母为同表同年类别合计' : ''}</text><path d="M${left} 38H${width - right}" stroke="#bca16d" opacity=".18"/>${[0, .5, 1].map(r => `<path d="M${left} ${y(max * r)}H${width - right}" stroke="#bca16d" opacity=".26"/><text x="${left - 10}" y="${y(max * r) + 4}" text-anchor="end" font-size="13">${shown(max * r)}</text>`).join('')}${mark}<text x="${width - right}" y="${height - 12}" font-size="12" fill="#c5c1b3" text-anchor="end">${esc(d.table.id)} · ${pack.version} · 演示数据</text></g></svg>`;
  }

  function chartReader(c, showExpand = true) {
    const svg = chartSvg(c.config);
    return `<figure class="chart-reader"><div class="chart-reader-head"><figcaption>${esc(c.config.title)}</figcaption>${showExpand ? `<button type="button" class="expand-btn" data-expand-chart="${esc(c.id)}">放大全览</button>` : ''}</div><div class="plot-scroll" tabindex="0" aria-label="证据图阅读区，窄屏可左右滑动">${svg}</div>${chartLegend(c.config)}<p class="chart-obs">${esc(c.observation)}</p><p class="small">保持可读字号；窄屏可横向滑动阅读，或展开数值表与大图核查。</p>${dataReading(c)}</figure>`;
  }

  function openChartDialog(c) {
    const dlg = $('#chartDialog');
    if (!dlg || !c) return;
    dlg.innerHTML = `<div class="dialog-shell"><header class="dialog-head"><div><p class="eyebrow">证据图大图核查 · ${esc(c.config.table)}</p><h3>${esc(c.config.title)}</h3></div><button type="button" data-action="closeDialog">关闭（Esc）</button></header><div class="dialog-body"><div class="plot-scroll dialog-plot" tabindex="0">${chartSvg(c.config)}</div>${chartLegend(c.config)}<p class="chart-obs"><strong>个人观察：</strong>${esc(c.observation)}</p>${dataReading(c, true)}</div></div>`;
    if (typeof dlg.showModal === 'function') {
      if (!dlg.open) dlg.showModal();
    } else {
      dlg.setAttribute('open', '');
    }
  }

  function closeChartDialog() {
    const dlg = $('#chartDialog');
    if (!dlg) return;
    if (typeof dlg.close === 'function' && dlg.open) dlg.close();
    else dlg.removeAttribute('open');
  }

  function missingView() {
    if (s.submission) return `<section id="completeness" class="completeness is-ready" aria-live="polite"><p>已正式呈卷 · 成果锁定不可改</p></section>`;
    const items = inquiry.missing(s);
    return `<section id="completeness" class="completeness ${items.length ? 'is-missing' : 'is-ready'}" aria-live="polite"><p>${items.length ? `尚缺 ${items.length} 项 · 仅检查完整性，不判对错` : '成果已齐备 · 可正式呈卷'}</p>${items.length ? `<ul>${items.map(m => `<li><button type="button" data-locate="${m.step}|${m.field}">${esc(m.label)} →</button></li>`).join('')}</ul>` : ''}</section>`;
  }

  function intro() {
    if (mission) return missionView();
    return `<section class="opening"><p class="eyebrow">第五回 · 根器「身本忧」</p><h1>鉴往知来</h1><h2>数据侦探</h2><div class="hair"></div><p>暮馆卷柜，藏着数字，也藏着尚未回答的问题。<br>留一笔初判，亲手核数成图，再据证立论。</p><p class="small">个人独立调查 · 300秒静思 · 四份可读演示原表</p>${btn('mission', '展开勘数委托书 →', false, 'primary')}</section>`;
  }

  function missionView() {
    return DaoanRitual.mission({
      label: '卷五勘数委托书',
      left: `<div class="msKicker">暮馆勘数令 · 个人调查</div><h2 class="msTitle">数字能说明什么？</h2><p class="msQuestion">${question}</p>${materialOverview()}<p class="demo">演示数据·非真实事故统计（21张真实原表尚待提供；本卷无编程要求）</p>`,
      right: `<h3>本卷行路与成果要求</h3><ol><li>听香静思300秒，封存一条含对象、年份、指标的独立初判</li><li>核对四表口径，留下至少两项可回溯证据摘录</li><li>自选比较关系与图形，保存至少两张含标题与个人观察的证据图</li><li>并置两份不同原表作跨表核验与同比计算，整合个人结论、补自评反思并附卷呈交</li></ol><p>过程不判对错；呈卷后统一开放参考对照，完整提交即解锁卷六，正式量表待配。</p>${s.submission ? btn('review', '已呈卷 · 返回回顾 →', false, 'primary') : btn('claim', '领命 · 落笔初判 →', false, 'primary')}`
    });
  }

  function initialView() {
    const sealed = !!s.initialSeal, initial = sealed ? s.initialSeal.answers : s.initial;
    const t = remaining();
    return `<div class="time"><strong id="timer">${s.started ? fmt(t) : '05:00'}</strong><span class="jinQuietBadge"><span class="jinMiniSeal">${sealed ? '封' : '禁'}</span><span id="timerLabel" class="jinQuietText">${sealed ? '原始初判已封存' : '禁字诀 · AI 暂退'}</span></span></div><section class="quiet"><header class="sitHeader"><div class="sitCountryTag">落笔初判 · 个人独立静思</div><h2 class="sitTitle">${sealed ? '封签回看' : '听香静思'}</h2><p class="task-line">${tasks[1]}</p><details class="initial-overview"><summary>查看调查问题与中性材料概览（不提前露答案）</summary><div class="initial-overview-body"><p>${question}</p>${materialOverview()}</div></details></header>${!s.started ? `<p class="sitPrelude">先阅题边问题与中性材料概览，为后续核验留下一条可检验判断。<br>点炉后静思五分钟，写下判断、理由与所需证据。<br>足时封存之后，再同步开放老猴子。</p>${btn('light', '点炉入定 · 开始300秒 →', false, 'primary')}` : `<div class="sitForm">${[
      ['claim', '一 · 你想检验的事故数据判断是什么？', '写清关注的对象/类别、年份范围与指标（起数或伤亡人数）'],
      ['reason', '二 · 你目前为何这样判断？', '说明这是基于经验、概念还是待核查假设，不要求已看原表'],
      ['need', '三 · 需要什么证据才能检验？', '写出需要核查哪类表、哪些年份/口径或何种补充资料']
    ].map(([k, q, ph]) => `<label class="sitQ"><span class="sitQLabel">${q}</span><textarea class="sitInkField" aria-label="${q}" data-field="${k}" data-group="initial" rows="2" maxlength="5000" placeholder="${ph}" ${sealed ? 'readonly' : ''}>${esc(initial[k])}</textarea></label>`).join('')}<div class="sitActionRow">${sealed ? btn('to2', '初判已封 · 开卷核数 →', false, 'primary') : btn('seal', '香尽可封签 · ' + fmt(t), t > 0, 'primary')}</div><p class="small">计时足300秒且三项完整后封存；原始初判永久保留。开启行囊会暂停计时。</p></div>`}</section>`;
  }

  function fmt(n) { return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0'); }

  function tableHtml(t, interactive = false) {
    return `<div class="table-scroll" tabindex="0" aria-label="${esc(t.title)}原表局部阅读区"><table style="font-size:${15 * zoom}px"><caption>${esc(t.id + ' · ' + t.title)}<span>${esc(pack.label + ' · ' + pack.version + (interactive ? ' · 点击任意数值选证' : ' · 单层表内滚动'))}</span></caption><thead><tr><th scope="col">${esc(t.dimension)}</th>${t.years.map(y => `<th scope="colgroup" colspan="${t.metrics.length}">${y}年</th>`).join('')}</tr><tr><th>类别</th>${t.years.map(() => t.metrics.map(m => `<th scope="col">${esc(pack.metrics[m].label)}<small>（${pack.metrics[m].unit}）</small></th>`).join('')).join('')}</tr></thead><tbody>${t.rows.map((r, ri) => `<tr><th scope="row">${esc(r.category)}</th>${t.years.map(y => t.metrics.map(m => `<td id="${t.id}-${ri}-${y}-${m}">${interactive ? `<button type="button" class="cell ${selectedCell?.table === t.id && selectedCell?.row === ri && selectedCell?.year === y && selectedCell?.metric === m ? 'chosen' : ''}" data-cell="${t.id}|${ri}|${y}|${m}" aria-label="${esc(`${t.id} ${r.category} ${y}年 ${pack.metrics[m].label} ${shown(r.values[y][m])}`)}">${shown(r.values[y][m])}</button>` : shown(r.values[y][m])}</td>`).join('')).join('')}</tr>`).join('')}</tbody></table></div><details class="source-reading"><summary>统计范围、口径与出处（摘录自动保存）</summary><p class="source">范围：${esc(t.scope)} · 粒度：${esc(t.grain)}<br>来源：${esc(t.source)}<br>注：${esc(t.note)}</p></details>`;
  }

  function evidenceView() {
    const t = table(activeTable);
    return `<section class="chapter"><header><p class="eyebrow">二 · 开卷核数</p><h2>卷柜寻证</h2></header><div class="archive-grid"><nav class="cabinet" aria-label="档案卷柜"><label>检索现有材料<input id="search" type="search" value="${esc(filter)}" placeholder="表名、天气、道路…"></label><div id="tableList">${tableList()}</div><p class="small">共四份演示表；正式21表尚未到馆。</p></nav><article class="reading"><div class="row"><h3>${esc(t.id + ' · ' + t.title)}</h3><span class="zoom-controls">${btn('zoomOut', '缩小')}${btn('zoomIn', '放大')}</span></div>${tableHtml(t, true)}<div class="excerpt"><p id="cellInfo" class="${selectedCell ? 'is-selected' : ''}">${selectedCell ? '已选中 · ' + esc(citation(selectedCell, true)) + '（单位、范围与出处自动保存）' : '请点选上方原表中的一个数值（含 0 或“—”缺失标记）'}</p><label>取证用途与口径备注 · 必填<input id="excerptNote" maxlength="1000" placeholder="这项数值如何支持或质疑初判？有哪些口径边界需留意？" ${s.submission ? 'readonly' : ''}></label><div class="excerpt-actions">${btn('excerpt', '摘录入证据簿', !!s.submission, 'accent-btn')}</div></div></article><aside class="evidence-book"><h3>个人证据簿 · ${s.evidence.length}/2项（至少）</h3><div class="local-scroll">${s.evidence.map((e, i) => `<article><button type="button" class="link-btn" data-trace="${i}">${esc(citation(e, true))}</button><p>${esc(e.note)}</p><div class="mini-actions">${!s.submission && s.evidence.length >= 2 ? `<button type="button" data-use-evidence="${i}">用于制图</button>` : ''}${!s.submission ? btn('removeEvidence-' + i, '撤回此条') : ''}</div></article>`).join('') || '<p class="small">摘录自动保留表号、版本、单位与单元格位置，后续制图与归案可随手调用。</p>'}</div></aside></div><div class="action-row"><span class="small">完成条件：至少两项摘录 · 当前已留 ${s.evidence.length} 项</span>${btn('to3', '核数留痕 · 落图见势 →', s.evidence.length < 2, 'primary')}</div></section>`;
  }

  function tableList() {
    return tables().filter(t => `${t.title}${t.dimension}${t.id}`.includes(filter)).map(t => `<button type="button" class="shelf ${activeTable === t.id ? 'selected' : ''}" data-table="${t.id}"><small>${t.id} · ${t.dimension}</small><strong>${t.title}</strong><span>${t.years[0]}—${t.years.at(-1)} · ${t.rows.length}类</span></button>`).join('') || '<p class="small">没有匹配的现有原表。</p>';
  }

  function chartView() {
    const readOnly = !!s.submission;
    const savedList = readOnly ? s.submission.charts : s.charts;
    const activeSaved = readOnly ? inquiry.resolveSavedChart(savedList, selectedChartId) : inquiry.savedChart(savedList, selectedChartId);
    if (readOnly && activeSaved) selectedChartId = activeSaved.id;
    const viewCfg = readOnly && activeSaved
      ? { ...activeSaved.config, relation: activeSaved.config.relation || (activeSaved.config.measure === 'share' ? 'share' : 'trend') }
      : chart;
    const viewObs = readOnly && activeSaved ? activeSaved.observation : (s.notes.chartObservation || '');
    const t = table(viewCfg.table);
    const d = db.series(viewCfg);
    const ready = readOnly || !!viewCfg.relation;
    const savedIndex = activeSaved ? savedList.findIndex(c => c.id === activeSaved.id) : -1;
    const quickCarry = !readOnly && s.evidence.length
      ? `<div class="quick-carry"><span class="small">从我的摘录直接用于制图：</span><div class="carry-chips">${s.evidence.map((e, i) => `<button type="button" data-use-evidence="${i}">${esc(e.table + ' · ' + (table(e.table).rows[e.row]?.category || '') + ' · ' + pack.metrics[e.metric].label)}</button>`).join('')}</div></div>`
      : '';
    const singleCategoryShareHint = viewCfg.measure === 'share' && t.rows.length <= 1
      ? `<p class="share-single-hint">口径提示：${esc(t.id)}仅含单类「${esc(t.rows[0].category)}」，年内构成比恒为100%；可切换 ${tables().filter(v => v.rows.length > 1).map(v => v.id).join('/')} 查看分类构成。</p>`
      : '';
    return `<section class="chapter"><header><p class="eyebrow">三 · 落图见势</p><h2>亲手勘数成图</h2></header><div class="chart-grid"><aside class="controls">${readOnly && activeSaved ? `<p class="readonly-banner">已呈卷 · 只读回看（图${savedIndex + 1} / 共${savedList.length}张），原图与观察均来自不可变快照。</p>` : ''}${quickCarry}${chartBoundFrom && !readOnly ? `<p class="bound-hint">已承接材料：${esc(chartBoundFrom)}（可自由改选原表或关系）</p>` : ''}${select('relation', '第一步：本图想比较什么关系 · 必选', [
      ['', '请选择比较关系（选后展开配置）'],
      ['trend', '跨年趋势 · 看同一对象2022—2024变化'],
      ['category', '类别比较 · 看同一年不同类别对比'],
      ['share', '年内构成 · 看部分占同表当年合计']
    ], viewCfg.relation, 'chart', readOnly)}${ready ? `${select('table', '制图原表', tables().map(v => [v.id, `${v.id} ${v.title}`]), viewCfg.table, 'chart', readOnly)}${singleCategoryShareHint}<div class="pair">${select('year', '年份', [['*', '全部年份'], ...t.years.map(y => [y, y + '年'])], viewCfg.year, 'chart', readOnly)}${select('category', '类别', [['*', '全部类别'], ...t.rows.map(r => [r.category, r.category])], viewCfg.category, 'chart', readOnly)}</div><details class="chart-options" ${readOnly ? 'open' : ''}><summary>指标、表达量与图形 · 可自由调整</summary><div class="pair">${select('metric', '统计指标', t.metrics.map(m => [m, pack.metrics[m].label]), viewCfg.metric, 'chart', readOnly)}${select('measure', '表达量', [['count', '数量'], ['share', '同表年内构成比']], viewCfg.measure, 'chart', readOnly)}</div>${select('type', '图形', [['bar', '柱形图'], ['line', '折线图']], viewCfg.type, 'chart', readOnly)}<p class="small">折线常用于跨年变化，柱形便于同期对比；构成比以同表同年全部类别合计为分母。图种与两图组合均不设唯一标准。</p></details><label>图表标题 · 必填<input data-chart="title" value="${esc(viewCfg.title)}" maxlength="100" aria-label="图表标题" placeholder="例如：2022—2024年事故起数变化" ${readOnly ? 'readonly' : ''}></label>${field('chartObservation', '个人观察 · 必填', '这张图如何支持或质疑初判？写出所见数值与边界。', 2, 'notes', readOnly, viewObs)}<p class="small">保存要求：关系配置＋标题＋个人观察；至少两张图，可从不同角度检验判断。</p>${!readOnly ? `<div class="chart-save-row">${btn('saveChart', '保存这张个人证据图', false, 'primary')}${selectedChartId ? btn('newChart', '新建下一张图') : ''}</div>` : ''}` : '<div class="chart-guide-box"><p>先在上方选定本图想比较的关系，再展开参数并即时出图。</p><p class="small">也可以直接点击上方的个人摘录，或展开顶栏右侧「调查与证据」调用已摘录对象。</p></div>'}</aside><article class="chart-desk"><div class="chart-reader-head"><h3 id="chartTitle">${esc(viewCfg.title || (ready ? '未命名证据图' : '先选比较关系，再配置出图'))}</h3>${ready ? `<button type="button" class="expand-btn" data-expand-live="1">放大全览</button>` : ''}</div>${ready ? `<div id="chartPreview" class="plot-scroll" tabindex="0" aria-label="证据图阅读区，窄屏可左右滑动">${chartSvg(viewCfg)}</div>${chartLegend(viewCfg)}${dataReading({ config: viewCfg, data: d })}` : '<div class="chart-empty-hint"><p>完成两张图即可推进至「联卷追因」。</p><p class="small">提示：你可以一张看总量或某类跨年趋势，另一张看类别比较或年内构成；也可以按自己的调查问题自由组合。</p></div>'}<div class="saved-charts"><h3>已保存证据图 · ${savedList.length}/2 张（至少）</h3><div class="saved-chart-list">${savedList.map((c, i) => `<div class="saved-chip"><button type="button" data-chart-open="${esc(c.id)}" aria-pressed="${selectedChartId === c.id}">图${i + 1} · ${esc(c.config.title)}</button>${!readOnly ? `<button type="button" class="chip-del" data-delete-chart="${i}" aria-label="撤回图${i + 1}">撤回</button>` : ''}</div>`).join('') || '<p class="small">保存后可随时点选回看每张图的配置与个人观察。</p>'}</div></div></article></div><div class="action-row">${btn('back2', '← 回看原表')}<span class="small">完成条件：至少 2 张含标题与观察的图 · 已存 ${savedList.length}/2 张</span>${btn('to4', '两图入卷 · 联卷追因 →', savedList.length < 2, 'primary')}</div></section>`;
  }

  function comparisonResult(cfg = compare) {
    const t = table(cfg.a), r = t.rows.find(v => v.category === cfg.category) || t.rows[0], y = Number(cfg.year);
    const prev = r.values[y - 1]?.[cfg.metric] ?? null, curr = r.values[y]?.[cfg.metric] ?? null;
    return { table: t.id, category: r.category, metric: cfg.metric, year: y, previousYear: y - 1, previous: prev, current: curr, ...db.yoy(prev, curr), unit: pack.metrics[cfg.metric].unit, packageVersion: pack.version };
  }

  function yoyFormulaLine(r) {
    if (r.previous === null || r.current === null) {
      return `上期 ${shown(r.previous)} / 本期 ${shown(r.current)} · 存在缺失值“—”，不得当作 0，不能计算同比。`;
    }
    if (r.previous === 0) {
      return `上期 0${r.unit} / 本期 ${shown(r.current)}${r.unit} · 分母为 0，同比百分比不定义（净变化 ${r.current >= 0 ? '+' : ''}${shown(r.current)}${r.unit}）。`;
    }
    return `（${shown(r.current)} － ${shown(r.previous)}）÷ ${shown(r.previous)} × 100% = ${r.text}`;
  }

  function compareView() {
    const readOnly = !!s.submission;
    const cfg = readOnly && s.submission.chain
      ? { a: s.submission.chain.tableA, b: s.submission.chain.tableB, category: s.submission.chain.comparison.category, bCategory: s.submission.chain.bCategory || table(s.submission.chain.tableB).rows[0].category, metric: s.submission.chain.comparison.metric, year: String(s.submission.chain.comparison.year) }
      : compare;
    const a = table(cfg.a), b = table(cfg.b), r = comparisonResult(cfg);
    const br = b.rows.find(v => v.category === cfg.bCategory) || b.rows[0];
    const bv = br.values[cfg.year]?.[cfg.metric] ?? null;
    const sameTable = a.id === b.id;
    return `<section class="chapter"><header><p class="eyebrow">四 · 联卷追因</p><h2>两卷并置，证据成链</h2></header><div class="compare-tools">${select('a', '甲表 · 同比证据', tables().map(t => [t.id, t.id + ' ' + t.title]), a.id, 'compare', readOnly)}${select('b', '乙表 · 交叉核验证据', tables().map(t => [t.id, t.id + ' ' + t.title]), b.id, 'compare', readOnly)}${select('category', '甲表同比对象', a.rows.map(v => [v.category, v.category]), r.category, 'compare', readOnly)}${select('metric', '两表核验指标', a.metrics.map(m => [m, pack.metrics[m].label]), cfg.metric, 'compare', readOnly)}${select('year', '同比本期', a.years.slice(1).map(y => [y, `${y}比${y - 1}年`]), cfg.year, 'compare', readOnly)}</div><div class="compare-grid"><article class="comparison-evidence"><div class="calculation" id="liveCalculation"><h3>甲表即时同比 · ${esc(a.id + ' ' + r.category + ' · ' + pack.metrics[r.metric].label)}</h3><div class="period-values"><span>上期（${r.previousYear}年）<strong>${shown(r.previous)}${r.previous === null ? '' : r.unit}</strong></span><span>本期（${r.year}年）<strong>${shown(r.current)}${r.current === null ? '' : r.unit}</strong></span><span>同比变化<strong>${esc(r.text)}</strong></span></div><p class="formula-line">${esc(yoyFormulaLine(r))}</p><p class="small">同对象、范围、单位可比；0 与“—”缺失性质不同。</p></div><div class="b-evidence ${sameTable ? 'is-warn' : ''}">${select('bCategory', '乙表核验对象', b.rows.map(v => [v.category, v.category]), br.category, 'compare', readOnly)}<p class="b-reading"><strong>${esc(b.id + ' · ' + br.category)}</strong> / ${esc(cfg.year)}年 / ${esc(pack.metrics[cfg.metric].label)}：<strong>${shown(bv)}${bv === null ? '' : r.unit}</strong></p>${sameTable ? '<p class="warn-text">甲乙表当前为同一原表，请改选两份不同原表以便跨表核验。</p>' : `<p class="small">分工：甲表提供「${esc(a.dimension)}」对象的跨年同比变化；乙表提供「${esc(b.dimension)}」维度的独立读数，用来补充或限定甲表观察。</p>`}</div><p class="small boundary-note">口径边界：两表均为边际汇总，不能拼成天气×车型等个体联合分布，不能直接推断因果或个体风险。</p></article><article class="chain-writing">${field('observation', '1. 局部观察 · 必填（连起甲表同比与乙表读数）', '记录甲表同比与乙表读数分别呈现了什么现象。', 2, 'notes', readOnly, readOnly ? s.submission.chain.observation : undefined)}${field('explanation', '2. 可能解释 · 必填（仅记本链待验解释）', '提出可能原因或替代解释；正式总结论留待下一幕整合。', 2, 'notes', readOnly, readOnly ? s.submission.chain.explanation : undefined)}${field('limitation', '3. 本链局限 · 必填（当前材料不能证明什么）', '说明边际表、缺少暴露量或零/缺失带来的推断边界。', 2, 'notes', readOnly, readOnly ? s.submission.chain.limitation : undefined)}${field('further', '4. 本链待补 · 必填（下一步还需核查哪项信息）', '具体写明仍需补充的指标、暴露量或个案记录。', 2, 'notes', readOnly, readOnly ? s.submission.chain.further : undefined)}<p id="chainStatus" class="small">${readOnly ? '已呈卷 · 只读回看（证据链 1/1组）' : `草稿随填写自动保存 · 已入卷证据链 ${s.chain ? 1 : 0}/1组；点击下方主按钮即保存并归案。`}</p></article></div><div class="compare-tables"><details class="full-table"><summary>独立核读完整甲表 · ${esc(a.id + ' ' + a.title)}（单层展开阅读）</summary>${tableHtml(a)}</details><details class="full-table"><summary>独立核读完整乙表 · ${esc(b.id + ' ' + b.title)}（单层展开阅读）</summary>${tableHtml(b)}</details></div><div class="action-row">${btn('back3', '← 回看证据图')}<span class="small">完成条件：两份不同原表 ＋ 同比对象 ＋ 四项局部记录</span>${btn('to5', readOnly ? '只读回看 · 归案立论 →' : '保存证据链 · 归案立论 →', false, 'primary')}</div></section>`;
  }

  function conclusionView() {
    const readOnly = !!s.submission;
    const src = readOnly ? s.submission : s;
    const seal = src.initialSeal || { answers: s.initial || {}, at: Date.now() };
    return `<section class="chapter"><header><p class="eyebrow">五 · 归案立论</p><h2>回看那一笔初判</h2></header><div class="conclusion-grid"><div class="conclusion-left"><article class="sealed-note"><span class="seal-mark">原判<br>封存</span><h3>最初的判断</h3><p>${esc(seal.answers.claim)}</p><h3>当时的理由</h3><p>${esc(seal.answers.reason)}</p><h3>所需证据</h3><p>${esc(seal.answers.need)}</p><p class="small">${new Date(seal.at).toLocaleString()} · 足时300秒 · 封存后不可覆盖</p></article><aside class="case-materials"><h3>本案已有材料 · 随时引用</h3><div class="local-scroll compact-materials"><div class="mat-group"><h4>摘录（${src.evidence.length}项）</h4>${src.evidence.map((e, i) => `<div class="mat-row"><span>${esc(citation(e, true))}</span>${!readOnly ? `<button type="button" data-cite="evidence:${i}">引用</button>` : ''}</div>`).join('') || '<p class="small">暂无摘录</p>'}</div><div class="mat-group"><h4>已存证据图（${src.charts.length}张）</h4>${src.charts.map((c, i) => `<div class="mat-row"><span>图${i + 1} · ${esc(c.config.title)}</span><span><button type="button" data-expand-chart="${esc(c.id)}">看图</button>${!readOnly ? `<button type="button" data-cite="chart:${i}">引用</button>` : ''}</span></div>`).join('') || '<p class="small">暂无证据图</p>'}</div><div class="mat-group"><h4>联卷摘要</h4>${src.chain ? `<p class="small"><strong>${esc(src.chain.tableA)} × ${esc(src.chain.tableB)}</strong> · ${esc(src.chain.comparison?.category)} ${esc(src.chain.comparison?.text)}</p><p class="small">${esc(src.chain.observation)}</p>${!readOnly ? `<div class="mini-actions"><button type="button" data-cite="chain">引用比较与算式</button><button type="button" data-action="carryFurther">带入待核查事项</button></div>` : ''}` : '<p class="small">暂无联卷记录</p>'}</div></div></aside></div><article class="conclusion-form">${select('decision', '我对初判的处理 · 必填', [['', '请选择'], ['保留', '保留'], ['修正', '修正'], ['暂缓', '暂缓']], src.notes.decision, 'notes', readOnly)}${field('decisionReason', '处理理由 · 必填', '说明哪项证据支持保留、修正或暂缓原初判。', 2, 'notes', readOnly, src.notes.decisionReason)}${field('conclusion', '个人正式调查结论 · 必填（唯一一次整合）', '可点击左侧“引用”带入表号/图号/算式，再写清自己的结论与适用边界。', 4, 'notes', readOnly, src.notes.conclusion)}${field('suggestion', '建议与后续核查 · 必填', '可点左侧“带入待核查事项”复用联卷记录，再补完整续查方向。', 3, 'notes', readOnly, src.notes.suggestion)}<div class="action-row">${btn('back4', '← 回看联卷')}${btn('to6', readOnly ? '只读回看 · 自评呈卷 →' : '归案留论 · 自评呈卷 →', false, 'primary')}</div></article></div></section>`;
  }

  function summary() {
    const src = s.submission || s;
    const charts = src.charts || [];
    const c = inquiry.resolveSavedChart(charts, summaryChartId);
    if (c) summaryChartId = c.id;
    return `<h3>个人调查摘要 · 自动复用</h3><div class="summary-block"><p><strong>正式结论：</strong>${esc(src.notes.conclusion || '尚未填写正式结论')}</p><p><strong>初判处理：</strong>${esc(src.notes.decision || '未选')} · ${esc(src.notes.decisionReason || '尚未填写理由')}</p><p><strong>核查建议：</strong>${esc(src.notes.suggestion || '尚未填写建议')}</p>${src.notes.summary ? `<p class="small"><strong>历史补充摘要：</strong>${esc(src.notes.summary)}</p>` : ''}</div><details class="summary-chain"><summary>联卷与同比摘要 · ${esc(src.chain ? `${src.chain.tableA} × ${src.chain.tableB}` : '未保存')}</summary>${src.chain ? `<p>${esc(src.chain.comparison?.table)} ${esc(src.chain.comparison?.category)}：${esc(src.chain.comparison?.text)}</p><p>${esc(src.chain.observation)}</p><p class="small">局限：${esc(src.chain.limitation)} · 待补：${esc(src.chain.further)}</p>` : '<p class="small">尚未完成联卷。</p>'}</details><p class="small">${src.evidence.length}项可追溯摘录 · ${charts.length}张证据图 · ${src.chain ? '1组跨表与同比' : '联卷待补'}</p>${charts.length ? `<nav class="chart-switch" aria-label="逐张核读证据图">${charts.map((v, i) => `<button type="button" data-summary-chart="${esc(v.id)}" aria-pressed="${c?.id === v.id}">图${i + 1} · ${esc(v.config.title)}</button>`).join('')}</nav>${chartReader(c, true)}` : '<p class="small">还没有保存证据图。</p>'}${s.step === 6 ? `<div class="summary-back">${btn('back5', '← 回看归案与原判')}</div>` : ''}`;
  }

  function submissionView() {
    const readOnly = !!s.submission;
    const src = readOnly ? s.submission : s;
    return `<section class="chapter submission"><header><p class="eyebrow">六 · 自评呈卷</p><h2>钤印个人调查卷</h2></header><div class="submit-grid"><article class="submission-summary local-scroll">${summary()}</article><article class="submit-form"><p class="reuse-note">正式结论、联卷和证据图已自动复用，无需重复写总结；本幕只补自评反思并确认报告附卷。</p><label>自评记录 · 本轮必填<select data-notes="selfRating" aria-label="自评记录" ${readOnly ? 'disabled' : ''}><option value="">请选择</option>${options([['尚需补证', '尚需补证'], ['基本完成', '基本完成'], ['证据较充分', '证据较充分']], src.notes.selfRating)}</select></label>${field('reflection', '自评反思 · 必填（哪一步改变了你的认识？）', '简要记录哪项核数、图表或同比让你更新或限定了自己的判断。', 2, 'notes', readOnly, src.notes.reflection)}<div class="attachment"><span>报告附卷 · 必填</span><div class="attach-row">${btn('generateAttachment', '自动生成并附上报告', readOnly, 'accent-btn')}<details class="upload-alt"><summary>或上传已有报告</summary><label class="file-button">选择本地文件<input id="attachment" type="file" ${readOnly ? 'disabled' : ''} accept=".doc,.docx,.pdf,.txt,.md,.png,.jpg,.jpeg"></label><p class="small">支持 DOC / DOCX / PDF / TXT / MD / PNG / JPG，≤4MB。</p></details></div><p id="attachmentInfo" class="small">${src.attachment ? `${esc(src.attachment.name)} · ${src.attachment.size} 字节 · 已附卷（下载归底部作品菜单）` : '点击上方按钮即可直接汇总当前调查并附卷，无需先下载再上传。'}</p></div>${missingView()}<details class="scoring"><summary>正式计分待配置 · 全部分数仍待评</summary><p>本轮自评记录与反思必填，呈卷后锁定不可改。正式量表尚缺，评价结构为自评20%＋双师60%＋AI20%；全部分数保持待评，AI不可手填。完整提交即解锁卷六。</p></details>${readOnly ? btn('review', '已呈卷 · 返回回顾 →', false, 'primary') : btn('submit', '钤印正式呈卷 →', false, 'primary seal-submit')}</article></div></section>`;
  }

  async function loadReference() {
    if (reference) return;
    try {
      const r = await fetch('reference.json');
      if (!r.ok) throw Error();
      reference = await r.json();
      if (s.step === 7) render();
    } catch (_) {
      note('参考卷暂未载入，可稍后重试。');
    }
  }

  function referenceLinks(sub) {
    const cmp = sub.chain?.comparison;
    const targets = inquiry.referenceTargets(sub);
    return `<div class="ref-bridge"><h4>本人的计算与相关参考锚点</h4>${cmp ? `<p class="calc-recap"><strong>${esc(cmp.table + ' · ' + cmp.category)}</strong>（${cmp.previousYear}年 ${shown(cmp.previous)} → ${cmp.year}年 ${shown(cmp.current)}${cmp.current === null ? '' : cmp.unit}）<br>${esc(yoyFormulaLine(cmp))}</p>` : ''}<nav class="reference-links" aria-label="对读相关参考段落">${targets.map(t => `<a href="#reference-${t.idx}" data-ref-jump="${t.idx}">${esc(t.label)}</a>`).join('')}</nav><details class="self-evidence-compare"><summary>对读自己保存的图与摘录（${sub.charts.length}图 / ${sub.evidence.length}摘录）</summary>${sub.charts.map(c => chartReader(c, true)).join('')}<div class="evidence-recap">${sub.evidence.map(e => `<p class="small">${esc(citation(e, true))} · ${esc(e.note)}</p>`).join('')}</div></details></div>`;
  }

  function endingView() {
    const sub = s.submission;
    if (!sub) return '<p>呈卷后开放。</p>';
    return `<section class="chapter ending"><header><p class="eyebrow">终 · 鉴往知来 · 根器「身本忧」</p><h2>据证立言，知所未明</h2><p class="end-meta">个人卷已封存 · 卷六已解锁 · 成绩待评</p></header><nav class="end-tabs">${[['answer', '原答与参考'], ['work', '个人调查卷'], ['trace', '修习留痕']].map(([id, title]) => `<button type="button" data-tab="${id}" aria-pressed="${endTab === id}">${title}</button>`).join('')}</nav><article class="end-body local-scroll" tabindex="0" aria-label="原答与参考局部阅读区">${endTab === 'answer' ? `<div class="answer-grid"><section><h3>学生原答 · 不可变快照</h3><h4>封存初判</h4><p>${esc(sub.initialSeal.answers.claim)}</p><p class="small">初判理由：${esc(sub.initialSeal.answers.reason)}</p><p class="small">所需证据：${esc(sub.initialSeal.answers.need)}</p><h4>归案结论</h4><p><strong>${esc(sub.notes.decision)}</strong> · ${esc(sub.notes.decisionReason)}</p><p>${esc(sub.notes.conclusion)}</p><p class="small">建议：${esc(sub.notes.suggestion)}</p>${referenceLinks(sub)}<h4>跨表论证</h4><p>${esc(sub.chain.observation)}</p><p class="small">可能解释：${esc(sub.chain.explanation)}</p><p class="small">局限：${esc(sub.chain.limitation)} · 待补：${esc(sub.chain.further)}</p></section><section class="ref-column"><h3>参考解析 · 条件与多种解释</h3><p class="small">点击左侧锚点可定位对应段落；保留、修正或暂缓均可成理，不设唯一标准结论。</p>${reference ? reference.paragraphs.map((p, i) => `<p id="reference-${i}" class="ref-para"><span class="ref-idx">参${i + 1}</span>${esc(p)}</p>`).join('') : '<p>正在开启呈卷后参考卷…</p>'}</section></div>` : endTab === 'work' ? summary() : `<h3>修习留痕</h3><p>足时300秒 · 原始初判封存于 ${new Date(sub.initialSeal.at).toLocaleString()}</p><p>呈卷于 ${new Date(sub.at).toLocaleString()} · 数据包 ${esc(sub.packageVersion)}</p><p>自评20%：已封存记录，分数待正式量表；双师60%：待评；AI20%：待真实服务与量表。总分待评，缺项不当0。</p>${sub.log.map(e => `<p class="small">${new Date(e.at).toLocaleTimeString()} · ${esc(e.event)}</p>`).join('')}<p class="small">演示数据与本机存档用于玩法验证。21张正式原表、真实DeepSeek、服务端计时与跨设备同步尚待接入。</p>`}</article><div class="action-row">${btn('exportJson', '导出不可变卷宗 JSON')}${host.isPreview() ? btn('newPreview', '另开教师预览') : ''}${btn('nextChapter', '启程卷六 · 审患护安 →', false, 'primary')}</div></section>`;
  }

  function render() {
    document.body.classList.toggle('sit', s.step === 1);
    document.body.classList.toggle('low', parent.state?.settings?.inkMotion === false || matchMedia('(prefers-reduced-motion: reduce)').matches);
    $('#scene').style.backgroundImage = `url('${s.step === 1 ? '../ch1-guanlan/assets/snow.jpg' : 'assets/archive-dusk.png'}')`;
    document.body.dataset.step = s.step;
    $('main').innerHTML = [intro, initialView, evidenceView, chartView, compareView, conclusionView, submissionView, endingView][s.step]();
    if (s.step >= 2) {
      const h = $('.chapter>header');
      if (h) h.insertAdjacentHTML('beforeend', `<div class="header-meta"><p class="task-line">${tasks[s.step]}</p>${taskAccess()}</div>`);
    }
    updateSaveStatus(!stale);
    renderWorkMenu();
    header();
    renderMonkey();
    if (s.step === 7) loadReference();
  }

  function renderMonkey() {
    const ai = host.ai.getState();
    $('#monkeyDock').innerHTML = `<button id="monkeyFab" class="monkey-fab" type="button" aria-label="老猴子 · ${ai.unlocked ? '方法问答' : '禁字封禁'}"><img src="../ch1-guanlan/assets/old-monkey-avatar.jpg" alt="老猴子"><span>${ai.unlocked ? '请教方法' : '禁字 · 暂退'}</span></button>`;
    $('#monkeyFab').onclick = () => { if (!ai.unlocked) note(ai.reason); else parent.DaoanChapterPack.openTool('faqi'); };
  }

  function requireFields(obj, keys) {
    const missing = keys.filter(k => !String(obj[k] || '').trim());
    if (missing.length) {
      note('请补齐本幕尚未填写的项目。这里只检查完整性，不评判内容。');
      document.querySelector(`[data-field="${missing[0]}"],[data-notes="${missing[0]}"]`)?.focus();
      return false;
    }
    return true;
  }

  function saveChart() {
    if (!chart.relation) return note('请先选择本图想比较的关系。');
    if (!chart.title.trim() || !s.notes.chartObservation?.trim()) return note('请填写图表标题与个人观察。');
    const d = db.series(chart);
    const saved = { id: 'chart-' + Date.now(), config: { ...chart }, data: structuredClone(d), svg: chartSvg(chart), observation: s.notes.chartObservation.trim(), at: Date.now(), packageVersion: pack.version, source: d.table.source };
    s.charts.push(saved);
    log('保存证据图：' + chart.title.trim());
    selectedChartId = null;
    chart = { ...chart, title: '' };
    s.notes.chartObservation = '';
    if (save()) { stamp(); render(); note(`第 ${s.charts.length} 张证据图已保存。可切换关系或原表继续制图。`); }
  }

  function saveChain() {
    if (compare.a === compare.b) { note('请选择两份不同原表并置。'); return false; }
    if (!requireFields(s.notes, ['observation', 'explanation', 'limitation', 'further'])) return false;
    const b = table(compare.b), br = b.rows.find(v => v.category === compare.bCategory) || b.rows[0];
    s.chain = {
      tableA: compare.a,
      tableB: compare.b,
      bCategory: br.category,
      bValue: br.values[compare.year]?.[compare.metric] ?? null,
      comparison: comparisonResult(compare),
      ...Object.fromEntries(['observation', 'explanation', 'limitation', 'further'].map(k => [k, s.notes[k].trim()])),
      at: Date.now(),
      packageVersion: pack.version
    };
    log('记录跨表与同比证据链');
    if (!save()) return false;
    render();
    note('证据链已记录。');
    return true;
  }

  function reportText() {
    const src = s.submission || s;
    const lines = [
      pack.label,
      '个人调查卷 · ' + host.owner().name,
      '数据包：' + pack.version,
      '初判：' + (src.initialSeal?.answers?.claim || ''),
      '初判理由：' + (src.initialSeal?.answers?.reason || ''),
      '所需证据：' + (src.initialSeal?.answers?.need || ''),
      '初判处理：' + (src.notes.decision || '') + '；' + (src.notes.decisionReason || ''),
      '个人正式结论：' + (src.notes.conclusion || ''),
      '建议与后续核查：' + (src.notes.suggestion || '')
    ];
    if (src.notes.summary) lines.push('补充摘要：' + src.notes.summary);
    lines.push(
      ...src.evidence.map(e => citation(e) + '；' + e.note + '；来源：' + table(e.table).source),
      ...src.charts.map(c => c.config.title + '：' + c.data.values.map(v => v.label + ' ' + shown(v.value) + c.data.unit).join('；') + '；观察：' + c.observation),
      '证据链：' + JSON.stringify(src.chain),
      '自评：' + (src.notes.selfRating || '') + '；' + (src.notes.reflection || ''),
      '自评20%＋双师60%＋AI20%；正式量表待补，分数待评。'
    );
    return lines.join('\n\n');
  }

  function download(name, data, type) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([data], { type }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }

  function exportHtml() {
    const source = s.submission || s;
    const html = `<!doctype html><html lang="zh"><meta charset="utf-8"><title>个人调查卷</title><style>body{max-width:1000px;margin:40px auto;padding:20px;font:16px/1.8 serif}svg{width:100%}pre{white-space:pre-wrap}figure{break-inside:avoid}</style><h1>鉴往知来 · 个人调查卷</h1><p>${pack.label} · ${pack.version}</p><pre>${esc(source.initialSeal ? reportText() : JSON.stringify(source, null, 2))}</pre>${(source.charts || []).map(c => `<figure><h2>${esc(c.config.title)}</h2>${chartSvg(c.config)}<p>${esc(c.observation)}</p><p>来源：${esc(c.source)} · ${esc(c.packageVersion)}</p></figure>`).join('')}<h2>可追溯引用</h2>${(source.evidence || []).map(e => `<p>${esc(citation(e))}<br>${esc(table(e.table).scope + '；' + table(e.table).note)}</p>`).join('')}`;
    download('鉴往知来-个人调查卷.html', html, 'text/html;charset=utf-8');
  }

  async function makeAttachment(file) {
    if (s.submission) return;
    if (file.size > 4 * 1024 * 1024 || !/\.(docx?|pdf|txt|md|png|jpe?g)$/i.test(file.name)) return note('请选平台支持的报告格式，大小不超过4MB。');
    const data = await file.arrayBuffer(), hash = await crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(data); let binary = '';
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    s.attachment = { name: file.name, size: file.size, type: file.type || 'application/octet-stream', sha256: [...new Uint8Array(hash)].map(v => v.toString(16).padStart(2, '0')).join(''), contentBase64: btoa(binary), at: Date.now() };
    log('报告附卷：' + file.name);
    if (save()) { render(); note('报告已自动生成并附卷。'); }
  }

  function submit() {
    if (s.submission) return;
    const missing = inquiry.missing(s);
    if (missing.length) {
      const el = $('#completeness');
      if (el) { el.outerHTML = missingView(); $('#completeness')?.scrollIntoView({ block: 'nearest' }); }
      return note(`尚缺 ${missing.length} 项：${missing.map(m => m.label).join('、')}。`);
    }
    const snapshot = structuredClone({
      at: Date.now(), schemaVersion: 1, packageVersion: pack.version, packageSnapshot: pack, dataBoundary: pack.label,
      owner: host.owner(), initialSeal: s.initialSeal, evidence: s.evidence, charts: s.charts, chain: s.chain,
      notes: s.notes, attachment: s.attachment, aiChat: s.aiChat, log: s.log,
      scores: { self: null, dualTeacher: null, ai: null, total: null, weights: [20, 60, 20], rubricPending: true }
    });
    s.submission = snapshot; s.reached = 7; s.step = 7;
    if (save()) { stamp(); render(); } else { s.submission = null; s.step = 6; }
  }

  function openChart(id) {
    const list = s.submission ? s.submission.charts : s.charts;
    const c = inquiry.savedChart(list, id);
    if (!c) return;
    selectedChartId = c.id;
    if (!s.submission) {
      chart = { ...c.config, relation: c.config.relation || (c.config.measure === 'share' ? 'share' : 'trend') };
      s.notes.chartObservation = c.observation;
      chartBoundFrom = `回看已存图《${c.config.title}》`;
    }
    render();
  }

  function useEvidence(v) {
    if (!v || s.submission) return;
    const cat = table(v.table).rows[v.row]?.category || '*';
    chart = { ...chart, table: v.table, category: cat, metric: v.metric, year: '*', title: '' };
    selectedChartId = null;
    s.notes.chartObservation = '';
    chartBoundFrom = citation(v, true);
    if (s.reached < 3) {
      if (s.evidence.length >= 2) { advance(3); note('已带入摘录对象，请选择比较关系后制图。'); return; }
      return note('请先完成至少两项摘录，再进入制图。');
    }
    if (s.step !== 3) go(3); else { save(); render(); }
    note('已带入摘录对象，可选择比较关系并配置图。');
  }

  function useComparison(id, category, metric) {
    if (s.submission) return;
    const bId = compare.b === id ? (tables().find(t => t.id !== id)?.id || compare.b) : compare.b;
    compare = {
      ...compare,
      a: id,
      b: bId,
      category: category || table(id).rows[0].category,
      bCategory: table(bId).rows[0].category,
      metric: metric || table(id).metrics[0],
      year: String(table(id).years.at(-1))
    };
    if (s.reached < 4) {
      save();
      return note('甲表对象已记入草稿；保存至少两张图后进入联卷即可直接使用。');
    }
    if (s.step !== 4) go(4); else { save(); render(); }
    note('已将所选材料设为联卷甲表。');
  }

  function closePopovers(except = null) {
    document.querySelectorAll('details.inquiry-access[open], details.route-access[open], details.work-menu[open]').forEach(d => {
      if (d !== except) d.removeAttribute('open');
    });
  }

  document.addEventListener('input', e => {
    if (e.target.id === 'search') { filter = e.target.value; $('#tableList').innerHTML = tableList(); return; }
    const key = e.target.dataset.field;
    if (key && !s.submission && !(e.target.dataset.group === 'initial' && s.initialSeal)) {
      s[e.target.dataset.group][key] = e.target.value;
      save();
      if (s.step === 6 && $('#completeness')) $('#completeness').outerHTML = missingView();
    }
    if (e.target.dataset.chart === 'title' && !s.submission) {
      chart.title = e.target.value;
      if ($('#chartTitle')) $('#chartTitle').textContent = chart.title || '未命名证据图';
      save();
    }
  });

  document.addEventListener('change', e => {
    if (s.submission) return;
    if (e.target.id === 'attachment') { if (e.target.files[0]) makeAttachment(e.target.files[0]); return; }
    for (const group of ['chart', 'compare', 'notes']) {
      const key = e.target.dataset[group];
      if (!key) continue;
      if (group === 'chart') selectedChartId = null;
      const target = group === 'chart' ? chart : group === 'compare' ? compare : s.notes;
      target[key] = e.target.value;
      if (group === 'chart' && key === 'relation') {
        if (chart.relation === 'trend') { chart.year = '*'; chart.type = 'line'; chart.measure = 'count'; }
        if (chart.relation === 'category') { chart.year = String(table(chart.table).years.at(-1)); chart.category = '*'; chart.type = 'bar'; chart.measure = 'count'; }
        if (chart.relation === 'share') {
          if (table(chart.table).rows.length <= 1) {
            const multi = tables().find(v => v.rows.length > 1);
            if (multi) { chart.table = multi.id; chart.category = '*'; chart.metric = multi.metrics[0]; chartBoundFrom = ''; }
          }
          chart.measure = 'share';
          chart.type = 'bar';
        }
      }
      if (group === 'chart' && key === 'table') { chart.category = '*'; chart.metric = table(chart.table).metrics[0]; chart.year = '*'; chartBoundFrom = ''; }
      if (group === 'compare' && key === 'a') { compare.category = table(compare.a).rows[0].category; compare.metric = table(compare.a).metrics[0]; compare.year = String(table(compare.a).years.at(-1)); }
      if (group === 'compare' && key === 'b') { compare.bCategory = table(compare.b).rows[0].category; }
      if (save() && group !== 'notes') render();
      else if (s.step === 6 && $('#completeness')) $('#completeness').outerHTML = missingView();
    }
  });

  document.addEventListener('click', e => {
    const insideDetails = e.target.closest('details.inquiry-access, details.route-access, details.work-menu');
    closePopovers(insideDetails);

    const dlg = $('#chartDialog');
    if (dlg && e.target === dlg) { closeChartDialog(); return; }

    const refJump = e.target.closest('[data-ref-jump]');
    if (refJump) {
      e.preventDefault();
      const idx = refJump.dataset.refJump;
      const target = document.getElementById('reference-' + idx);
      if (target) {
        document.querySelectorAll('.ref-para.is-highlighted').forEach(p => p.classList.remove('is-highlighted'));
        target.classList.add('is-highlighted');
        target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      return;
    }

    const expandSaved = e.target.closest('[data-expand-chart]');
    if (expandSaved) {
      const list = s.submission ? s.submission.charts : s.charts;
      const c = inquiry.savedChart(list, expandSaved.dataset.expandChart);
      if (c) openChartDialog(c);
      return;
    }

    const expandLive = e.target.closest('[data-expand-live]');
    if (expandLive) {
      const list = s.submission ? s.submission.charts : s.charts;
      const activeSaved = s.submission ? inquiry.resolveSavedChart(list, selectedChartId) : null;
      const cfg = activeSaved ? activeSaved.config : chart;
      const obs = activeSaved ? activeSaved.observation : (s.notes.chartObservation || '尚未填写个人观察');
      openChartDialog({ id: 'live', config: { ...cfg, title: cfg.title || '当前草稿证据图' }, data: db.series(cfg), observation: obs });
      return;
    }

    const route = e.target.closest('[data-go]');
    if (route) { closePopovers(); return go(Number(route.dataset.go)); }

    const locate = e.target.closest('[data-locate]');
    if (locate) {
      const [stepStr, key] = locate.dataset.locate.split('|');
      const step = Number(stepStr);
      if (step !== s.step) go(step);
      const findTarget = () =>
        document.querySelector(`[data-field="${key}"],[data-notes="${key}"],[data-action="${key}"],#${key}`) ||
        (key === 'chartObservation' ? document.querySelector('[data-chart="relation"]') : null);
      const f = findTarget();
      if (f) { f.scrollIntoView({ block: 'center', behavior: 'smooth' }); f.focus(); }
      return;
    }

    const summaryOpen = e.target.closest('[data-summary-chart]');
    if (summaryOpen) { summaryChartId = summaryOpen.dataset.summaryChart; render(); return; }

    const evidenceChart = e.target.closest('[data-evidence-chart]');
    if (evidenceChart) {
      closePopovers();
      selectedChartId = evidenceChart.dataset.evidenceChart;
      if (s.step !== 3) go(3);
      openChart(selectedChartId);
      return;
    }

    const use = e.target.closest('[data-use-evidence]');
    if (use && !s.submission) { closePopovers(); return useEvidence(s.evidence[Number(use.dataset.useEvidence)]); }

    const ce = e.target.closest('[data-compare-evidence]');
    if (ce && !s.submission) {
      closePopovers();
      const v = s.evidence[Number(ce.dataset.compareEvidence)];
      return useComparison(v.table, table(v.table).rows[v.row]?.category, v.metric);
    }

    const cc = e.target.closest('[data-compare-chart]');
    if (cc && !s.submission) {
      closePopovers();
      const c = s.charts.find(v => v.id === cc.dataset.compareChart)?.config;
      if (c) return useComparison(c.table, c.category === '*' ? table(c.table).rows[0].category : c.category, c.metric);
    }

    const cite = e.target.closest('[data-cite]');
    if (cite && !s.submission) {
      const [kind, i] = cite.dataset.cite.split(':');
      const text = kind === 'evidence'
        ? citation(s.evidence[Number(i)], true)
        : kind === 'chart'
          ? `图${Number(i) + 1}《${s.charts[Number(i)].config.title}》（${s.charts[Number(i)].config.table}）`
          : `${s.chain.tableA} × ${s.chain.tableB} / ${s.chain.comparison.category} / ${yoyFormulaLine(s.chain.comparison)}`;
      const cur = (s.notes.conclusion || '').trimEnd();
      s.notes.conclusion = (cur ? cur + '\n' : '') + '〔' + text + '〕';
      save();
      const f = $('[data-field="conclusion"]');
      if (f) { f.value = s.notes.conclusion; f.focus(); }
      note('引用已加入个人结论，可继续补充自己的论证。');
      return;
    }

    const trace = e.target.closest('[data-trace]');
    if (trace) {
      closePopovers();
      const v = (s.submission || s).evidence[Number(trace.dataset.trace)];
      if (!v) return;
      activeTable = v.table; selectedCell = { ...v };
      if (s.step !== 2) go(2); else render();
      document.getElementById(`${v.table}-${v.row}-${v.year}-${v.metric}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      return;
    }

    const cell = e.target.closest('[data-cell]');
    if (cell && !s.submission) {
      const [id, ri, year, metric] = cell.dataset.cell.split('|');
      selectedCell = { table: id, row: Number(ri), year: Number(year), metric, value: table(id).rows[ri].values[year][metric] };
      document.querySelectorAll('.cell.chosen').forEach(el => el.classList.remove('chosen'));
      cell.classList.add('chosen');
      const info = $('#cellInfo');
      if (info) { info.textContent = '已选中 · ' + citation(selectedCell, true) + '（单位、范围与出处自动保存）'; info.classList.add('is-selected'); }
      return;
    }

    const shelf = e.target.closest('[data-table]');
    if (shelf) { activeTable = shelf.dataset.table; render(); return; }

    const tab = e.target.closest('[data-tab]');
    if (tab) { endTab = tab.dataset.tab; render(); return; }

    const del = e.target.closest('[data-delete-chart]');
    if (del && !s.submission) {
      const idx = Number(del.dataset.deleteChart);
      const removed = s.charts.splice(idx, 1)[0];
      if (removed && selectedChartId === removed.id) selectedChartId = null;
      save(); render(); return;
    }

    const open = e.target.closest('[data-chart-open]');
    if (open) { openChart(open.dataset.chartOpen); return; }

    const action = e.target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    if (action === 'closeDialog') return closeChartDialog();
    if (action === 'export') { closePopovers(); return exportHtml(); }
    if (action === 'exportJson') { closePopovers(); return download('鉴往知来-呈卷快照.json', JSON.stringify(s.submission, null, 2), 'application/json'); }
    if (action === 'nextChapter') return host.nextChapter();
    if (action === 'newPreview') return host.newPreview();
    if (action === 'review' && s.submission) return go(7);
    if (action === 'mission') { mission = true; render(); return; }
    if (action === 'downloadAttachment' && s.attachment) { closePopovers(); return download(s.attachment.name, Uint8Array.from(atob(s.attachment.contentBase64), c => c.charCodeAt(0)), s.attachment.type); }
    if (/^back[2345]$/.test(action)) return go(Number(action.at(-1)));
    if (s.submission && /^to[2-6]$/.test(action)) return go(Number(action.at(-1)));
    if (s.submission && !['zoomIn', 'zoomOut'].includes(action)) return;
    if (action === 'claim') { s.claimed = Date.now(); advance(1); }
    if (action === 'light' && !s.started) { s.started = Date.now(); resumeTimer(); log('点炉入定 · 300秒无AI'); if (save()) render(); }
    if (action === 'seal') {
      if (remaining() > 0) return note('香尚未尽。');
      if (!requireFields(s.initial, ['claim', 'reason', 'need'])) return;
      checkpoint();
      s.initialSeal = { at: Date.now(), durationMs: 300000, answers: structuredClone(s.initial) };
      log('初判封存');
      advance(2);
    }
    if (action === 'to2') advance(2);
    if (action === 'zoomIn' || action === 'zoomOut') { zoom = Math.min(1.5, Math.max(.85, zoom + (action === 'zoomIn' ? .1 : -.1))); render(); }
    if (action === 'excerpt') {
      if (!selectedCell) return note('先点选原表中的一个数值单元格。');
      const n = $('#excerptNote').value.trim();
      if (!n) { $('#excerptNote')?.focus(); return note('请填写取证用途与口径备注。'); }
      s.evidence.push({ ...selectedCell, note: n, packageVersion: pack.version, scope: table(selectedCell.table).scope, source: table(selectedCell.table).source, at: Date.now() });
      log('摘录：' + citation(selectedCell));
      if (save()) { stamp(); render(); note(`已存入个人证据簿（当前 ${s.evidence.length} 项）。`); }
    }
    if (action.startsWith('removeEvidence-')) { s.evidence.splice(Number(action.split('-')[1]), 1); save(); render(); }
    if (action === 'to3' && s.evidence.length >= 2) {
      if (!s.charts.length && !s.chartConfig?.relation) {
        const v = s.evidence[0];
        chart = { ...chart, table: v.table, category: table(v.table).rows[v.row]?.category || '*', metric: v.metric, year: '*' };
        chartBoundFrom = citation(v, true);
      }
      advance(3);
    }
    if (action === 'newChart') { selectedChartId = null; chart = { ...chart, title: '' }; s.notes.chartObservation = ''; chartBoundFrom = ''; save(); render(); }
    if (action === 'saveChart') saveChart();
    if (action === 'to4' && s.charts.length >= 2) {
      if (!s.chain) {
        const a = s.charts[0].config;
        const b = s.charts.find(c => c.config.table !== a.table)?.config;
        const bTableId = b?.table || tables().find(t => t.id !== a.table).id;
        compare = {
          ...compare,
          a: a.table,
          b: bTableId,
          category: a.category === '*' ? table(a.table).rows[0].category : a.category,
          bCategory: b && b.category !== '*' ? b.category : table(bTableId).rows[0].category,
          metric: a.metric,
          year: String(table(a.table).years.at(-1))
        };
      }
      advance(4);
    }
    if (action === 'saveChain') saveChain();
    if (action === 'to5' && saveChain()) advance(5);
    if (action === 'carryFurther' && s.step === 5 && s.chain?.further) {
      const cur = (s.notes.suggestion || '').trimEnd();
      s.notes.suggestion = (cur ? cur + '\n' : '') + '〔联卷待核查〕' + s.chain.further;
      save(); render(); note('已带入联卷待核查事项，可继续补充建议。');
    }
    if (action === 'to6' && requireFields(s.notes, ['decision', 'decisionReason', 'conclusion', 'suggestion'])) advance(6);
    if (action === 'generateAttachment') makeAttachment(new File([reportText()], '鉴往知来-个人报告.txt', { type: 'text/plain;charset=utf-8' }));
    if (action === 'submit') submit();
  });

  function pause(value) {
    document.body.classList.toggle('low', parent.state?.settings?.inkMotion === false || matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (paused === !!value) return;
    checkpoint(); paused = !!value; document.documentElement.classList.toggle('pack-paused', paused); resumeTimer();
    if (!s.submission) save();
  }

  window.JianwangStage = {
    go,
    pause,
    syncAi: renderMonkey,
    conflict: () => { stale = true; $('#saveStatus').textContent = '其他标签已有更新 · 请刷新'; },
    applyAi: messages => { s.aiChat = messages; return save(); }
  };

  addEventListener('pagehide', () => { checkpoint(); if (!s.submission) save(); });
  setInterval(() => {
    if (s.step !== 1 || !s.started || s.initialSeal || paused) return;
    const t = remaining();
    if ($('#timer')) $('#timer').textContent = fmt(t);
    const b = $('[data-action="seal"]');
    if (b) { b.disabled = t > 0; b.textContent = t > 0 ? '香尽可封签 · ' + fmt(t) : '封存原始初判 · 开卷核数 →'; }
    if ($('#timerLabel')) $('#timerLabel').textContent = t ? '禁字诀 · AI 暂退' : '香尽待封签 · 禁字仍封';
  }, 250);

  // Reuse the precise three original hand-painted ember coordinates from Guanlan FX.
  const canvas = $('#fxCanvas'), ctx = canvas.getContext('2d');
  let animation;
  function drawEmbers(now) {
    animation = requestAnimationFrame(drawEmbers);
    if (paused || s.step !== 1 || document.body.classList.contains('low')) return;
    const w = innerWidth, h = innerHeight, dpr = Math.min(devicePixelRatio, 2);
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); }
    ctx.clearRect(0, 0, w, h);
    const r = $('#scene').getBoundingClientRect();
    if (s.started && remaining() === 0) return;
    [[.21083, .52763], [.21980, .52657], [.23056, .53082]].forEach(([u, v], i) => {
      const x = r.x + r.width * u, y = r.y + r.height * v, glow = ctx.createRadialGradient(x, y, 0, x, y, 4);
      glow.addColorStop(0, `rgba(255,196,118,${.45 + Math.sin(now * .0042 + i * 2.15) * .12})`);
      glow.addColorStop(1, 'rgba(218,52,18,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(x - 4, y - 4, 8, 8);
    });
  }

  checkpoint(); resumeTimer(); render(); animation = requestAnimationFrame(drawEmbers);
})();
