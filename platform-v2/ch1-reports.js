/* 卷一真实原典。Only transient reading filters; never writes course progress. */
(function (global) {
  'use strict';
  const data = global.DAOAN_CH1_REPORTS;
  const filters = { group: 'all', year: '', order: 'desc', search: '' };
  let context = '';
  const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const size = bytes => bytes < 1048576 ? `${(bytes / 1024).toFixed(0)} KiB` : `${(bytes / 1048576).toFixed(2)} MiB`;
  function selectCountry(country = '') {
    filters.group = ['de', 'us', 'dk', 'uk', 'fr'].includes(country) ? country : country ? 'intl' : 'all';
    filters.year = ''; filters.search = '';
    context = country && !['de', 'us', 'dk', 'uk', 'fr'].includes(country)
      ? '本批未含该国单国 PDF，可在 ITF 跨国年报与 WHO 全球报告中查找对应年份与章节（已提取数据见「逐年数据归档」）。' : '';
  }
  function render(host, options = {}) {
    host.innerHTML = `<section class="ch1r" aria-label="卷一真实原典资料库">
      <header class="sec-head ch1r-head"><div><p class="ch1r-kicker">卷一 · 五洲观澜 / 原典藏卷</p><h1 class="ink-h1">材料 · 典籍库</h1></div><button class="back-home-btn ch1r-back" type="button">${options.onBack ? '其他材料 →' : '← 返回主页'}</button></header>
      <div class="ch1r-layout"><aside class="ink-list ch1r-groups" aria-label="国家与机构分组">
        ${[{id:'all',label:'全部原典',count:data.count}, ...data.groups].map(g => `<button type="button" class="ink-list-btn" data-group="${g.id}" aria-pressed="false"><span class="ink-list-text"><span class="ink-list-main">${g.label}</span><span class="ink-list-sub">${g.id === 'all' ? '六方来卷 · 原件全藏' : ({de:'1970—2022 · 历年汇总',dk:'2013—2020 · 缺 2016',uk:'2013—2019 · 年度主要结果',us:'2013—2021 · 安全事实',fr:'2014—2023 · 结果简报',intl:'2013—2023 · ITF / WHO'})[g.id]}</span></span><span class="ink-list-meta">${g.count} 卷</span></button>`).join('')}
      </aside><div class="ch1r-content">
        <div class="ch1r-heading"><h2>五洲原典</h2><span>46 份 PDF · ${size(data.totalBytes)}</span></div>
        <div class="wukong-divider" aria-hidden="true"><img src="../wukong-ui-refs/08_ui_ornaments_icons/ui_divider_circle.png" alt=""></div>
        <p class="ch1r-note">46 份真实 PDF 原件留存本典籍库供查证与下载；提取的 43 国近十年结构化真实数据已全量接入卷一《五洲观澜》游戏（国内对照待定）。引用时请核对原件年份、统计范围与口径。</p>
        <p class="ch1r-context" ${context ? '' : 'hidden'}>${esc(context)}</p>
        <form class="ch1r-filters" role="search" onsubmit="return false">
          <label class="ch1r-search">检索藏卷<input type="search" placeholder="搜索国家、机构、年份或报告名" aria-label="搜索原典" value="${esc(filters.search)}"></label>
          <label>年份<select name="year" aria-label="筛选年份"><option value="">全部年份</option>${[...new Set(data.reports.map(r=>r.year))].sort((a,b)=>b-a).map(y=>`<option value="${y}">${y}</option>`).join('')}</select></label>
          <label>排序<select name="order" aria-label="年份排序"><option value="desc">由新至旧</option><option value="asc">由旧至新</option></select></label>
          <button class="ch1r-reset" type="button">重置</button>
        </form>
        <p class="ch1r-count" role="status" aria-live="polite"></p>
        <div class="ch1r-results"></div>
      </div></div></section>`;
    host.querySelector('.ch1r-back').onclick = options.onBack || (() => global.openView('home'));
    const year = host.querySelector('[name=year]'), order = host.querySelector('[name=order]');
    year.value = filters.year; order.value = filters.order;
    function update() {
      const query = filters.search.trim().toLocaleLowerCase();
      const rows = data.reports.filter(r => (filters.group === 'all' || r.group === filters.group)
        && (!filters.year || (r.yearStart <= Number(filters.year) && r.year >= Number(filters.year)))
        && (!query || `${r.title} ${r.originalFilename} ${r.period} ${r.institution || ''}`.toLocaleLowerCase().includes(query)))
        .sort((a,b) => (filters.order === 'asc' ? a.year - b.year : b.year - a.year) || a.id.localeCompare(b.id));
      host.querySelectorAll('[data-group]').forEach(b => { const active = b.dataset.group === filters.group; b.classList.toggle('active', active); b.setAttribute('aria-pressed', active); });
      const label = data.groups.find(g => g.id === filters.group)?.label || '全部原典';
      host.querySelector('.ch1r-count').textContent = `${label} · 当前 ${rows.length} / ${data.count} 卷`;
      host.querySelector('.ch1r-results').innerHTML = rows.length ? rows.map(r=>`<article class="ch1r-row">
        <div class="ch1r-year">${r.period}<small>${r.institution || r.category}</small></div>
        <div class="ch1r-detail"><h3>${esc(r.title)}</h3><p class="ch1r-filename" lang="en">${esc(r.originalFilename)}</p><span class="ch1r-meta">PDF · ${size(r.sizeBytes)}${r.sizeBytes >= 20 * 1048576 ? ' · 较大原卷' : ''}</span>
          <details class="ch1r-checksum"><summary>原件校验</summary><code>SHA-256 ${r.sha256}</code><span>${r.sizeBytes.toLocaleString()} 字节</span>${r.pdfHeaderOffset ? '<span>所供原件含上传封装前缀，保持原始字节。</span>' : ''}</details>
        </div>
        <div class="ch1r-actions"><a href="${r.url}" target="_blank" rel="noopener" aria-label="在线查阅 PDF（新标签）：${esc(r.title)}">在线查阅 PDF <span aria-hidden="true">↗</span></a><a href="${r.url}" download="${esc(r.originalFilename)}" aria-label="下载原件：${esc(r.title)}">下载原件 ↓</a></div>
      </article>`).join('') : '<div class="ch1r-empty">未找到相符藏卷。可更换国家、年份，或清空检索。</div>';
    }
    host.querySelectorAll('[data-group]').forEach(b => b.onclick = () => { filters.group = b.dataset.group; context = ''; host.querySelector('.ch1r-context').hidden = true; update(); global.DaoanSFX?.playNavClick(); });
    host.querySelector('input').oninput = e => { filters.search = e.target.value; update(); };
    year.onchange = () => { filters.year = year.value; update(); };
    order.onchange = () => { filters.order = order.value; update(); };
    host.querySelector('.ch1r-reset').onclick = () => { selectCountry(); render(host, options); host.querySelector('input').focus(); };
    update();
  }
  global.DaoanCh1Reports = { render, selectCountry, data };
})(window);
