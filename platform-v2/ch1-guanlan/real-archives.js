/* 五洲观澜 · 43 国真实国际原典编译层
 * 100% 源自 parent.DAOAN_CH1_ARCHIVES（即 platform-v2/assets/ch1-reports/country-archives.json）。
 * 严禁估算、补数或混用 ITF 2023 上半年暂定值为全年终值；所有数值、原文摘录与 PDF 页码均可一一溯源。
 */
'use strict';

const REGION_META = [
  { key: 'all', label: '全览', countLabel: '43 国', short: '五洲全览' },
  { key: 'europe', label: '欧洲', countLabel: '24 国', short: '欧洲 24 国' },
  { key: 'americas', label: '美洲', countLabel: '9 国', short: '美洲 9 国' },
  { key: 'apac', label: '亚太', countLabel: '7 国', short: '亚太 7 国' },
  { key: 'africa', label: '非洲', countLabel: '3 国', short: '非洲 3 国' }
];

const REGION_LABEL = {
  europe: '欧洲',
  americas: '美洲',
  apac: '亚太',
  africa: '非洲'
};

const SINGLE_REPORT_IDS = ['de', 'dk', 'uk', 'us', 'fr'];

const REGION_CAM_PRESETS = {
  all: { scale: 1, tx: 0, ty: 0 },
  europe: { scale: 3.1, tx: -1118, ty: -81 },
  americas: { scale: 1.26, tx: 164, ty: -58 },
  apac: { scale: 1.66, tx: -842, ty: -210 },
  africa: { scale: 1.85, tx: -471, ty: -243 }
};

