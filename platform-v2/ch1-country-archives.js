/* Country/year reading interface for Chapter 1 real PDF archives.
 * Read-only view: never writes course progress, saves, or AI lock state.
 */
(function (g) {
  'use strict';
  const db = g.DAOAN_CH1_ARCHIVES;
  const api = g.DaoanCh1Reports;
  if (!db || !api) return;

  const originalRender = api.render;
  const originalSelect = api.selectCountry;
  const f = { country: 'all', year: '', query: '', order: 'desc' };

  const PRIMARY_IDS = ['de', 'dk', 'uk', 'us', 'fr'];
  const FOCUS_IDS = ['jp', 'se', 'au', 'kr', 'nz', 'no', 'nl', 'es', 'it', 'ca', 'br', 'in', 'cn'];
  const QUICK_ITF_IDS = ['jp', 'se', 'au', 'kr', 'nl', 'es', 'it', 'no'];

  const LABELS = {
    fatalities: '全年死亡人数',
    injuries: '受伤人数',
    seriousInjuries: '重伤人数',
    hospitalisedInjuries: '住院伤者',
    allCasualties: '伤亡总人数',
    injuryCrashes: '伤亡事故',
    fatalCrashes: '致死事故',
    fatalityRate: '相对风险率',
    estimatedFatalities: 'WHO 估计死亡',
    firstHalfFatalities: '上半年死亡 · 暂定（非全年）',
  };

  const STANDARD_KEYS = [
    'fatalities',
    'injuries',
    'seriousInjuries',
    'hospitalisedInjuries',
    'allCasualties',
    'injuryCrashes',
    'fatalCrashes',
    'fatalityRate',
    'estimatedFatalities',
    'firstHalfFatalities',
  ];

  const CORE_CHECK_KEYS = ['fatalities', 'injuries', 'seriousInjuries', 'injuryCrashes', 'fatalityRate'];

  const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  const countryById = new Map(db.countries.map(c => [c.id, c]));
  const srcById = new Map(db.sources.map(s => [s.id, s]));
  const country = id => countryById.get(id);
  const src = id => srcById.get(id);

  function refs(ev) {
    const s = src(ev.sourceId);
    if (!s) return '';
    return `<div class="ch1a-citations"><span>${esc(s.sourceType)} · ${esc(ev.filename)} · PDF p.${ev.page}</span><a href="${esc(ev.url)}" target="_blank" rel="noopener">直达原 PDF 第 ${ev.page} 页 ↗</a><a href="${esc(s.url)}" download="${esc(ev.filename)}">下载原件 ↓</a></div>`;
  }

  function proof(ev) {
    return `<blockquote lang="en">${esc(ev.quote)}</blockquote>${ev.header ? `<p class="ch1r-filename">原表表头（PDF p.${ev.headerPage || ev.page}）：${esc(ev.header)}</p>` : ''}${refs(ev)}`;
  }

  function renderCountryOptions() {
    const primary = db.countries.filter(c => PRIMARY_IDS.includes(c.id));
    const focus = db.countries.filter(c => FOCUS_IDS.includes(c.id));
    const others = db.countries.filter(c => !PRIMARY_IDS.includes(c.id) && !FOCUS_IDS.includes(c.id));
    const opt = c => `<option value="${c.id}">${esc(c.label)} · ${c.entryCount ? `${c.entryCount} 年` : '未收录数据表'}</option>`;
    return `<option value="all">全部国家（${db.stats.countries} 国）</option>` +
      `<optgroup label="五国单国原件 + ITF/WHO 补齐">${primary.map(opt).join('')}</optgroup>` +
      `<optgroup label="卷一五洲重点关注（ITF 拆解 / 边界披露）">${focus.map(opt).join('')}</optgroup>` +
      `<optgroup label="其余 ITF 成员国（逐年拆解）">${others.map(opt).join('')}</optgroup>` +
      `<option value="intl">ITF / WHO 跨国总体趋势（12 份）</option>`;
  }

  api.selectCountry = function (id = '') {
    originalSelect(id);
    f.country = country(id) ? id : 'all';
    f.year = '';
    f.query = '';
  };

  api.render = function (host, options = {}) {
    const groups = [
      { id: 'all', label: '五洲全览', sub: `${db.stats.countries} 国 · ${db.stats.countryYears} 个年卷` },
      ...PRIMARY_IDS.map(id => country(id)).filter(Boolean).map(c => ({
        id: c.id,
        label: c.label,
        sub: `${c.entryCount} 个年份 · 单国 + 跨国`,
      })),
      { id: 'intl', label: 'ITF · WHO 总体趋势', sub: '12 份跨国报告 · 原文摘要' },
    ];

    const quickCountries = QUICK_ITF_IDS.map(id => country(id)).filter(Boolean);

    host.innerHTML = `<section class="ch1r" aria-label="卷一逐年真实数据归档">
      <header class="sec-head ch1r-head">
        <div>
          <p class="ch1r-kicker">卷一 · 五洲观澜 / 国家 → 年份</p>
          <h1 class="ink-h1">材料 · 典籍库</h1>
        </div>
        <button type="button" class="back-home-btn ch1r-back">${options.onBack ? '其他材料 →' : '← 返回主页'}</button>
      </header>
      <div class="ch1r-layout">
        <aside class="ink-list ch1r-groups" aria-label="国家与机构归档导航">
          ${groups.map(c => `<button type="button" class="ink-list-btn" data-group="${c.id}"><span class="ink-list-text"><span class="ink-list-main">${esc(c.label)}</span><span class="ink-list-sub">${esc(c.sub)}</span></span></button>`).join('')}
          <div class="ch1a-quick">
            <p class="ch1a-quick-title">ITF 跨国拆解 · 重点国别</p>
            <div class="ch1a-quick-list">
              ${quickCountries.map(c => `<button type="button" class="ch1a-quick-btn" data-quick="${c.id}">${esc(c.label)}</button>`).join('')}
            </div>
          </div>
          <p class="ch1r-note">其余 30+ 成员国请在右侧下拉筛选。数据 100% 源自 PDF 原文，未列出不估算补数。</p>
        </aside>
        <div class="ch1r-content">
          <div class="ch1r-heading">
            <h2>五洲原典</h2>
            <span>${db.stats.reports} 份 PDF · ${db.stats.pages.toLocaleString()} 页 · ${db.stats.metrics.toLocaleString()} 条实证指标</span>
          </div>
          <div class="wukong-divider" aria-hidden="true"><img src="../wukong-ui-refs/08_ui_ornaments_icons/ui_divider_circle.png" alt=""></div>
          <p class="ch1r-note">按「国家 → 年份」逐年提取 46 份真实原卷核心指标与结构要点，已全量驱动卷一《五洲观澜》43 国七幕交互与五洲星图（46 份原件 PDF 留存本典籍库供随时查证，国内对照待定）。不同地域口径（GB vs UK、法国本土 vs 含海外）及版次修订并列明示。</p>
          <div class="ch1a-tabs" role="tablist" aria-label="查阅模式">
            <button type="button" class="sub-btn active" aria-pressed="true">逐年数据归档</button>
            <button type="button" class="sub-btn" data-originals aria-pressed="false">原件 PDF 藏卷</button>
          </div>
          <form class="ch1r-filters" role="search">
            <label>国家<select name="country" aria-label="筛选国家">${renderCountryOptions()}</select></label>
            <label>数据年份<select name="year" aria-label="筛选年份"></select></label>
            <label class="ch1r-search">检索原文<input type="search" aria-label="搜索原典" placeholder="国家、原数值、口径或报告名" value="${esc(f.query)}"></label>
            <label>排序<select name="order" aria-label="年份排序"><option value="desc">由新至旧</option><option value="asc">由旧至新</option></select></label>
            <button type="button" class="ch1r-reset">重置</button>
          </form>
          <p class="ch1r-count" role="status" aria-live="polite"></p>
          <p class="ch1r-context ch1a-cov" hidden></p>
          <div class="ch1r-results"></div>
        </div>
      </div>
    </section>`;

    host.querySelector('form').onsubmit = e => e.preventDefault();
    host.querySelector('.ch1r-back').onclick = options.onBack || (() => g.openView('home'));
    host.querySelector('[data-originals]').onclick = () => {
      originalSelect(f.country === 'all' ? '' : f.country);
      originalRender(host, options);
      const bar = document.createElement('div');
      bar.className = 'ch1a-tabs';
      const backBtn = document.createElement('button');
      backBtn.type = 'button';
      backBtn.className = 'sub-btn';
      backBtn.textContent = '← 按年份查看已提取归档内容';
      backBtn.onclick = () => api.render(host, options);
      const origBtn = document.createElement('button');
      origBtn.type = 'button';
      origBtn.className = 'sub-btn active';
      origBtn.textContent = '原件 PDF 藏卷';
      origBtn.setAttribute('aria-pressed', 'true');
      bar.append(backBtn, origBtn);
      const note = host.querySelector('.ch1r-note');
      if (note) note.after(bar);
      else host.querySelector('.ch1r-content').prepend(bar);
    };

    const cs = host.querySelector('[name=country]');
    const ys = host.querySelector('[name=year]');
    const os = host.querySelector('[name=order]');
    const covEl = host.querySelector('.ch1a-cov');
    cs.value = f.country;
    os.value = f.order;

    function refreshYears() {
      const vals = f.country === 'intl'
        ? db.internationalSummaries.map(s => s.reportYear)
        : db.entries.filter(e => f.country === 'all' || e.countryId === f.country).map(e => e.year);
      ys.innerHTML = '<option value="">全部年份</option>' +
        [...new Set(vals)].sort((a, b) => b - a).map(y => `<option value="${y}">${y} 年</option>`).join('');
      ys.value = f.year;
    }

    function renderEntry(e, openByDefault) {
      const cLabel = country(e.countryId)?.label || e.countryId;
      const presentCards = [];
      for (const k of STANDARD_KEYS) {
        const m = e.metrics.find(item => item.key === k);
        if (m) presentCards.push(m);
      }
      const missingCore = CORE_CHECK_KEYS
        .filter(k => !e.metrics.some(m => m.key === k))
        .map(k => LABELS[k]);
      const isH1Only = !e.metrics.some(m => m.key === 'fatalities') && e.metrics.some(m => m.key === 'firstHalfFatalities');
      const primaryBadge = isH1Only
        ? '仅 2023 上半年暂定 · 非全年'
        : `${e.metrics.length} 条指标 · ${e.sourceIds.length} 份来源`;

      const metricsHtml = presentCards.length
        ? `<div class="ch1a-metrics">${presentCards.map(m => {
            const s = src(m.evidence.sourceId);
            return `<div>
              <span>${esc(LABELS[m.key] || m.key)}</span>
              <div class="ch1a-val-row">
                <strong>${esc(m.value)}</strong>
                ${m.yoy ? `<em class="ch1a-yoy">${esc(m.yoy)}</em>` : ''}
              </div>
              <small>${esc(m.unit)}</small>
              <a href="${esc(m.evidence.url)}" target="_blank" rel="noopener">${esc(s ? s.sourceType : m.evidence.sourceId)} · p.${m.evidence.page} ↗</a>
            </div>`;
          }).join('')}</div>`
        : '<p class="ch1r-note">该年份原件为方法说明或纯图无文本层 PDF，未直接提取核心数值；请点击下方来源查阅原件。</p>';

      const missingHtml = missingCore.length
        ? `<p class="ch1a-missing">原报告该年未直接列出或为图表项：${esc(missingCore.join('、'))}（零估算补数）</p>`
        : '';

      const factsHtml = e.facts.length
        ? e.facts.slice(0, 5).map(v => `<div class="ch1a-fact">
            <b>${esc(v.label)}</b>
            ${v.summaryZh ? `<p class="ch1a-summary-zh">${esc(v.summaryZh)}</p>` : ''}
            ${proof(v.evidence)}
          </div>`).join('')
        : '<p class="ch1r-note">该年份未从文本层直接检出结构分布段落（可能位于图表页或跨国汇总简表），可展开下方跨国原页索引查阅原文。</p>';

      const notesHtml = e.notes.length
        ? e.notes.slice(0, 4).map(v => `<div class="ch1a-fact">
            <b>${esc(v.label)}</b>
            ${v.summaryZh ? `<p class="ch1a-summary-zh">${esc(v.summaryZh)}</p>` : ''}
            ${proof(v.evidence)}
          </div>`).join('')
        : '<p class="ch1r-note">不同报告版次的修订值、地域范围（如 GB 与 UK、法国本土与含海外）与 30 天口径请核对原表脚注。</p>';

      const allMetricsHtml = e.metrics.length
        ? e.metrics.map(m => `<div class="ch1a-fact">
            <b>${esc(LABELS[m.key] || m.key)}：${esc(m.value)} ${esc(m.unit)}${m.yoy ? `（${esc(m.yoy)}）` : ''}</b>
            ${proof(m.evidence)}
          </div>`).join('')
        : '<p class="ch1r-note">该年份原件未提供可直接核验的年度计数表。</p>';

      const sourcesLine = e.sourceIds
        .map(id => src(id))
        .filter(Boolean)
        .map(s => `${esc(s.sourceType)} · ${esc(s.originalFilename)}（${s.pageCount} 页）`)
        .join('；');

      return `<details class="ch1a-year" ${openByDefault ? 'open' : ''} data-archive-country="${esc(e.countryId)}" data-archive-year="${e.year}">
        <summary>
          <span>${e.year}</span>
          <strong>${esc(cLabel)}</strong>
          <small>${esc(primaryBadge)}</small>
        </summary>
        <div class="ch1a-body">
          ${metricsHtml}
          ${missingHtml}
          <h4>结构分布要点 · 原文循证</h4>
          ${factsHtml}
          <h4>当年趋势与政策 / 口径注记</h4>
          ${notesHtml}
          <details class="ch1a-all">
            <summary>全部 ${e.metrics.length} 条可溯源指标与原文依据（含多版次对照）</summary>
            ${allMetricsHtml}
          </details>
          <p class="ch1r-filename">来源卷宗：${sourcesLine}</p>
        </div>
      </details>`;
    }

    function update() {
      host.querySelectorAll('[data-group]').forEach(b => {
        const active = b.dataset.group === f.country;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
      host.querySelectorAll('[data-quick]').forEach(b => {
        const active = b.dataset.quick === f.country;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });

      const result = host.querySelector('.ch1r-results');
      const count = host.querySelector('.ch1r-count');
      const q = f.query.trim().toLowerCase();
      const match = v => !q || JSON.stringify(v).toLowerCase().includes(q);

      if (f.country === 'intl') {
        covEl.hidden = true;
        const list = db.internationalSummaries.filter(s => (!f.year || s.reportYear === +f.year) && match(s));
        count.textContent = `跨国总体趋势 · ${list.length} 份报告原文摘要（所供 WHO 2023 原件仅含丹麦单页）`;
        result.innerHTML = list.map(s => {
          const sr = src(s.sourceId);
          return `<article class="ch1a-year">
            <h3>${esc(sr ? sr.sourceType : s.sourceId)} · ${esc(sr ? sr.title : '')}</h3>
            <p class="ch1r-note">${esc(s.scope)}</p>
            ${s.excerpts.map(proof).join('')}
          </article>`;
        }).join('') || '<p class="ch1r-empty">未找到相符的跨国报告摘要。</p>';
        return;
      }

      const cObj = country(f.country);
      if (cObj && cObj.coverageNote) {
        covEl.textContent = cObj.coverageNote;
        covEl.hidden = false;
      } else {
        covEl.hidden = true;
      }

      const rows = db.entries
        .filter(e => (f.country === 'all' || e.countryId === f.country) && (!f.year || e.year === +f.year) && match({ ...e, country: country(e.countryId)?.label }))
        .sort((a, b) => (f.order === 'desc' ? b.year - a.year : a.year - b.year) || a.countryId.localeCompare(b.countryId));

      count.textContent = `${cObj ? cObj.label : '五洲全览'} · 共 ${rows.length} 个国家年份条目 · 点击年卷展开核查原文与 PDF 页码`;

      const slice = rows.slice(0, f.country === 'all' ? 60 : 1000);
      // Prefer auto-opening the latest FULL-YEAR entry (so provisional H1-only 2023 doesn't hide 2022 full data)
      let openIdx = slice.findIndex(e => e.metrics.some(m => m.key === 'fatalities'));
      if (openIdx < 0) openIdx = 0;

      result.innerHTML = slice.length
        ? slice.map((e, i) => renderEntry(e, i === openIdx)).join('')
        : '<p class="ch1r-empty">本批原件未确证该国家/年份的可核验统计表；严守零编造原则，不估算补数。</p>';

      if (f.country === 'all' && rows.length > 60) {
        result.insertAdjacentHTML('beforeend', `<p class="ch1r-note">全览先呈现前 60 卷（共 ${rows.length} 卷）；请通过上方「国家」或「数据年份」筛选查看全部归档。</p>`);
      }

      if (f.country !== 'all') {
        const ix = db.countryPageIndex.filter(x => x.countryId === f.country && match(x));
        if (ix.length) {
          result.insertAdjacentHTML('beforeend', `<details class="ch1a-index">
            <summary>跨国报告国别原页索引 · ${ix.length} 页（ITF / WHO 原页直达）</summary>
            <p class="ch1r-note">按报告版次与页码索引该国全部国别专章与数据表行，支持一键跳转原 PDF 核对表格脚注。</p>
            ${ix.slice(0, 120).map(x => {
              const s = src(x.sourceId);
              const lines = x.excerpts ? x.excerpts.slice(0, 2) : (x.excerpt ? [x.excerpt] : []);
              return `<article class="ch1a-fact">
                <b>${esc(s ? s.sourceType : x.sourceId)} · ${x.countryHeading ? '国别专章' : '国别数据行'} · p.${x.page}</b>
                ${lines.map(t => `<blockquote lang="en">${esc(t)}</blockquote>`).join('')}
                ${refs({ sourceId: x.sourceId, filename: s ? s.originalFilename : '', page: x.page, url: (s ? s.url : '') + '#page=' + x.page })}
              </article>`;
            }).join('')}
            ${ix.length > 120 ? `<p class="ch1r-note">其余 ${ix.length - 120} 条索引详见 JSON 总库。</p>` : ''}
          </details>`);
        }
      }
    }

    host.querySelectorAll('[data-group]').forEach(b => {
      b.onclick = () => {
        f.country = b.dataset.group;
        f.year = '';
        cs.value = f.country;
        refreshYears();
        update();
        g.DaoanSFX?.playNavClick();
      };
    });
    host.querySelectorAll('[data-quick]').forEach(b => {
      b.onclick = () => {
        f.country = b.dataset.quick;
        f.year = '';
        cs.value = f.country;
        refreshYears();
        update();
        g.DaoanSFX?.playNavClick();
      };
    });
    cs.onchange = () => { f.country = cs.value; f.year = ''; refreshYears(); update(); };
    ys.onchange = () => { f.year = ys.value; update(); };
    os.onchange = () => { f.order = os.value; update(); };
    host.querySelector('input').oninput = e => { f.query = e.target.value; update(); };
    host.querySelector('.ch1r-reset').onclick = () => { api.selectCountry(); api.render(host, options); };

    refreshYears();
    update();
  };

  api.archive = db;
})(window);