// 仅存放地理经纬度、ISO3 多边形编码、所属区域与防碰撞标注偏移（零业务统计硬编码）
const GEO_43 = {
  // 欧洲 24 国
  de: { iso: 'DEU', region: 'europe', lon: 10.4, lat: 51.2, ovShow: true, ovOff: [-14, -15], zmOff: [-6, -9] },
  dk: { iso: 'DNK', region: 'europe', lon: 9.5, lat: 56.1, ovShow: false, ovOff: [6, -12], zmOff: [-4, -10] },
  uk: { iso: 'GBR', region: 'europe', lon: -2.0, lat: 54.0, ovShow: true, ovOff: [-36, -10], zmOff: [-14, -12] },
  fr: { iso: 'FRA', region: 'europe', lon: 2.2, lat: 46.6, ovShow: true, ovOff: [-32, 6], zmOff: [-14, 6] },
  se: { iso: 'SWE', region: 'europe', lon: 15.5, lat: 62.5, ovShow: true, ovOff: [12, -16], zmOff: [4, -10] },
  no: { iso: 'NOR', region: 'europe', lon: 9.0, lat: 61.5, ovShow: true, ovOff: [-28, -14], zmOff: [-18, -6] },
  nl: { iso: 'NLD', region: 'europe', lon: 5.3, lat: 52.2, ovShow: false, ovOff: [-14, -14], zmOff: [-14, -11] },
  es: { iso: 'ESP', region: 'europe', lon: -3.7, lat: 40.3, ovShow: true, ovOff: [-30, 14], zmOff: [0, 12] },
  it: { iso: 'ITA', region: 'europe', lon: 12.6, lat: 42.8, ovShow: true, ovOff: [6, 20], zmOff: [-8, 13] },
  at: { iso: 'AUT', region: 'europe', lon: 14.5, lat: 47.6, ovShow: false, ovOff: [10, 6], zmOff: [8, 1] },
  be: { iso: 'BEL', region: 'europe', lon: 4.5, lat: 50.6, ovShow: false, ovOff: [-18, -6], zmOff: [-24, -1] },
  cz: { iso: 'CZE', region: 'europe', lon: 15.5, lat: 49.8, ovShow: false, ovOff: [16, -6], zmOff: [10, -8] },
  fi: { iso: 'FIN', region: 'europe', lon: 25.8, lat: 63.0, ovShow: true, ovOff: [30, -12], zmOff: [16, -6] },
  gr: { iso: 'GRC', region: 'europe', lon: 22.0, lat: 39.2, ovShow: true, ovOff: [24, 16], zmOff: [16, 11] },
  hu: { iso: 'HUN', region: 'europe', lon: 19.4, lat: 47.2, ovShow: false, ovOff: [24, 2], zmOff: [20, 2] },
  is: { iso: 'ISL', region: 'europe', lon: -18.8, lat: 64.9, ovShow: true, ovOff: [-26, -12], zmOff: [-16, -6] },
  ie: { iso: 'IRL', region: 'europe', lon: -8.0, lat: 53.3, ovShow: false, ovOff: [-26, 2], zmOff: [-22, 2] },
  lt: { iso: 'LTU', region: 'europe', lon: 23.9, lat: 55.3, ovShow: false, ovOff: [28, -8], zmOff: [22, -6] },
  lu: { iso: 'LUX', region: 'europe', lon: 6.1, lat: 49.8, ovShow: false, ovOff: [-10, 10], zmOff: [-16, 6] },
  pl: { iso: 'POL', region: 'europe', lon: 19.1, lat: 52.1, ovShow: true, ovOff: [36, -6], zmOff: [14, -5] },
  pt: { iso: 'PRT', region: 'europe', lon: -8.2, lat: 39.6, ovShow: false, ovOff: [-26, 4], zmOff: [-24, 3] },
  rs: { iso: 'SRB', region: 'europe', lon: 20.9, lat: 44.1, ovShow: false, ovOff: [24, 12], zmOff: [22, 9] },
  si: { iso: 'SVN', region: 'europe', lon: 14.8, lat: 46.1, ovShow: false, ovOff: [6, 16], zmOff: [6, 12] },
  ch: { iso: 'CHE', region: 'europe', lon: 8.2, lat: 46.8, ovShow: false, ovOff: [-12, 12], zmOff: [-12, 10] },
  // 美洲 9 国
  us: { iso: 'USA', region: 'americas', lon: -98.5, lat: 39.5, ovShow: true, ovOff: [-42, 6], zmOff: [-26, 4] },
  ca: { iso: 'CAN', region: 'americas', lon: -106.0, lat: 56.5, ovShow: true, ovOff: [0, -20], zmOff: [0, -14] },
  mx: { iso: 'MEX', region: 'americas', lon: -102.0, lat: 23.6, ovShow: true, ovOff: [-46, 14], zmOff: [-32, 10] },
  cr: { iso: 'CRI', region: 'americas', lon: -84.0, lat: 9.9, ovShow: true, ovOff: [-58, 12], zmOff: [-42, 8] },
  jm: { iso: 'JAM', region: 'americas', lon: -77.3, lat: 18.1, ovShow: true, ovOff: [34, -14], zmOff: [24, -10] },
  co: { iso: 'COL', region: 'americas', lon: -73.8, lat: 4.5, ovShow: true, ovOff: [42, 6], zmOff: [28, 4] },
  cl: { iso: 'CHL', region: 'americas', lon: -71.0, lat: -35.5, ovShow: true, ovOff: [-42, 8], zmOff: [-28, 6] },
  ar: { iso: 'ARG', region: 'americas', lon: -64.5, lat: -34.5, ovShow: true, ovOff: [4, 26], zmOff: [0, 20] },
  uy: { iso: 'URY', region: 'americas', lon: -56.0, lat: -32.8, ovShow: true, ovOff: [42, -6], zmOff: [28, -4] },
  // 亚太 7 国
  jp: { iso: 'JPN', region: 'apac', lon: 138.2, lat: 36.5, ovShow: true, ovOff: [44, -8], zmOff: [28, -6] },
  kr: { iso: 'KOR', region: 'apac', lon: 127.8, lat: 36.3, ovShow: true, ovOff: [-8, -22], zmOff: [-14, -14] },
  au: { iso: 'AUS', region: 'apac', lon: 134.0, lat: -25.5, ovShow: true, ovOff: [0, 24], zmOff: [0, 16] },
  nz: { iso: 'NZL', region: 'apac', lon: 172.5, lat: -41.5, ovShow: true, ovOff: [-42, -12], zmOff: [-28, -8] },
  my: { iso: 'MYS', region: 'apac', lon: 102.2, lat: 4.0, ovShow: true, ovOff: [-46, 18], zmOff: [-30, 12] },
  kh: { iso: 'KHM', region: 'apac', lon: 105.0, lat: 12.6, ovShow: true, ovOff: [38, -8], zmOff: [26, -6] },
  il: { iso: 'ISR', region: 'apac', lon: 34.9, lat: 31.4, ovShow: true, ovOff: [34, 6], zmOff: [22, 4] },
  // 非洲 3 国
  ma: { iso: 'MAR', region: 'africa', lon: -6.8, lat: 31.8, ovShow: true, ovOff: [-42, 10], zmOff: [-28, 8] },
  za: { iso: 'ZAF', region: 'africa', lon: 24.5, lat: -29.0, ovShow: true, ovOff: [42, 12], zmOff: [26, 8] },
  ng: { iso: 'NGA', region: 'africa', lon: 8.2, lat: 9.5, ovShow: true, ovOff: [-44, 14], zmOff: [-28, 10] }
};

const PIECE_VBOX_OVERRIDES = {
  fr: '486 91 40 36',
  us: '148 92 172 86',
  no: '510 30 78 46',
  cn: '698 80 184 120'
};

// 二 · 归一：四大交通统计指标定义（单源定义，供环节 A 理解选择与终幕呈卷后统一解析）
const CORE_INDICATORS = [
  {
    key: 'total',
    title: '年度死亡总数',
    badge: '绝对指标',
    unit: '人',
    formula: '全年道路交通事故死亡总人数',
    denominator: '无分母（绝对总量）',
    focus: '反映事故总体规模与社会总损失，但受国家人口与交通体量影响极大，不宜直接用于跨国安全高低横向比较。',
    isCrossCountryStandard: false
  },
  {
    key: 'pop100k',
    title: '每十万人口死亡率',
    badge: '统一相对指标',
    unit: '人 / 10 万人',
    formula: '全年死亡人数 ÷ 总人口数 × 100,000',
    denominator: '总人口数（10 万人）',
    focus: '消除国家人口体量差异，衡量全民出行面临的人均道路致死风险，是 WHO 与 ITF 最常用的跨国横向对比基准。',
    isCrossCountryStandard: true
  },
  {
    key: 'veh10k',
    title: '每万辆机动车死亡率',
    badge: '车均相对指标',
    unit: '人 / 万辆车',
    formula: '全年死亡人数 ÷ 注册机动车总数 × 10,000',
    denominator: '注册机动车保有量（万辆）',
    focus: '衡量特定机动化水平下的车均运行安全水平（跨国对比时须留意美国用“每十万辆”而 ITF 用“每万辆”的 10 倍量纲差）。',
    isCrossCountryStandard: false
  },
  {
    key: 'vkt100m',
    title: '每亿车公里死亡率',
    badge: '里程相对指标',
    unit: '人 / 亿车公里',
    formula: '全年死亡人数 ÷ 车辆行驶总里程（亿车公里）',
    denominator: '车辆行驶总里程（VKT / VMT）',
    focus: '最精准反映实际道路行驶暴露风险，但许多国家缺乏全国车公里调查统计（且美国采用“每亿车英里 VMT”）。',
    isCrossCountryStandard: false
  }
];

const INDICATOR_DEF_OPTIONS = [
  { key: 'pop', label: '分母：总人口数 · 衡量全民人均出行暴露风险' },
  { key: 'veh', label: '分母：注册机动车数 · 衡量机动化车均运行风险' },
  { key: 'vkt', label: '分母：行驶总里程 · 衡量实际行驶距离暴露风险' }
];

const INDICATOR_MATCH_QS = [
  { key: 'pop100k', title: '每十万人口死亡率', expected: 'pop' },
  { key: 'veh10k', title: '每万辆机动车死亡率', expected: 'veh' },
  { key: 'vkt100m', title: '每亿车公里死亡率', expected: 'vkt' }
];

const TREND_DIRECTION_CHOICES = [
  { key: 'down', label: '整体下降', sub: '近十年死亡人数呈明显下行态势' },
  { key: 'rebound', label: '先降后反弹', sub: '中期走低，但 2020–2022 出现明显回升' },
  { key: 'up', label: '波动上升', sub: '近年死亡人数高于起始年基线' },
  { key: 'flat', label: '高位/平台波动', sub: '近十年小幅震荡、降幅有限' }
];

// 兼容旧 v3 存档 key
const SCALE_METRICS = {
  pop: { key: 'pop', title: '每十万人口率', panTitle: '人口率', label: '人 / 10万人', short: '以人为尺', desc: '消除人口体量差异，衡量居民人均道路风险' },
  veh: { key: 'veh', title: '注册车辆率', panTitle: '车辆率', label: '人 / 万辆车', short: '以车为尺', desc: '衡量机动化车队运行安全水平（留意万/十万辆差异）' },
  dist: { key: 'dist', title: '里程 / 十年降幅', panTitle: '里程·十年', label: '里程率 · 十年变化', short: '以距与时为尺', desc: '对照车公里/车英里风险与本国近十年纵向降幅' }
};

const LEGACY_UNIT_LABELS = {
  pop: '每十万人（人 / 10万人）',
  vehicles: '每万辆车（人 / 万辆车）',
  vkm: '每亿车公里（人 / 亿车公里）'
};

const LEGACY_COUNTRY_NAMES = {
  br: '巴西（旧版演示档）',
  in: '印度（旧版演示档）',
  cn: '中国（待定）'
};

const PRED_CHOICES = [
  { key: 'europe', label: '欧洲（北欧 / 西欧）', sub: '如挪威、丹麦、瑞士、英国等' },
  { key: 'americas', label: '美洲（北美 / 拉美）', sub: '如加拿大、美国、拉美诸国' },
  { key: 'apac', label: '亚太（东亚 / 大洋洲）', sub: '如日本、澳大利亚、以色列等' },
  { key: 'africa', label: '非洲（北非 / 撒哈拉以南）', sub: '如摩洛哥、南非、尼日利亚' }
];

const EXTRA_METRIC_LABELS = {
  injuries: '受伤人数',
  injuryCrashes: '伤亡事故起数',
  seriousInjuries: '重伤人数',
  hospitalisedInjuries: '住院伤者',
  fatalCrashes: '致死事故起数',
  allCasualties: '全部伤亡人数'
};

const ARCHIVE_DB = window.DAOAN_CH1_ARCHIVES || (typeof parent !== 'undefined' && parent && parent.DAOAN_CH1_ARCHIVES) || null;
const PEDAGOGY_DB = window.DAOAN_CH1_PEDAGOGY || null;

function parseArchiveNumber(raw, sourceId = '') {
  if (raw === null || raw === undefined) return null;
  const s = String(raw).trim().replace(/\u00a0/g, '').replace(/\s+/g, '');
  if (!s) return null;
  if (String(sourceId).startsWith('de-')) {
    if (/^\d{1,3}(\.\d{3})+$/.test(s)) return Number(s.replace(/\./g, ''));
    if (s.includes(',') && !s.includes('.')) return Number(s.replace(',', '.'));
  }
  if (s.includes(',') && !s.includes('.')) {
    if (/^\d{1,3}(,\d{3})+$/.test(s)) return Number(s.replace(/,/g, ''));
    return Number(s.replace(',', '.'));
  }
  const v = Number(s.replace(/,/g, ''));
  return Number.isFinite(v) ? v : null;
}

function pdfHref(url) {
  if (!url) return '';
  return url.startsWith('http') || url.startsWith('../') || url.startsWith('/') ? url : '../' + url;
}

function fmtCount(n) {
  if (n === null || n === undefined || !Number.isFinite(Number(n))) return '—';
  return Number(n).toLocaleString('en-US');
}

function computePolygonVBox(iso) {
  if (typeof world === 'undefined' || !Array.isArray(world)) return '0 0 1000 420';
  const shapes = world.filter(p => p.id === iso);
  if (!shapes.length) return '0 0 1000 420';
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  const re = /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g;
  for (const sh of shapes) {
    let m;
    while ((m = re.exec(sh.d)) !== null) {
      const x = Number(m[1]), y = Number(m[2]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  }
  if (!Number.isFinite(minX)) return '0 0 1000 420';
  const w = Math.max(12, maxX - minX);
  const h = Math.max(10, maxY - minY);
  const padX = Math.max(3, w * 0.16);
  const padY = Math.max(3, h * 0.16);
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const vw = Math.max(18, w + padX * 2);
  const vh = Math.max(15, h + padY * 2);
  return `${(cx - vw / 2).toFixed(1)} ${(cy - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
}

function buildRealCountries() {
  if (!ARCHIVE_DB || !Array.isArray(ARCHIVE_DB.countries) || !Array.isArray(ARCHIVE_DB.entries)) {
    throw new Error('未加载真实国际原典底库 DAOAN_CH1_ARCHIVES，无法初始化卷一 43 国数据。');
  }
  const sourceMap = new Map(ARCHIVE_DB.sources.map(src => [src.id, src]));
  const allCountryNames = ARCHIVE_DB.countries.map(c => ({
    id: c.id,
    names: (c.englishNames || []).map(n => n.toLowerCase()).filter(n => n.length > 4)
  }));
  const entriesByCountry = new Map();
  for (const e of ARCHIVE_DB.entries) {
    if (!entriesByCountry.has(e.countryId)) entriesByCountry.set(e.countryId, []);
    entriesByCountry.get(e.countryId).push(e);
  }

  function isCleanEvidence(cid, myNames, ev, unitOrLabel = '', entryFactsBlob = '', isMetric = false) {
    const sid = ev?.sourceId || '';
    if (!sid.startsWith('itf-')) return true;
    const q = (ev?.quote || '').toLowerCase();
    if (myNames.some(n => q.includes(n))) return true;
    if (unitOrLabel.includes('国别章')) {
      if (isMetric) return false; // 国别章正文若未明指本国名，避免邻国页串行，优先以跨国汇总表/最新年表为准
      for (const other of allCountryNames) {
        if (other.id === cid) continue;
        if (other.names.some(on => q.includes('in ' + on) || entryFactsBlob.includes('in ' + on))) {
          return false;
        }
      }
    }
    return true;
  }

  function metricPriority(m) {
    const sid = m.evidence?.sourceId || '';
    const unit = m.unit || '';
    if (!sid.startsWith('itf-') && !sid.startsWith('who-')) {
      if (unit.includes('法国本土')) return 100;
      if (unit.includes('法国含海外')) return 95;
      return 98;
    }
    if (unit.includes('最新年表')) return unit.includes('终值') ? 90 : 85;
    if (unit.includes('跨国汇总表') || unit.includes('风险率表')) {
      const yr = sourceMap.get(sid)?.year || 2000;
      return 50 + (yr - 2000);
    }
    if (sid.startsWith('who-')) return 45;
    return 10;
  }

  function enrichEvidence(ev) {
    const src = sourceMap.get(ev.sourceId) || {};
    return {
      sourceId: ev.sourceId,
      sourceTitle: src.title || ev.filename || ev.sourceId,
      sourceType: src.sourceType || ev.sourceId,
      filename: ev.filename || src.originalFilename || '',
      page: ev.page,
      url: ev.url,
      href: pdfHref(ev.url),
      quote: ev.quote || '',
      header: ev.header || '',
      headerPage: ev.headerPage || ev.page
    };
  }

  function inferScopeMeta(cid, bestFat, hasSingle) {
    const u = bestFat.unit || '';
    const sid = bestFat.evidence.sourceId || '';
    if (cid === 'fr') {
      return {
        token: u.includes('含海外') ? 'France (incl. overseas) · 30-day' : 'France mainland (ONISR) · 30-day',
        short: '法国本土 · 30日',
        label: '法国本土 ONISR 30天死亡终值（须区分含海外省口径）',
        boundaryTitle: '法国本土 vs 含海外',
        boundaryDesc: 'ONISR 报告同时披露法国本土（métropolitaine）与含海外省（outre-mer）两组死亡数，跨国并榜时须明示地域边界。'
      };
    }
    if (cid === 'uk') {
      return {
        token: sid.startsWith('uk-') ? 'Great Britain (STATS19) · 30-day' : 'United Kingdom (ITF) · 30-day',
        short: 'UK / GB · 30日',
        label: '事故后 30 日内死亡（须区分大不列颠 GB 与全英 UK 地域口径）',
        boundaryTitle: 'GB vs UK 地域口径',
        boundaryDesc: '英国单国原件 STATS19 统计大不列颠（GB，不含北爱尔兰），而 ITF 跨国汇总表统计全英（UK），两者存在约 50–70 人地域差额。'
      };
    }
    if (cid === 'de') {
      return {
        token: 'BASt / ITF 30-day definition',
        short: 'BASt 30日口径',
        label: 'BASt / ITF 事故后 30 日内死亡（留意德语千分位小数点 2.788）',
        boundaryTitle: 'BASt 德语千分位与 30 日',
        boundaryDesc: '德国 BASt 原表以小数点分千位（2.788 = 2,788 人）、逗号作小数点（3,9 = 3.9），阅读原件须先辨识数字格式与 30 日定义。'
      };
    }
    if (cid === 'us') {
      return {
        token: 'FARS / ITF 30-day definition',
        short: 'FARS 30日口径',
        label: '美国 FARS / ITF 事故后 30 日内死亡（留意英里 VMT 与十万辆车分母）',
        boundaryTitle: 'FARS 车英里与十万辆分母',
        boundaryDesc: '美国 NHTSA/FARS 单国报告使用「每亿车英里 (100M VMT)」与「每十万辆注册机动车」，与 ITF 常用十亿车公里/万辆车分母量纲不同。'
      };
    }
    if (cid === 'dk') {
      return {
        token: 'ITF / Denmark 30-day definition',
        short: '丹麦 · 30日口径',
        label: '事故后 30 日内死亡（单国年报 + ITF/WHO 跨年补齐）',
        boundaryTitle: '单国原件与 ITF/WHO 衔接',
        boundaryDesc: '丹麦单国年报缺 2016 年原卷，由 ITF 跨国表与 WHO 2023 补齐；对比时须同时标注原始报告年份与估算/实测属性。'
      };
    }
    return {
      token: u.includes('暂定') ? '30-day definition (provisional)' : '30-day definition (ITF)',
      short: u.includes('暂定') ? '30日 · 暂定值' : '30日 · ITF口径',
      label: u.includes('暂定')
        ? 'ITF 30 日死亡定义（该最新年标注为暂定值，后续版次可能修订）'
        : 'ITF 跨国协调 30 日死亡定义（事故后 30 日内因伤死亡）',
      boundaryTitle: '全年终值 vs 2023上半年',
      boundaryDesc: 'ITF 2023 仅收录部分国家 2023 上半年暂定数，严禁当作全年终值连线；同时须核对最新年表终值（final）与暂定值（provisional）标注。'
    };
  }

  const list = [];
  for (const cObj of ARCHIVE_DB.countries) {
    const cid = cObj.id;
    const geo = GEO_43[cid];
    const es = entriesByCountry.get(cid) || [];
    if (!geo || !es.length) continue;

    const myNames = (cObj.englishNames || []).map(n => n.toLowerCase());
    const fullMap = new Map();
    const ratePopMap = new Map();
    const rateMillionMap = new Map();
    const rateVehMap = new Map();
    const rateVktMap = new Map();
    const extrasByYear = new Map();
    let h1_2023 = null;
    const cleanFacts = [];
    const cleanNotes = [];
    const seenFactQuotes = new Set();
    const seenNoteQuotes = new Set();

    const sortedEs = [...es].sort((a, b) => b.year - a.year);
    for (const e of sortedEs) {
      const yr = e.year;
      const entryFactsBlob = (e.facts || []).map(f => (f.evidence?.quote || '').toLowerCase()).join(' ');
      const metrics = e.metrics || [];

      // 1) Full-year fatalities
      const fats = metrics.filter(m =>
        m.key === 'fatalities' &&
        isCleanEvidence(cid, myNames, m.evidence, m.unit || '', entryFactsBlob, true)
      );
      if (fats.length) {
        fats.sort((a, b) => metricPriority(b) - metricPriority(a));
        const best = fats[0];
        const val = parseArchiveNumber(best.value, best.evidence.sourceId);
        if (val !== null) {
          fullMap.set(yr, {
            year: yr,
            value: val,
            raw: String(best.value),
            unit: best.unit || '',
            yoy: best.yoy || '',
            isProvisional: (best.unit || '').includes('暂定'),
            evidence: enrichEvidence(best.evidence)
          });
        }
      }

      // 2) 2023 H1 provisional (strictly separate!)
      if (yr === 2023 && !h1_2023) {
        const h1 = metrics.find(m => m.key === 'firstHalfFatalities');
        if (h1) {
          const val = parseArchiveNumber(h1.value, h1.evidence.sourceId);
          if (val !== null) {
            h1_2023 = {
              year: 2023,
              value: val,
              raw: String(h1.value),
              unit: h1.unit || '人（仅2023上半年暂定值；不可作全年数）',
              evidence: enrichEvidence(h1.evidence)
            };
          }
        }
      }

      // 3) Fatality rates (keep exact original unit!)
      for (const m of metrics) {
        if (m.key !== 'fatalityRate') continue;
        if (!isCleanEvidence(cid, myNames, m.evidence, m.unit || '', entryFactsBlob)) continue;
        const val = parseArchiveNumber(m.value, m.evidence.sourceId);
        if (val === null) continue;
        const u = m.unit || '';
        const prio = metricPriority(m);
        const rec = {
          year: yr,
          value: val,
          raw: String(m.value),
          unit: u,
          prio,
          evidence: enrichEvidence(m.evidence)
        };
        if ((u.includes('十万人口') || u.includes('100k Pop')) && !u.includes('百万')) {
          if (!ratePopMap.has(yr) || prio > ratePopMap.get(yr).prio) ratePopMap.set(yr, rec);
        } else if (u.includes('百万人口')) {
          if (!rateMillionMap.has(yr) || prio > rateMillionMap.get(yr).prio) rateMillionMap.set(yr, rec);
        } else if (u.includes('注册机动车') || u.includes('10 000')) {
          if (!rateVehMap.has(yr) || prio > rateVehMap.get(yr).prio) rateVehMap.set(yr, rec);
        } else if (u.includes('车公里') || u.includes('VKT') || u.includes('车英里') || u.includes('VMT')) {
          if (!rateVktMap.has(yr) || prio > rateVktMap.get(yr).prio) rateVktMap.set(yr, rec);
        }
      }

      // 4) Extra verified metrics (injuries, injuryCrashes, seriousInjuries, etc.)
      for (const m of metrics) {
        if (!EXTRA_METRIC_LABELS[m.key]) continue;
        if (!isCleanEvidence(cid, myNames, m.evidence, m.unit || '', entryFactsBlob)) continue;
        const val = parseArchiveNumber(m.value, m.evidence.sourceId);
        if (val === null) continue;
        if (!extrasByYear.has(yr)) extrasByYear.set(yr, new Map());
        const ym = extrasByYear.get(yr);
        const prio = metricPriority(m);
        if (!ym.has(m.key) || prio > ym.get(m.key).prio) {
          ym.set(m.key, {
            key: m.key,
            label: EXTRA_METRIC_LABELS[m.key],
            year: yr,
            value: val,
            raw: String(m.value),
            unit: m.unit || '',
            prio,
            evidence: enrichEvidence(m.evidence)
          });
        }
      }

      // 5) Clean facts & notes
      for (const f of (e.facts || [])) {
        if (!f?.evidence?.quote) continue;
        if (!isCleanEvidence(cid, myNames, f.evidence, f.label || '', entryFactsBlob)) continue;
        const qk = f.evidence.quote.slice(0, 70);
        if (seenFactQuotes.has(qk)) continue;
        seenFactQuotes.add(qk);
        cleanFacts.push({ year: yr, label: f.label, summaryZh: f.summaryZh || '', evidence: enrichEvidence(f.evidence) });
      }
      for (const nt of (e.notes || [])) {
        if (!nt?.evidence?.quote) continue;
        if (!isCleanEvidence(cid, myNames, nt.evidence, nt.label || '', entryFactsBlob)) continue;
        const qk = nt.evidence.quote.slice(0, 70);
        if (seenNoteQuotes.has(qk)) continue;
        seenNoteQuotes.add(qk);
        cleanNotes.push({ year: yr, label: nt.label, summaryZh: nt.summaryZh || '', evidence: enrichEvidence(nt.evidence) });
      }
    }

    const allFullYears = [...fullMap.keys()].sort((a, b) => a - b);
    if (!allFullYears.length) continue;

    // 专注展示近十年连续年卷（优先 2013 起；若该国最晚年份早于 2015 则展示其全部可用完整年）
    const latestYear = allFullYears[allFullYears.length - 1];
    const recentYears = allFullYears.filter(y => y >= 2013);
    const seriesYears = recentYears.length >= 3 ? recentYears : allFullYears.slice(-10);
    const series = seriesYears.map(y => fullMap.get(y));
    const latestFull = fullMap.get(latestYear);

    const pickLatest = map => {
      if (!map.size) return null;
      const bestYr = Math.max(...map.keys());
      return map.get(bestYr);
    };
    const ratePop = pickLatest(ratePopMap);
    const rateMillion = pickLatest(rateMillionMap);
    const rateVeh = pickLatest(rateVehMap);
    const rateVkt = pickLatest(rateVktMap);
    const ratePopSeries = [...ratePopMap.keys()].sort((a, b) => a - b).map(y => ratePopMap.get(y));

    // Latest extra metrics (from latestYear, or most recent single-country report year if latestYear is ITF-only)
    const extraYear = extrasByYear.has(latestYear)
      ? latestYear
      : (extrasByYear.size ? Math.max(...extrasByYear.keys()) : null);
    const extraMetrics = extraYear ? [...extrasByYear.get(extraYear).values()] : [];

    // 10-year change (strictly from real series endpoints)
    const firstPt = series[0];
    const change10y = (firstPt && latestFull && firstPt.year !== latestFull.year && firstPt.value > 0)
      ? {
          fromYear: firstPt.year,
          toYear: latestFull.year,
          fromVal: firstPt.value,
          toVal: latestFull.value,
          pct: Number(((latestFull.value - firstPt.value) / firstPt.value * 100).toFixed(1))
        }
      : null;

    const scopeMeta = inferScopeMeta(cid, latestFull, !!cObj.hasSingleCountryReports);

    // Primary verified rate for Scene 1 (only if genuinely exists in PDF!)
    const primaryRate = ratePop || rateMillion || rateVkt || rateVeh || null;
    const primaryRateShort = primaryRate
      ? `${primaryRate.raw} (${primaryRate.year})`
      : '';
    const primaryRateToken = primaryRate
      ? `${primaryRate.raw} ${primaryRate.unit.split('（')[0].trim()} (${primaryRate.year})`
      : '';

    // Dynamic Scene 1 Proof Fields (STRICTLY only fields present in real PDF!)
    const proofFields = [
      {
        key: 'year',
        name: '最新完整年份',
        rune: '年份',
        tokenText: `${latestYear} (full year)`,
        short: String(latestYear),
        evidence: latestFull.evidence
      },
      {
        key: 'deaths',
        name: '全年死亡人数',
        rune: '亡数',
        tokenText: `${fmtCount(latestFull.value)} fatalities`,
        short: fmtCount(latestFull.value),
        evidence: latestFull.evidence
      },
      {
        key: 'scope',
        name: '统计口径',
        rune: '口径',
        tokenText: scopeMeta.token,
        short: scopeMeta.short,
        evidence: latestFull.evidence
      }
    ];
    if (primaryRate) {
      proofFields.push({
        key: 'rate',
        name: '实证风险率',
        rune: '风险率',
        tokenText: primaryRateToken,
        short: primaryRateShort,
        evidence: primaryRate.evidence
      });
    }

    // Build clickable token list: required answers + genuine contextual distractors from PDFs
    const proofTokens = proofFields.map((pf, idx) => ({
      idx,
      text: pf.tokenText,
      short: pf.short,
      role: pf.key,
      isTarget: true,
      explain: `${pf.name}（实证原值）`
    }));

    // Genuine distractor tokens from real PDFs (never fabricated!)
    if (h1_2023) {
      proofTokens.push({
        idx: proofTokens.length,
        text: `${fmtCount(h1_2023.value)} (2023 H1 provisional)`,
        short: `${fmtCount(h1_2023.value)} 半年`,
        role: 'h1_distractor',
        isTarget: false,
        explain: '2023 年上半年暂定值（仅半年数据，不可当作全年死亡总数）'
      });
    }
    const injMetric = extraMetrics.find(x => x.key === 'injuries' || x.key === 'injuryCrashes');
    if (injMetric) {
      proofTokens.push({
        idx: proofTokens.length,
        text: `${fmtCount(injMetric.value)} ${injMetric.key === 'injuries' ? 'injured' : 'injury crashes'} (${injMetric.year})`,
        short: `${fmtCount(injMetric.value)} 伤`,
        role: 'extra_distractor',
        isTarget: false,
        explain: `${injMetric.year} 年${injMetric.label}（背景伤情数，注意与死亡人数区分）`
      });
    } else if (firstPt && firstPt.year !== latestFull.year) {
      proofTokens.push({
        idx: proofTokens.length,
        text: `${fmtCount(firstPt.value)} fatalities (${firstPt.year})`,
        short: `${fmtCount(firstPt.value)} (${firstPt.year})`,
        role: 'earlier_year',
        isTarget: false,
        explain: `${firstPt.year} 年历史全年死亡人数（可用于近十年趋势对照，非最新完整年）`
      });
    }
    if (rateVeh && primaryRate !== rateVeh) {
      proofTokens.push({
        idx: proofTokens.length,
        text: `${rateVeh.raw} ${rateVeh.unit.split('（')[0].trim()} (${rateVeh.year})`,
        short: `${rateVeh.raw} 车率`,
        role: 'alt_rate',
        isTarget: false,
        explain: `${rateVeh.year} 年按注册机动车计算的相对风险率`
      });
    }

    const usedSourceIds = new Set([latestFull.evidence.sourceId]);
    series.forEach(pt => usedSourceIds.add(pt.evidence.sourceId));
    if (h1_2023) usedSourceIds.add(h1_2023.evidence.sourceId);
    if (ratePop) usedSourceIds.add(ratePop.evidence.sourceId);
    if (rateVeh) usedSourceIds.add(rateVeh.evidence.sourceId);
    if (rateVkt) usedSourceIds.add(rateVkt.evidence.sourceId);
    extraMetrics.forEach(em => usedSourceIds.add(em.evidence.sourceId));

    const sourceTypes = [...usedSourceIds]
      .map(id => sourceMap.get(id)?.sourceType || id)
      .filter(Boolean);

    const vbox = PIECE_VBOX_OVERRIDES[cid] || computePolygonVBox(geo.iso);
    const ped = PEDAGOGY_DB?.countries?.[cid] || null;

    // 汇总涉及本国的全部完整原版 PDF：
    // 1) 该国全部单国原件 PDF（直接从 ARCHIVE_DB.sources 按 group === cid 取齐，含扫描版原件，一卷不漏）；
    // 2) 全部包含该国的 ITF / WHO 完整原件 PDF（合集来自 ped.documents 与本国所有 entries 溯源）；
    // 3) 排序规则：单国原件排最前（按年份倒序），其后为 ITF / WHO 原件（按年份倒序）；
    // 4) 统一使用整份完整原件 fullHref（从封面原样打开，严禁拼接 #page= 提前剧透页码）。
    const docById = new Map();
    const registerSourceDoc = (src, pedDoc) => {
      if (!src && !pedDoc) return;
      const sid = src?.id || pedDoc?.sourceId;
      if (!sid || docById.has(sid)) return;
      const isSingle = src ? src.group === cid : !!pedDoc?.isSingleCountry;
      const url = src?.url || pedDoc?.url || '';
      if (!url) return;
      const year = src?.year || pedDoc?.year || 0;
      const period = src?.period || (year ? String(year) : '');
      const role = isSingle
        ? '单国官方原件'
        : sid.startsWith('who-')
          ? 'WHO 全球报告'
          : 'ITF 国际年报';
      docById.set(sid, {
        sourceId: sid,
        sourceType: src?.sourceType || pedDoc?.sourceType || role,
        year,
        period,
        title: src?.title || pedDoc?.filename || sid,
        filename: src?.originalFilename || pedDoc?.filename || `${sid}.pdf`,
        url,
        fullHref: pdfHref(url),
        href: pdfHref(url),
        pageCount: src?.pageCount || pedDoc?.pageCount || 0,
        sizeBytes: src?.sizeBytes || 0,
        isSingleCountry: isSingle,
        docRole: role
      });
    };

    // 先纳入本国全部单国官方原件
    for (const src of ARCHIVE_DB.sources) {
      if (src.group === cid) registerSourceDoc(src, null);
    }
    // 再纳入 ped.documents 中记录的本国原件（补齐全部 ITF/WHO）
    for (const d of (ped?.documents || [])) {
      registerSourceDoc(sourceMap.get(d.sourceId) || null, d);
    }
    // 再补充 entries 中引用到的全部原件
    for (const e of es) {
      for (const item of [...(e.metrics || []), ...(e.facts || []), ...(e.notes || [])]) {
        const sid = item?.evidence?.sourceId;
        if (sid && !docById.has(sid)) registerSourceDoc(sourceMap.get(sid) || null, null);
      }
    }

    const documents = [...docById.values()].sort((a, b) => {
      if (a.isSingleCountry !== b.isSingleCountry) return a.isSingleCountry ? -1 : 1;
      if ((b.year || 0) !== (a.year || 0)) return (b.year || 0) - (a.year || 0);
      const aWho = a.sourceId.startsWith('who-') ? 1 : 0;
      const bWho = b.sourceId.startsWith('who-') ? 1 : 0;
      if (aWho !== bWho) return aWho - bWho;
      return a.sourceId.localeCompare(b.sourceId);
    });
    const conversion = ped?.conversion
      ? { ...ped.conversion, href: pdfHref(ped.conversion.url) }
      : null;

    list.push({
      id: cid,
      iso: geo.iso,
      name: cObj.label,
      en: (cObj.englishNames && cObj.englishNames[0]) || cid.toUpperCase(),
      region: geo.region,
      regionLabel: REGION_LABEL[geo.region],
      hasSingleReports: !!cObj.hasSingleCountryReports,
      lon: geo.lon,
      lat: geo.lat,
      ovShow: geo.ovShow,
      ovOff: geo.ovOff,
      zmOff: geo.zmOff,
      vbox,
      coverageNote: cObj.coverageNote || '',
      indexedPages: cObj.indexedPages || 0,
      entryCount: cObj.entryCount || es.length,
      latestYear,
      deaths: latestFull.value,
      deathsRaw: latestFull.raw,
      deathsUnit: latestFull.unit,
      deathsEvidence: latestFull.evidence,
      isLatestProvisional: latestFull.isProvisional,
      h1_2023,
      ratePop,
      rateMillion,
      rateVeh,
      rateVkt,
      primaryRate,
      ratePopSeries,
      extraMetrics,
      series,
      allFullYearsCount: allFullYears.length,
      change10y,
      scopeMeta,
      proofFields,
      proofTokens,
      documents,
      defaultDocId: documents[0]?.sourceId || '',
      conversion,
      contrastPeerId: ped?.contrastPeerId || (cid === 'no' ? 'us' : 'no'),
      facts: cleanFacts.slice(0, 6),
      notes: cleanNotes.slice(0, 4),
      sourceListText: sourceTypes.slice(0, 4).join('、') + (sourceTypes.length > 4 ? ` 等 ${sourceTypes.length} 份原典` : '')
    });
  }

  return list;
}

const COUNTRIES = buildRealCountries();
const PIECE_VBOX = Object.fromEntries([
  ...COUNTRIES.map(c => [c.id, c.vbox]),
  ['cn', PIECE_VBOX_OVERRIDES.cn]
]);

// 43 国全局实证统计（100% 由真实 COUNTRIES 实时归算，专供终幕复盘使用，呈卷前严禁透出）
const GLOBAL_43_STATS = (() => {
  const byDeathsDesc = [...COUNTRIES].sort((a, b) => b.deaths - a.deaths);
  const withRatePop = COUNTRIES.filter(c => c.ratePop && Number.isFinite(c.ratePop.value));
  const byRateAsc = [...withRatePop].sort((a, b) => a.ratePop.value - b.ratePop.value);
  const byRateDesc = [...withRatePop].sort((a, b) => b.ratePop.value - a.ratePop.value);
  const withDrop = COUNTRIES.filter(c => c.change10y && c.series.length >= 6);
  const byDropAsc = [...withDrop].sort((a, b) => a.change10y.pct - b.change10y.pct);
  const byDropDesc = [...withDrop].sort((a, b) => b.change10y.pct - a.change10y.pct);
  const withAnyTrend = COUNTRIES.filter(c => c.change10y && c.series.length >= 2);
  const regionCounts = {
    all: COUNTRIES.length,
    europe: COUNTRIES.filter(c => c.region === 'europe').length,
    americas: COUNTRIES.filter(c => c.region === 'americas').length,
    apac: COUNTRIES.filter(c => c.region === 'apac').length,
    africa: COUNTRIES.filter(c => c.region === 'africa').length
  };
  const h1Count = COUNTRIES.filter(c => !!c.h1_2023).length;
  return {
    totalCountries: COUNTRIES.length,
    regionCounts,
    h1Count,
    withRatePopCount: withRatePop.length,
    withTrendCount: withAnyTrend.length,
    withoutRatePop: COUNTRIES.filter(c => !c.ratePop).map(c => c.name),
    topDeaths: byDeathsDesc.slice(0, 5),
    lowestRates: byRateAsc.slice(0, 5),
    highestRates: byRateDesc.slice(0, 5),
    topDrops: byDropAsc.slice(0, 5),
    topRebounds: byDropDesc.filter(c => c.change10y.pct > 0).slice(0, 5),
    lowestRegionKey: 'europe'
  };
})();
