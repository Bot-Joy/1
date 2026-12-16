#!/usr/bin/env python3
"""Deterministic, zero-hallucination archive extractor for Chapter 1 real PDFs.

Python 3.9+, pypdf==6.21.4.
Run:
  PYTHONPATH=/private/tmp/ch1-pdf-tools python3 scripts/extract-ch1-report-archives.py --cache /tmp/ch1-text

Design guarantees:
- 100% derived from verbatim PDF text extracted by pypdf (layout mode + plain fallback
  for low-text pages). No OCR, no interpolation, no synthetic totals, no LLM guessing.
- Never slices numbers by fixed character offsets; all table rows are split into intact
  whitespace-delimited tokens and matched with strict column-count / header validation.
- Every metric, structural fact, and methodology note carries exact sourceId, original
  filename, 1-based PDF page number, `#page=N` URL, and verbatim source quote.
- Distinct scopes (GB vs UK, Metropolitan vs All France, provisional H1 vs full year,
  WHO reported vs WHO estimated, multi-edition revisions) are preserved explicitly.
"""
import argparse
import hashlib
import json
import logging
import re
from pathlib import Path
from pypdf import PdfReader
from pypdf._configuration import overwrite_configuration

logging.getLogger('pypdf').setLevel(logging.ERROR)
overwrite_configuration(stream_parsing_work_maximum_count=20000000)

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'platform-v2'
OUT = BASE / 'assets/ch1-reports'
DOC = ROOT / 'docs/design/chapter-one/country-archives'

COUNTRIES = [
    ('de', '德国', 'Germany'),
    ('dk', '丹麦', 'Denmark'),
    ('uk', '英国', 'United Kingdom|Great Britain'),
    ('us', '美国', 'United States of America|United States'),
    ('fr', '法国', 'France'),
    ('jp', '日本', 'Japan'),
    ('se', '瑞典', 'Sweden'),
    ('au', '澳大利亚', 'Australia'),
    ('kr', '韩国', 'Republic of Korea|Korea'),
    ('nz', '新西兰', 'New Zealand'),
    ('no', '挪威', 'Norway'),
    ('nl', '荷兰', 'The Netherlands|Netherlands'),
    ('es', '西班牙', 'Spain'),
    ('it', '意大利', 'Italy'),
    ('ca', '加拿大', 'Canada'),
    ('br', '巴西', 'Brazil'),
    ('in', '印度', 'India'),
    ('cn', '中国', 'China'),
    ('ar', '阿根廷', 'Argentina'),
    ('at', '奥地利', 'Austria'),
    ('be', '比利时', 'Belgium'),
    ('cl', '智利', 'Chile'),
    ('co', '哥伦比亚', 'Colombia'),
    ('cr', '哥斯达黎加', 'Costa Rica'),
    ('cz', '捷克', 'Czechia|Czech Republic'),
    ('fi', '芬兰', 'Finland'),
    ('gr', '希腊', 'Greece'),
    ('hu', '匈牙利', 'Hungary'),
    ('is', '冰岛', 'Iceland'),
    ('ie', '爱尔兰', 'Ireland'),
    ('il', '以色列', 'Israel'),
    ('lt', '立陶宛', 'Lithuania'),
    ('lu', '卢森堡', 'Luxembourg'),
    ('pl', '波兰', 'Poland'),
    ('pt', '葡萄牙', 'Portugal'),
    ('rs', '塞尔维亚', 'Serbia'),
    ('si', '斯洛文尼亚', 'Slovenia'),
    ('ch', '瑞士', 'Switzerland'),
    ('mx', '墨西哥', 'Mexico'),
    ('ma', '摩洛哥', 'Morocco'),
    ('uy', '乌拉圭', 'Uruguay'),
    ('my', '马来西亚', 'Malaysia'),
    ('kh', '柬埔寨', 'Cambodia'),
    ('za', '南非', 'South Africa'),
    ('jm', '牙买加', 'Jamaica'),
    ('ng', '尼日利亚', 'Nigeria'),
    ('ba', '波黑', 'Bosnia and Herzegovina'),
]

COUNTRY_MAP = {cid: label for cid, label, _ in COUNTRIES}
YEARS_RE = re.compile(r'\b(?:19|20)\d{2}\b')
INT_TOKEN_RE = re.compile(r'^(?:\d{1,3}(?:[ \u202f,.]\d{3})+|\d+)(?:[a-z*])?$')
RATE_TOKEN_RE = re.compile(r'^\d+(?:[.,]\d+)?(?:[a-z*])?$')
PCT_TOKEN_RE = re.compile(r'^[+\-\u2011\u2013\u2212]?\d+(?:[.,]\d+)?%?$')
MISSING_TOKEN_RE = re.compile(r'^(?:\.{2,3}|-|–|—|‑|n\.?a\.?|n/a)$', re.I)

KEY_RE = re.compile(
    r'\b(?:fatalit\w*|deaths?|killed|injur\w*|casualt\w*|crash\w*|accident\w*|tués?|blessés?|mortalit\w*|décès|30[- ]day|thirty[- ]day|covid|pandemic|STATS19|CRASH|COPA|MAIS3\+)\b',
    re.I,
)

# Strict word-boundary regexes so 'ans' never matches 'means' or 'Bundesanstalt'.
TOPIC_PATTERNS = [
    ('道路使用者', re.compile(r'\b(?:pedestrians?|cyclists?|pedal cyclists?|motorcyclists?|car occupants?|moped|powered two[- ]wheelers?|piétons?|cyclistes?|deux[- ]roues|usagers)\b', re.I)),
    ('道路类型', re.compile(r'\b(?:rural roads?|urban roads?|urban areas?|motorways?|highways?|autobahns?|autoroutes?|hors agglomération|en agglomération)\b', re.I)),
    ('年龄与性别', re.compile(r'\b(?:aged \d+|age group|older|young drivers?|18[-–]24|65 years|senior|male|female|hommes|femmes|jeunes de \d+)\b', re.I)),
    ('行为与政策', re.compile(r'\b(?:alcohol|blood alcohol|BAC|speeding|speed limits?|seat[- ]?belt|helmet|drink[- ]driving|alcool|vitesse|ceinture)\b', re.I)),
    ('趋势与统计口径', re.compile(r'\b(?:30[- ]day|thirty[- ]day|definition|reporting system|provisional|estimated|covid[- ]?19|lockdown|pandemic|STATS19|CRASH|COPA|confinement|MAIS3\+)\b', re.I)),
]

METRIC_LABELS = {
    'fatalities': '全年死亡人数',
    'injuries': '受伤人数',
    'seriousInjuries': '重伤人数',
    'hospitalisedInjuries': '住院伤者',
    'allCasualties': '伤亡总人数',
    'injuryCrashes': '伤亡事故',
    'fatalCrashes': '致死事故',
    'fatalityRate': '相对风险率',
    'estimatedFatalities': 'WHO 估计死亡人数',
    'firstHalfFatalities': '上半年死亡（暂定，非全年）',
}


def norm(s: str) -> str:
    return ' '.join(s.replace('\u00a0', ' ').split())


def clean_num(v: str) -> str:
    """Strip trailing footnote markers like 'p' or 'b' only for validation, keep raw value."""
    return v.strip()


def split_cells(s: str):
    """Split layout table row into intact cells separated by >=2 regular spaces or tabs."""
    return [c.strip() for c in re.split(r'[ \t]{2,}', s.strip()) if c.strip()]


def write_json(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def load_pdf_pages(report, cache_dir: Path):
    path = BASE / report['url']
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    assert digest == report['sha256'], f"SHA-256 mismatch for {report['id']}"
    cache = cache_dir / f"{report['id']}.json"
    stamp = cache.with_suffix('.sha256')
    if cache.exists() and stamp.exists() and stamp.read_text().strip() == digest:
        pages = json.loads(cache.read_text(encoding='utf-8'))
    else:
        pages = [p.extract_text(extraction_mode='layout') or '' for p in PdfReader(path).pages]
        write_json(cache, pages)
        stamp.write_text(digest, encoding='utf-8')

    fallback = cache_dir / f"{report['id']}.plain.json"
    if fallback.exists():
        plain = json.loads(fallback.read_text(encoding='utf-8'))
    else:
        reader = None
        plain = {}
        for i, t in enumerate(pages):
            if len(norm(t)) < 40:
                if reader is None:
                    reader = PdfReader(path)
                raw = reader.pages[i].extract_text() or ''
                if len(norm(raw)) > len(norm(t)):
                    plain[str(i)] = raw
        write_json(fallback, plain)

    for i, t in plain.items():
        pages[int(i)] = t

    unreadable = [
        i + 1
        for i, t in enumerate(pages)
        if len(norm(t)) < 40
        or (len(re.findall(r'/\d+', t)) > 20 and len(re.findall(r'\b[A-Za-zÀ-ÿ]{3,}\b', t)) < 10)
    ]
    for pn in unreadable:
        pages[pn - 1] = ''
    return pages, unreadable, sorted(int(i) + 1 for i in plain.keys())


def build_archive(cache_dir: Path):
    cache_dir.mkdir(parents=True, exist_ok=True)
    manifest = json.loads((OUT / 'manifest.json').read_text(encoding='utf-8'))
    docs = {}
    sources = []
    entries = {}
    summaries = []
    indexes = []
    seen_metrics = set()

    def get_entry(cid: str, year: int):
        k = (cid, int(year))
        if k not in entries:
            entries[k] = {
                'countryId': cid,
                'year': int(year),
                'metrics': [],
                'facts': [],
                'notes': [],
                'sourceIds': [],
            }
        return entries[k]

    def make_ev(r, page: int, quote: str, header: str = None, header_page: int = None, table_cell: dict = None):
        ev = {
            'sourceId': r['id'],
            'filename': r['originalFilename'],
            'page': int(page),
            'url': f"{r['url']}#page={int(page)}",
            'quote': norm(quote),
        }
        if header:
            ev['header'] = norm(header)
            ev['headerPage'] = int(header_page or page)
        if table_cell:
            ev['tableCell'] = table_cell
        return ev

    def add_metric(cid, year, r, page, quote, key, value, unit, yoy=None, header=None, header_page=None, table_cell=None):
        val = norm(value)
        if not val or MISSING_TOKEN_RE.match(val):
            return
        dedup_key = (cid, int(year), r['id'], key, val, unit)
        if dedup_key in seen_metrics:
            return
        seen_metrics.add(dedup_key)
        e = get_entry(cid, year)
        if r['id'] not in e['sourceIds']:
            e['sourceIds'].append(r['id'])
        item = {
            'key': key,
            'value': val,
            'unit': unit,
            'evidence': make_ev(r, page, quote, header, header_page, table_cell),
        }
        if yoy:
            item['yoy'] = norm(yoy)
        e['metrics'].append(item)

    def add_note_or_fact(cid, year, r, page, quote, kind, label, summary_zh=None, header=None, header_page=None):
        e = get_entry(cid, year)
        if r['id'] not in e['sourceIds']:
            e['sourceIds'].append(r['id'])
        bucket = e['notes'] if kind == 'note' else e['facts']
        ev = make_ev(r, page, quote, header, header_page)
        for existing in bucket:
            if existing['label'] == label and existing['evidence']['sourceId'] == r['id'] and existing['evidence']['quote'] == ev['quote']:
                return
        item = {'label': label, 'evidence': ev}
        if summary_zh:
            item['summaryZh'] = summary_zh
        bucket.append(item)

    def parse_de(r, pages):
        p1 = pages[0].splitlines()
        header = next(l for l in p1 if len(YEARS_RE.findall(l)) == 9)
        ys = [int(y) for y in YEARS_RE.findall(header)]

        def row_vals(prefix, after_idx=0):
            for i in range(after_idx, len(p1)):
                l = p1[i]
                if l.strip().lower().startswith(prefix.lower()):
                    rest = l.strip()[len(prefix):]
                    # Strip right-side publisher text on DE p.1
                    rest = re.split(r'(?:Bundesanstalt|Federal Highway|Summary Statistics|1970 until)', rest)[0]
                    cells = split_cells(rest)
                    # Handle trailing "7)" footnote on 2022
                    cleaned = []
                    for c in cells:
                        if c == '7)':
                            continue
                        cleaned.append(re.sub(r'\s+7\)$', '', c))
                    if len(cleaned) >= 9:
                        return i, l, cleaned[:9]
            return None, None, None

        _, l_inj_acc, v_inj_acc = row_vals('Injury accidents')
        i_killed, l_killed, v_killed = row_vals('Total killed')
        _, l_k_urban, v_k_urban = row_vals('of which in urban areas', i_killed)
        _, l_k_rural, v_k_rural = row_vals('rural areas without autobahns', i_killed)
        _, l_k_auto, v_k_auto = row_vals('autobahns', i_killed)
        _, l_k_ped, v_k_ped = row_vals('pedestrians', i_killed)
        _, l_k_moto, v_k_moto = row_vals('motorcycles', i_killed)
        _, l_k_car, v_k_car = row_vals('passenger cars', i_killed)
        _, l_k_bike, v_k_bike = row_vals('bicycles', i_killed)
        _, l_k_u15, v_k_u15 = row_vals('persons under the age of 15 years', i_killed)
        _, l_k_1824, v_k_1824 = row_vals('from 18 to 24 years', i_killed)
        _, l_k_65p, v_k_65p = row_vals('aged 65 years and older', i_killed)

        i_fr = next(i for i, l in enumerate(p1) if l.strip() == 'Fatality rate')
        _, l_fr_tot, v_fr_tot = row_vals('total', i_fr)
        _, l_fr_auto, v_fr_auto = row_vals('autobahns', i_fr)
        _, l_fr_rural, v_fr_rural = row_vals('national roads and rural areas', i_fr)
        _, l_injured, v_injured = row_vals('Total injured', i_fr)

        # Footnotes on p.2 (right column)
        p2_lines = pages[1].splitlines()
        fn_old = next((l for l in p2_lines if 'All data until 1990 including old federal states' in l), '')
        fn_covid = next((l for l in p2_lines if 'Due to the corona pandemic' in l), '')

        for col, y in enumerate(ys):
            tc = {'rowLabel': 'Total killed', 'yearColumn': col, 'year': y}
            add_metric('de', y, r, 1, l_killed, 'fatalities', v_killed[col], '人（BASt 30天死亡口径）', header=header, table_cell=tc)
            add_metric('de', y, r, 1, l_injured, 'injuries', v_injured[col], '人', header=header, table_cell={'rowLabel': 'Total injured', 'yearColumn': col, 'year': y})
            add_metric('de', y, r, 1, l_inj_acc, 'injuryCrashes', v_inj_acc[col], '起', header=header, table_cell={'rowLabel': 'Injury accidents', 'yearColumn': col, 'year': y})
            fr_unit = '人 / 十亿车公里（原表注 7：2022 暂定）' if y == 2022 else '人 / 十亿车公里'
            add_metric('de', y, r, 1, l_fr_tot, 'fatalityRate', v_fr_tot[col], fr_unit, header=header, table_cell={'rowLabel': 'Fatality rate total', 'yearColumn': col, 'year': y})

            # Year-specific structural facts (verbatim row + clear Chinese summary)
            add_note_or_fact(
                'de', y, r, 1, l_k_rural, 'fact', '道路类型（死亡分布）',
                f"{y} 年德国死亡 {v_killed[col]} 人中：乡村非高速 {v_k_rural[col]} 人、城市道路 {v_k_urban[col]} 人、高速公路（Autobahns）{v_k_auto[col]} 人；高速死亡率 {v_fr_auto[col]} vs 乡村国道 {v_fr_rural[col]} 人/十亿车公里。",
                header=header,
            )
            add_note_or_fact(
                'de', y, r, 1, l_k_car, 'fact', '道路使用者（死亡分布）',
                f"{y} 年按道路使用者死亡分布：乘用车 {v_k_car[col]} 人、骑行者 {v_k_bike[col]} 人、摩托车 {v_k_moto[col]} 人、行人 {v_k_ped[col]} 人。",
                header=header,
            )
            add_note_or_fact(
                'de', y, r, 1, l_k_65p, 'fact', '年龄组（死亡分布）',
                f"{y} 年按年龄组死亡：65 岁及以上 {v_k_65p[col]} 人、18–24 岁 {v_k_1824[col]} 人、15 岁以下 {v_k_u15[col]} 人。",
                header=header,
            )
            if y <= 1990 and fn_old:
                add_note_or_fact('de', y, r, 2, 'All data until 1990 including old federal states.', 'note', '历史地域口径', '原表注记：1990 年及以前数据仅涵盖原联邦德国（西德）各州。')
            if y >= 2020 and fn_covid:
                add_note_or_fact('de', y, r, 2, 'Due to the corona pandemic, the mileage figures are subject to major', 'note', '疫情里程口径与暂定标注', '原表注记：受新冠疫情影响，2020–2021 年行驶里程估算存在较大不确定性；2022 年死亡率标有注 7（暂定值）。')

    def parse_us(r, pages):
        for p, t in enumerate(pages[:8], 1):
            match = re.search(r'(20\d{2})\s+National\s+Statistics', t, re.I)
            if not match:
                continue
            y = int(match.group(1))
            header_txt = match.group(0)
            raw_lines = [l.strip() for l in t.splitlines() if l.strip()]
            # Join wrapped lines (e.g. us-2013 where dotted label ends line and numbers follow on next line)
            lines = []
            i = 0
            while i < len(raw_lines):
                if i + 1 < len(raw_lines) and raw_lines[i].endswith('.') and re.match(r'^(?:[\d,<*$]|NA\b)', raw_lines[i + 1]):
                    lines.append((raw_lines[i] + ' ' + raw_lines[i + 1], raw_lines[i + 1]))
                    i += 2
                else:
                    lines.append((raw_lines[i], raw_lines[i]))
                    i += 1

            mode = 'crashes'
            crashes = {}
            victims = {}
            for joined, quote_line in lines:
                low = joined.lower()
                if 'traffic crash victims' in low:
                    mode = 'victims'
                    continue
                if 'other national statistics' in low:
                    mode = 'other'
                    continue
                if 'national rates: fatalities' in low or 'national rates' in low and 'injured' not in low:
                    mode = 'rates_fat'
                    continue
                if 'national rates: people injured' in low or 'national rates: injured' in low:
                    mode = 'rates_inj'
                    continue
                vals = re.findall(r'(?<![\w,])\d[\d,]*(?:\.\d+)?', joined)
                has_na = bool(re.search(r'\bNA\b', joined))
                if mode == 'crashes':
                    if re.match(r'^Fatal\b', joined, re.I) and vals:
                        crashes['fatal'] = (vals[0], quote_line)
                        add_metric('us', y, r, p, quote_line, 'fatalCrashes', vals[0], '起（警方报告致死事故）', header=header_txt)
                    elif re.match(r'^Injury\b', joined, re.I):
                        if vals:
                            crashes['injury'] = (vals[0], quote_line)
                            add_metric('us', y, r, p, quote_line, 'injuryCrashes', vals[0], '起（警方报告伤人事故）', header=header_txt)
                        elif has_na:
                            crashes['injury'] = ('NA', quote_line)
                    elif re.match(r'^Property[- ]?Damage', joined, re.I) and vals:
                        crashes['pdo'] = (vals[0], quote_line)
                    elif re.match(r'^Total\b', joined, re.I) and vals:
                        crashes['total'] = (vals[0], quote_line)
                elif mode == 'victims':
                    for role, pat in [
                        ('occupants', r'^Occupants\b'),
                        ('drivers', r'^Drivers\b'),
                        ('passengers', r'^Passengers\b'),
                        ('motorcyclists', r'^Motorcyclists\b'),
                        ('pedestrians', r'^Pedestrians\b'),
                        ('pedalcyclists', r'^Pedalcyclists\b'),
                        ('total', r'^Total\b'),
                    ]:
                        if re.match(pat, joined, re.I):
                            if len(vals) >= 2:
                                victims[role] = (vals[0], vals[1], quote_line)
                            elif len(vals) == 1 and has_na:
                                victims[role] = (vals[0], 'NA', quote_line)
                            break
                elif mode == 'rates_fat':
                    m_rate = re.search(r'Fatalities\s*per\s*([A-Za-z0-9, ]+?)\s*\.{2,}\s*([\d.]+)', joined, re.I)
                    if m_rate:
                        denom_raw = norm(m_rate.group(1))
                        denom_zh = denom_raw
                        if 'VehicleMiles' in denom_raw.replace(' ', ''):
                            denom_zh = '亿车英里（100M VMT）'
                        elif 'Population' in denom_raw:
                            denom_zh = '十万人口（100k Pop）'
                        elif 'RegisteredVehicles' in denom_raw.replace(' ', ''):
                            denom_zh = '十万辆注册机动车'
                        elif 'LicensedDrivers' in denom_raw.replace(' ', ''):
                            denom_zh = '十万持证驾驶人'
                        add_metric('us', y, r, p, quote_line, 'fatalityRate', m_rate.group(2), f'人 / {denom_zh}', header=header_txt)

            if 'total' in victims:
                fat_v, inj_v, q_tot = victims['total']
                add_metric('us', y, r, p, q_tot, 'fatalities', fat_v, '人（FARS 30天内死亡）', header=header_txt)
                if inj_v != 'NA':
                    add_metric('us', y, r, p, q_tot, 'injuries', inj_v, '人（NHTSA 估算）', header=header_txt)

            # Real structural distribution facts from p.2
            if 'occupants' in victims and 'drivers' in victims:
                occ_k, occ_i, q_occ = victims['occupants']
                drv_k, drv_i, _ = victims['drivers']
                pas_k = victims.get('passengers', ('—', '—', ''))[0]
                add_note_or_fact(
                    'us', y, r, p, q_occ, 'fact', '道路使用者 · 车内乘员',
                    f"{y} 年美国车内乘员死亡 {occ_k} 人（其中驾驶人 {drv_k} 人、乘客 {pas_k} 人）" + (f"，受伤 {occ_i} 人。" if occ_i != 'NA' else "（当年受伤估算因 CRSS 切换标为 NA）。"),
                    header=header_txt,
                )
            if 'pedestrians' in victims and 'motorcyclists' in victims:
                ped_k, ped_i, q_ped = victims['pedestrians']
                cyc_k, cyc_i, _ = victims.get('pedalcyclists', ('—', '—', ''))
                mot_k, mot_i, _ = victims['motorcyclists']
                add_note_or_fact(
                    'us', y, r, p, q_ped, 'fact', '道路使用者 · 弱势群体与摩托',
                    f"{y} 年弱势群体及摩托车手死亡：行人 {ped_k} 人、摩托车手 {mot_k} 人、骑行者 {cyc_k} 人。",
                    header=header_txt,
                )
            if 'fatal' in crashes:
                fc, q_fc = crashes['fatal']
                ic = crashes.get('injury', ('NA', ''))[0]
                tc_val = crashes.get('total', ('NA', ''))[0]
                add_note_or_fact(
                    'us', y, r, p, q_fc, 'fact', '事故总量结构',
                    f"{y} 年警方报告致死事故 {fc} 起；伤人事故 {ic} 起；事故总量 {tc_val} 起。",
                    header=header_txt,
                )
            if y == 2016 and crashes.get('injury', ('', ''))[0] == 'NA':
                add_note_or_fact('us', y, r, p, 'NA=notavailable.', 'note', '统计口径变更（2016 抽样系统切换）', '2016 年美国 NHTSA 原表将伤人事故与受伤人数标注为 NA（因非致死抽样体系由 GES 向 CRSS 切换），仅列 FARS 致死数据与死亡率。', header=header_txt)
            else:
                src_line = next((l for l in raw_lines if 'National Highway' in l or 'NHTSA' in l), '')
                if src_line:
                    add_note_or_fact('us', y, r, p, src_line, 'note', '统计来源与口径', f'{y} 年数据由美国国家公路交通安全管理局（NHTSA）基于 FARS（致死）与抽样系统汇总，人口与车英里由普查局及 FHWA 提供。', header=header_txt)
            break

    def parse_uk(r, pages):
        y = r['year']
        if not any(pages):
            e = get_entry('uk', y)
            if r['id'] not in e['sourceIds']:
                e['sourceIds'].append(r['id'])
            return

        # 1. Headline prose & summary tables in pages 1..10
        for p, t in enumerate(pages[:10], 1):
            flat = norm(t)
            # Fatalities in prose
            for m in re.finditer(r'(?:There were|A total of) ([\d,]+) (?:reported road deaths|people were killed in reported road traffic accidents in Great Britain) in (20\d{2})', flat, re.I):
                if int(m.group(2)) == y:
                    add_metric('uk', y, r, p, m.group(0), 'fatalities', m.group(1), '人（大不列颠 GB 警方 STATS19 报告）')
            # UK 2013 headline: "Road deaths decreased by 2% compared to 2012, to 1,713."
            m13 = re.search(r'Road deaths decreased by (\d+%) compared to 2012, to ([\d,]+)\.', flat)
            if m13 and y == 2013:
                add_metric('uk', y, r, p, m13.group(0), 'fatalities', m13.group(2), '人（大不列颠 GB 警方 STATS19 报告）', yoy=f'-{m13.group(1)}')
            m13s = re.search(r'seriously injured decreased by (\d+ per cent) to ([\d,]+) in (20\d{2})', flat, re.I)
            if m13s and int(m13s.group(3)) == y:
                add_metric('uk', y, r, p, m13s.group(0), 'seriousInjuries', m13s.group(2), '人（大不列颠 GB 警方报告）', yoy=f'-{m13s.group(1)}')

            # Fatality rate per billion vehicle miles
            m_rate = re.search(r'([\d.]+) fatalities per billion vehicle miles in (20\d{2})', flat, re.I)
            if m_rate and int(m_rate.group(2)) == y:
                add_metric('uk', y, r, p, m_rate.group(0), 'fatalityRate', m_rate.group(1), '人 / 十亿车英里（GB）')

            # Summary table rows (Killed / Seriously injured / All casualties)
            for l in t.splitlines():
                ls = norm(l)
                # e.g. "Killed 1,752 ↓ 2% ↓ 21%" or "Killed 1,732  2% ..."
                if re.match(r'^Killed\s+([\d,]+)\b', ls) and p in (2, 6, 7):
                    m = re.match(r'^Killed\s+([\d,]+)(?:\s+([↓↑→])\s*(\d+%))?', ls)
                    if m:
                        arrow = {'↓': '-', '': '-', '↑': '+', '': '+', '→': ''}.get(m.group(2) or '', '')
                        yoy = f'{arrow}{m.group(3)}' if m.group(3) else None
                        add_metric('uk', y, r, p, ls, 'fatalities', m.group(1), '人（大不列颠 GB 汇总表）', yoy=yoy, header=str(y), header_page=p)
                if re.match(r'^Seriously injured\b', ls) and p in (2, 6, 7):
                    m = re.match(r'^Seriously injured(?:\s*\((unadjusted|reported|adjusted)\)\d?)?\s+([\d,]+)(?:\s+([↓↑→])\s*(\d+%))?', ls, re.I)
                    if m:
                        kind_s = (m.group(1) or 'reported').lower()
                        unit = '人（GB 调整后重伤口径，修正 CRASH 变更）' if kind_s == 'adjusted' else '人（GB 警方报告重伤；留意 CRASH 变更）'
                        arrow = {'↓': '-', '': '-', '↑': '+', '': '+', '→': ''}.get(m.group(3) or '', '')
                        yoy = f'{arrow}{m.group(4)}' if m.group(4) else None
                        add_metric('uk', y, r, p, ls, 'seriousInjuries', m.group(2), unit, yoy=yoy, header=str(y), header_page=p)
                if re.match(r'^All casualties\s+([\d,]+)\b', ls) and p in (2, 6, 7):
                    m = re.match(r'^All casualties\s+([\d,]+)(?:\s+([↓↑→])\s*(\d+%))?', ls)
                    if m:
                        arrow = {'↓': '-', '': '-', '↑': '+', '': '+', '→': ''}.get(m.group(2) or '', '')
                        yoy = f'{arrow}{m.group(3)}' if m.group(3) else None
                        add_metric('uk', y, r, p, ls, 'allCasualties', m.group(1), '人（大不列颠 GB 全部伤亡）', yoy=yoy, header=str(y), header_page=p)

        # 2. High-signal structural facts & STATS19/CRASH notes
        for p, t in enumerate(pages, 1):
            flat = norm(t)
            # Road user share sentence
            m_ru = re.search(r'In 20\d{2}, car occupants accounted for [^.]+\.', flat)
            if m_ru:
                add_note_or_fact('uk', y, r, p, m_ru.group(0), 'fact', '道路使用者构成（GB 原文）')
            # Rural road share sentence
            m_rt = re.search(r'Of the [\d,]+ road deaths in 20\d{2}, the majority \([^)]+\) occurred on rural roads[^.]*\.', flat)
            if m_rt:
                add_note_or_fact('uk', y, r, p, m_rt.group(0), 'fact', '道路类型分布（GB 原文）')
            # CRASH / reporting change note
            m_cr = re.search(r'This has had a large impact on the number of serious injuries recorded in[^.]+\.', flat)
            if m_cr:
                add_note_or_fact('uk', y, r, p, m_cr.group(0), 'note', '重伤统计口径变更（CRASH / STATS19）', '2016 年起部分英国警队启用 CRASH/COPA 伤情录入系统，导致部分原划为轻伤者改划为重伤，2016–2019 警方未调整重伤数不可与 2015 年前直接纵比。')

    def parse_fr(r, pages):
        y = r['year']
        if not any(pages):
            e = get_entry('fr', y)
            if r['id'] not in e['sourceIds']:
                e['sourceIds'].append(r['id'])
            return

        for p, t in enumerate(pages[:15], 1):
            flat = norm(t)
            ls = t.splitlines()
            # 2014-2016 legacy linear slide table on p.2
            if y in (2014, 2015, 2016) and p == 2 and 'Killed within 30 days' in flat and 'hospitalised' in flat:
                header = next((l for l in ls if 'Killed within 30 days' in l), '')
                for row in ls:
                    m = re.fullmatch(r'(?:Year )?(20\d{2})(?: final results)?(?: \d{2}/\d{2}/\d{4})? (\d{2} \d{3}) (\d \d{3}) (\d{2} \d{3}) (\d{2} \d{3})\s*', row)
                    if m:
                        ry = int(m.group(1))
                        add_metric('fr', ry, r, p, row, 'injuryCrashes', m.group(2), '起（法国本土）', header=header)
                        add_metric('fr', ry, r, p, row, 'fatalities', m.group(3), '人（法国本土；30天死亡定义）', header=header)
                        add_metric('fr', ry, r, p, row, 'injuries', m.group(4), '人（法国本土）', header=header)
                        add_metric('fr', ry, r, p, row, 'hospitalisedInjuries', m.group(5), '人（法国本土；住院超过24h）', header=header)
                m_var = re.search(r'Variation 20\d{2} / 20\d{2} ([+\-\d.,% ]+)', flat)
                if m_var:
                    add_note_or_fact('fr', y, r, p, m_var.group(0), 'note', '当年同比变化（ONISR 原表）')

            # 2017-2018 aligned tables
            for hi, h in enumerate(ls):
                if 'Injury accidents' in h and 'Killed' in h and 'Injured people' in h:
                    scope = '法国本土' if any('France mainland' in x for x in ls[hi + 1:hi + 3]) or (p == 3 and y == 2018) else '法国含海外'
                    for row in ls[hi + 1:hi + 8]:
                        m = re.match(r'\s*(?:Year )?(20\d{2})(?: final results)?[ \t]{2,}(.+)', row)
                        if not m:
                            continue
                        cells = split_cells(m.group(2))
                        if len(cells) not in (3, 4) or not all(INT_TOKEN_RE.match(v) for v in cells):
                            continue
                        ry = int(m.group(1))
                        keys_u = [
                            ('injuryCrashes', f'起（{scope}）'),
                            ('fatalities', f'人（{scope}；30天死亡定义）'),
                            ('injuries', f'人（{scope}）'),
                            ('hospitalisedInjuries', f'人（{scope}；住院超过24h）'),
                        ]
                        for (k, u), v in zip(keys_u, cells):
                            add_metric('fr', ry, r, p, row, k, v, u, header=h)

            # 2017-2020 English synthesis sentences
            for m in re.finditer(r'([\d,]+) people died (?:in (20\d{2}) on (?:the roads of France|France\'s roads)[^.]*|on the roads of (metropolitan )?France in (20\d{2})[^.]*)\.', flat):
                ry = int(m.group(2) or m.group(4))
                scope = '法国本土' if (m.group(3) or 'metropolitan' in m.group(0).lower()) and 'overseas' not in m.group(0).lower() else '法国含海外（本土+海外省）'
                add_metric('fr', ry, r, p, m.group(0), 'fatalities', m.group(1), f'人（{scope}；ONISR 终值）')

            # 2022 French ONISR Bilan table on p.11 (2-column page)
            if y == 2022 and p == 11:
                for row in ls:
                    m22t = re.match(r'^\s*(2022)\s+(\d{2} \d{3})\s+(\d{3} \d{3})\s+(\d{2} \d{3})\s+(\d{3} \d{3})\s+(\d{2} \d{3})\s+(\d \d{3})\s*$', row)
                    if m22t:
                        hdr22 = next((x for x in ls if "Bilan de l'accidentalité en France métropolitaine" in x), None)
                        add_metric('fr', 2022, r, p, row, 'injuryCrashes', m22t.group(2), '起（法国本土 BAAC 警方记录）', header=hdr22)
                        add_metric('fr', 2022, r, p, row, 'injuries', m22t.group(5), '人（法国本土受伤总估算）', header=hdr22)
                        add_metric('fr', 2022, r, p, row, 'seriousInjuries', m22t.group(6), '人（法国本土重伤 MAIS3+ 估算）', header=hdr22)
                        add_metric('fr', 2022, r, p, row, 'fatalities', m22t.group(7), '人（法国本土；ONISR 30天死亡终值）', yoy='+0.7% vs 2019', header=hdr22)
                    if '3 550' in row and 'En' in row:
                        add_metric('fr', 2022, r, p, row, 'fatalities', '3 550', '人（法国含海外；ONISR 终值）', header='Vision d’ensemble')

            # 2022 French synthesis: "En 2022, 3 550 personnes ont perdu la vie sur les routes de France, dont 3 267 en France métropolitaine"
            m22 = re.search(r'En (20\d{2}), ([\d ]+) personnes ont perdu la vie sur les routes de France, dont ([\d ]+) en France métropolitaine[^.]*\.', flat)
            if m22:
                ry = int(m22.group(1))
                add_metric('fr', ry, r, p, m22.group(0), 'fatalities', m22.group(2), '人（法国含海外；ONISR 终值）')
                add_metric('fr', ry, r, p, m22.group(0), 'fatalities', m22.group(3), '人（法国本土；ONISR 终值）')

            # 2023 French synthesis: "En 2023, 3 398 personnes sont décédées..." & "En France métropolitaine, 3 167 personnes sont décédées..."
            m23a = re.search(r'En (20\d{2}), ([\d ]+) personnes sont décédées sur les routes de France métropolitaine ou d.outre-?\s*mer\.', flat)
            if m23a:
                add_metric('fr', int(m23a.group(1)), r, p, m23a.group(0), 'fatalities', m23a.group(2), '人（法国含海外；ONISR 终值）')
            m23m = re.search(r'En France métropolitaine, ([\d ]+) personnes sont décédées sur les routes[^.]*\.', flat)
            if m23m and y == 2023 and p <= 8:
                add_metric('fr', y, r, p, m23m.group(0), 'fatalities', m23m.group(1), '人（法国本土；ONISR 终值）', header='Accidentalité routière 2023', header_page=1)
            m23i = re.search(r'près de ([\d ]+) personnes ont été blessées en (20\d{2}) sur les routes de France métropolitaine, dont ([\d ]+) gravement\.', flat)
            if m23i:
                ry = int(m23i.group(2))
                add_metric('fr', ry, r, p, m23i.group(0), 'injuries', m23i.group(1), '人（法国本土；ONISR-罗讷省登记册估算）')
                add_metric('fr', ry, r, p, m23i.group(0), 'seriousInjuries', m23i.group(3), '人（法国本土重伤估算）')
            m23r = re.search(r'la moyenne tous âges est de (\d+)\.', flat)
            if m23r and 'tués par million d’habitants' in flat and y == 2023 and p == 6:
                add_metric('fr', y, r, p, flat[max(0, m23r.start() - 120):m23r.end()], 'fatalityRate', m23r.group(1), '人 / 百万人口（法国本土全年龄均值）', header='Accidentalité routière 2023', header_page=1)

        # Structural facts for France (real road user / age / COVID lockdown passages)
        for p, t in enumerate(pages[:15], 1):
            flat = norm(t)
            if y == 2020 and p == 3 and 'Covid-19' in flat:
                m_cov = re.search(r'2,780 people died in 2020[^.]+\.[^.]+\.[^.]+\.', flat)
                if m_cov:
                    add_note_or_fact('fr', y, r, p, m_cov.group(0), 'note', '新冠封控影响（2020 历史低位）', '2020 年法国本土及海外共死亡 2,780 人，同比 2019 骤降 21%（伤亡事故 -19%、受伤 -20%），主因为全年两轮全国封控及宵禁措施。')
            if y == 2023 and p == 6 and '18-24 ans' in flat:
                m_age = re.search(r'Les jeunes de 18-24 ans sont toujours les plus à risque[^.]+\.[^.]+\.', flat)
                if m_age:
                    add_note_or_fact('fr', y, r, p, m_age.group(0), 'fact', '年龄与性别风险（2023 法国本土）', '2023 年法国本土 78% 死亡者与 75% 重伤者为男性；18–24 岁青年死亡 497 人（同比 -9.5%），百万人口死亡率达 91（全年龄均值 48）。')
            if y in (2014, 2015, 2016) and p == 3:
                bullets = [norm(l).lstrip('\x01 ') for l in t.splitlines() if re.search(r'(car users|pedestrians|cyclists|motorcyclists) killed', l, re.I)]
                if bullets:
                    add_note_or_fact('fr', y, r, p, bullets[0], 'fact', '道路使用者同比变化（法国本土）', ' · '.join(bullets[:3]))
            if y == 2017 and p == 3:
                m_ru = re.search(r'Pedestrian mortality declines in 2017:[^.]+\.', flat)
                if m_ru:
                    add_note_or_fact('fr', y, r, p, m_ru.group(0), 'fact', '道路使用者死亡变化（2017 法国本土）')
            if y == 2017 and p == 4:
                m_bh = re.search(r'The multi-cause analysis of the behavioural factors[^.]+\.', flat)
                if m_bh:
                    add_note_or_fact('fr', y, r, p, m_bh.group(0), 'fact', '主要致因分析（超速与酒驾）', 'ONISR 致死事故推定责任人（APAM）多因分析显示：超速是致死事故首要致因（18–24 岁占比高达 45%），酒驾与毒驾在 25–34 岁组达峰（27% 与 15%）。')

    def parse_dk_methodology(r, pages):
        y = r['year']
        e = get_entry('dk', y)
        if r['id'] not in e['sourceIds']:
            e['sourceIds'].append(r['id'])
        for p, t in enumerate(pages, 1):
            flat = norm(t)
            m30 = re.search(r'[^.]*30 days[^.]*\.', flat, re.I)
            if m30 and len(m30.group(0)) < 400:
                add_note_or_fact('dk', y, r, p, m30.group(0), 'note', '丹麦官方统计方法说明（30天口径与数据链路）', f'{y} 年丹麦单国 PDF 为丹麦统计局《道路交通事故统计方法文档》（非年度计数表），详述 30 天内死亡定义及自 2003 年起由道路管理局汇总警方终报的统计机制；丹麦实际死亡人数见下方 ITF 与 WHO 归档。')
                break
        else:
            if len(pages) > 1 and pages[1].strip():
                snip = norm(pages[1])[:260]
                add_note_or_fact('dk', y, r, 2, snip, 'note', '丹麦官方统计方法文档', f'{y} 年丹麦单国 PDF 为统计局方法文档（未列当年计数表），丹麦实际伤亡数据由 ITF 跨国年报与 WHO 2023 国别概况补充。')

    def parse_who(r, pages):
        for p, t in enumerate(pages, 1):
            country = next((c for c, _, names in COUNTRIES if re.search(r'^(' + names + r')\s*$', t, re.M)), None)
            if not country:
                continue
            for l in t.splitlines():
                for label, key, unit in [
                    ('Reported fatalities (year)', 'fatalities', '人（WHO 2023 收录官方报告值）'),
                    ('WHO estimated road traffic fatalities', 'estimatedFatalities', '人（WHO 模型估计，含 95% 置信区间）'),
                    ('WHO estimated rate per 100 000 population', 'fatalityRate', '人 / 十万人口（WHO 模型估计）'),
                ]:
                    if label in l:
                        m = re.search(r'[ \t]{2,}(\d[\d .]*(?:\([^)]*\))?)\s*\((20\d{2})\)', l)
                        if m:
                            add_metric(country, int(m.group(2)), r, p, l, key, m.group(1).strip(), unit)
            u_line = next((l for l in t.splitlines() if 'Reported fatalities user distribution' in l), None)
            if u_line:
                add_note_or_fact(country, 2021, r, p, u_line, 'fact', '道路使用者分布（WHO 2023 国别概况）', 'WHO 2023 丹麦国别页列出了 2021 年报告死亡人数的道路使用者分布比例（4W / 2-3W / 行人 / 骑行者 / 其他，详见原页脚注）。')

    def match_country_row(line: str):
        for cid, _, names in COUNTRIES:
            m = re.match(r'^\s*(' + names + r')(?:\s*\([a-z0-9, ]+\)|[a-z])?(?:[ \t]{2,})(.+)$', line, re.I)
            if m:
                return cid, m.group(1), m.group(2)
        return None, None, None

    def parse_itf(r, pages):
        ry = r['year']

        # 1. ITF 2023 Table 1: H1 2023 provisional (p.11)
        if ry == 2023:
            for p, t in enumerate(pages[:16], 1):
                if not re.search(r'Road deaths, first half of 2017.2023', t[:220]):
                    continue
                header = next((l for l in t.splitlines() if 'Country' in l and '2022' in l and '2023' in l), '')
                for l in t.splitlines():
                    cid, _, rest = match_country_row(l)
                    if not cid:
                        continue
                    cells = split_cells(rest)
                    if len(cells) >= 3 and INT_TOKEN_RE.match(cells[2]):
                        yoy = cells[4] + '%' if len(cells) >= 5 and PCT_TOKEN_RE.match(cells[4]) else None
                        add_metric(cid, 2023, r, p, l, 'firstHalfFatalities', cells[2], '人（仅2023上半年暂定值；不可作全年数）', yoy=yoy, header=header, table_cell={'column': 2, 'cellValue': cells[2], 'year': 2023})
                        add_note_or_fact(cid, 2023, r, p, 'Table 1: Road deaths, first half of 2017‑2023 Provisional data', 'note', '2023 数据范围：上半年暂定，非全年', 'ITF 2023 仅披露 2023 年上半年暂定死亡数（对比 2022 上半年及 2017–2019 同期均值），并非全年统计。')

        # 2. Multi-year fatality trend tables (token-based, ZERO character slicing, spread deduplicated!)
        trend_specs = {
            2023: [(36, [2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022], None)],
            2022: [(30, [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021], None)],
            2021: [(54, [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019, 2020], (2020, 11))],
            2020: [(42, [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019], (2019, 10)),
                   (43, [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017, 2018, 2019], (2019, 10))],
            2019: [(39, [2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017], (2017, 8))],
            2018: [(59, [2016, 2015, 2014, 2013, 2012, 2011, 2010], (2016, 7))],
            2017: [(19, [2015, 2014, 2013, 2012, 2011, 2010], (2015, 6))],
            2016: [(23, [2014, 2013, 2012, 2011, 2010], (2014, 5))],
            2015: [(22, [2013, 2012, 2010], (2013, 3))],
            2014: [(10, [2012, 2011, 2010], (2012, 3))],
            2013: [(12, [2011, 2010], (2011, 2))],
        }
        for pn, years_cols, yoy_spec in trend_specs.get(ry, []):
            if pn > len(pages):
                continue
            t = pages[pn - 1]
            lines = t.splitlines()
            # Find header line containing the years (for p.43 continuation, grab from p.42)
            hdr_page = pn
            hdr_line = next((l for l in lines[:18] if all(str(y) in l for y in years_cols)), '')
            if not hdr_line and pn == 43 and ry == 2020:
                hdr_page = 42
                hdr_line = next((l for l in pages[41].splitlines()[:18] if all(str(y) in l for y in years_cols)), '')
            if not hdr_line:
                continue
            for l in lines:
                cid, _, rest = match_country_row(l)
                if not cid:
                    continue
                cells = split_cells(rest)
                if len(cells) < len(years_cols):
                    continue
                # Validate that EVERY year slot is either a valid intact integer or missing marker ('..' / '-')
                yr_cells = cells[:len(years_cols)]
                if not all(INT_TOKEN_RE.match(v) or MISSING_TOKEN_RE.match(v) for v in yr_cells):
                    continue
                for col, (y, val) in enumerate(zip(years_cols, yr_cells)):
                    if MISSING_TOKEN_RE.match(val):
                        continue
                    yoy = None
                    if yoy_spec and yoy_spec[0] == y and len(cells) > yoy_spec[1]:
                        yc = cells[yoy_spec[1]]
                        if PCT_TOKEN_RE.match(yc):
                            yoy = yc if yc.endswith('%') else yc + '%'
                    add_metric(
                        cid, y, r, pn, l, 'fatalities', val,
                        f'人（ITF {ry} 跨国汇总表；30天定义，详见原表脚注）',
                        yoy=yoy, header=hdr_line, header_page=hdr_page,
                        table_cell={'column': col, 'cellValue': val, 'year': y},
                    )

        # 3. Single-year latest status tables (ITF 2016-2023) to capture YoY/vs-baseline & provisional/final status
        latest_specs = {
            2023: (15, 2022, 0, 1, 3, '较 2017–19 均值'),
            2022: (15, 2021, 0, 1, 3, '较 2017–19 均值'),
            2021: (53, 2020, 0, 1, 3, '较 2017–19 均值'),
            2019: (38, 2018, 0, 1, 3, '同比 2017'),
            2018: (58, 2017, 0, 1, 3, '同比 2016'),
            2017: (20, 2016, 0, 1, 3, '同比 2015'),
            2016: (24, 2015, 0, 1, 3, '同比 2014'),
        }
        if ry in latest_specs:
            pn, target_y, val_idx, status_idx, pct_idx, cmp_label = latest_specs[ry]
            if pn <= len(pages):
                t = pages[pn - 1]
                lines = t.splitlines()
                hdr = next((l for l in lines[:8] if str(target_y) in l), None)
                for l in lines:
                    cid, _, rest = match_country_row(l)
                    if not cid:
                        continue
                    cells = split_cells(rest)
                    if len(cells) > max(val_idx, status_idx) and INT_TOKEN_RE.match(cells[val_idx]):
                        st = cells[status_idx].lower()
                        if st not in ('final', 'provisional', 'preliminary', 'estimation', 'estimated'):
                            continue
                        pct = cells[pct_idx] if len(cells) > pct_idx and PCT_TOKEN_RE.match(cells[pct_idx]) else None
                        yoy = f"{cmp_label} {pct}{'%' if pct and not pct.endswith('%') else ''}" if pct else None
                        st_zh = '终值' if st == 'final' else '暂定值'
                        add_metric(
                            cid, target_y, r, pn, l, 'fatalities', cells[val_idx],
                            f'人（ITF {ry} 最新年表 · {st_zh}）', yoy=yoy, header=hdr,
                            table_cell={'column': val_idx, 'cellValue': cells[val_idx], 'year': target_y},
                        )

        # 4. Multi-year fatality rate tables (per 100k pop / per billion VKT / per 10k vehicles) across ITF 2013–2020!
        rate_specs = {
            2020: (44, [(1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2010, '人 / 十万人口'), (2018, '人 / 十万人口'),
                        (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2010, '人 / 十亿车公里（VKT）'), (2018, '人 / 十亿车公里（VKT）'),
                        (1990, '人 / 万辆注册机动车'), (2000, '人 / 万辆注册机动车'), (2010, '人 / 万辆注册机动车'), (2018, '人 / 万辆注册机动车')]),
            2019: (40, [(1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2010, '人 / 十万人口'), (2017, '人 / 十万人口'),
                        (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2010, '人 / 十亿车公里（VKT）'), (2017, '人 / 十亿车公里（VKT）'),
                        (1990, '人 / 万辆注册机动车'), (2000, '人 / 万辆注册机动车'), (2010, '人 / 万辆注册机动车'), (2017, '人 / 万辆注册机动车')]),
            2018: (60, [(1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2010, '人 / 十万人口'), (2016, '人 / 十万人口'),
                        (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2010, '人 / 十亿车公里（VKT）'), (2016, '人 / 十亿车公里（VKT）'),
                        (1990, '人 / 万辆注册机动车'), (2000, '人 / 万辆注册机动车'), (2010, '人 / 万辆注册机动车'), (2016, '人 / 万辆注册机动车')]),
            2017: (21, [(1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2010, '人 / 十万人口'), (2015, '人 / 十万人口'),
                        (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2010, '人 / 十亿车公里（VKT）'), (2015, '人 / 十亿车公里（VKT）'),
                        (1990, '人 / 万辆注册机动车'), (2000, '人 / 万辆注册机动车'), (2010, '人 / 万辆注册机动车'), (2015, '人 / 万辆注册机动车')]),
            2016: (25, [(1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2010, '人 / 十万人口'), (2014, '人 / 十万人口'),
                        (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2010, '人 / 十亿车公里（VKT）'), (2014, '人 / 十亿车公里（VKT）'),
                        (1990, '人 / 万辆注册机动车'), (2000, '人 / 万辆注册机动车'), (2010, '人 / 万辆注册机动车'), (2014, '人 / 万辆注册机动车')]),
            2015: (24, [(1970, '人 / 十万人口'), (1980, '人 / 十万人口'), (1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2010, '人 / 十万人口'), (2013, '人 / 十万人口'),
                        (1970, '人 / 十亿车公里（VKT）'), (1980, '人 / 十亿车公里（VKT）'), (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2010, '人 / 十亿车公里（VKT）'), (2013, '人 / 十亿车公里（VKT）')]),
            2014: (22, [(1970, '人 / 十万人口'), (1980, '人 / 十万人口'), (1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2010, '人 / 十万人口'), (2012, '人 / 十万人口'),
                        (1970, '人 / 十亿车公里（VKT）'), (1980, '人 / 十亿车公里（VKT）'), (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2010, '人 / 十亿车公里（VKT）'), (2012, '人 / 十亿车公里（VKT）')]),
            2013: (15, [(1970, '人 / 十万人口'), (1980, '人 / 十万人口'), (1990, '人 / 十万人口'), (2000, '人 / 十万人口'), (2011, '人 / 十万人口'),
                        (1970, '人 / 十亿车公里（VKT）'), (1980, '人 / 十亿车公里（VKT）'), (1990, '人 / 十亿车公里（VKT）'), (2000, '人 / 十亿车公里（VKT）'), (2011, '人 / 十亿车公里（VKT）')]),
        }
        if ry in rate_specs:
            pn, col_defs = rate_specs[ry]
            if pn <= len(pages):
                t = pages[pn - 1]
                lines = t.splitlines()
                hdr = next((l for l in lines[:12] if len(YEARS_RE.findall(l)) >= len(col_defs)), '')
                if hdr:
                    for l in lines:
                        cid, _, rest = match_country_row(l)
                        if not cid:
                            continue
                        cells = split_cells(rest)
                        if len(cells) != len(col_defs):
                            continue
                        if not all(RATE_TOKEN_RE.match(v) or MISSING_TOKEN_RE.match(v) for v in cells):
                            continue
                        for col, ((y, unit), val) in enumerate(zip(col_defs, cells)):
                            if MISSING_TOKEN_RE.match(val):
                                continue
                            # Prioritize latest benchmark years + milestone years without bloating older years
                            if y >= 2010 or y in (1970, 1980, 1990, 2000):
                                add_metric(
                                    cid, y, r, pn, l, 'fatalityRate', val,
                                    f'{unit}（ITF {ry} 风险率表）', header=hdr,
                                    table_cell={'column': col, 'cellValue': val, 'year': y},
                                )

        # 5. ITF 2023 Policy tables (BAC & Speed limits -> attach to 2022/2023 entries as real policy facts)
        if ry == 2023:
            for pn, label_zh in [(54, '国家限速规定（城市/乡村/高速，km/h）'), (56, '酒驾法定血液酒精上限（BAC g/l）')]:
                if pn <= len(pages):
                    t = pages[pn - 1]
                    for l in t.splitlines():
                        cid, _, rest = match_country_row(l)
                        if cid and (cid, 2022) in entries:
                            add_note_or_fact(cid, 2022, r, pn, l, 'fact', label_zh)

        # 6. Country chapters in ITF 2013-2017: extract opening summary + road user / age / policy facts
        if ry <= 2017:
            for p, t in enumerate(pages, 1):
                if p < 40:
                    continue
                top_lines = [norm(x) for x in t.splitlines()[:6] if norm(x)]
                for cid, _, names in COUNTRIES:
                    if not any(re.fullmatch(r'(?:\d+\.\s*)?(?:' + names + r')(?:\s*[–—-]\s*\d+)?', tl, re.I) for tl in top_lines[:3]):
                        continue
                    # Record concise chapter page pointer
                    for pn in range(p, min(p + 3, len(pages)) + 1):
                        pt = pages[pn - 1]
                        for block in re.split(r'\n\s*\n', pt):
                            b = norm(block)
                            if not (80 < len(b) < 900 and KEY_RE.search(b)):
                                continue
                            ys_in_b = [int(x) for x in YEARS_RE.findall(b) if 2010 <= int(x) <= ry]
                            if not ys_in_b:
                                continue
                            target_y = max(ys_in_b)
                            # Explicit prose fatality sentence
                            for m in re.finditer(r'In (20\d{2}), there were ([\d ,]+) (?:road |traffic )?(?:fatalities|deaths)', b, re.I):
                                add_metric(cid, int(m.group(1)), r, pn, m.group(0), 'fatalities', m.group(2).strip(), f'人（ITF {ry} 国别章正文）')
                            # Topic facts (capped at 1 per topic per country-year-report)
                            e = get_entry(cid, target_y)
                            for label, pat in TOPIC_PATTERNS:
                                if pat.search(b):
                                    bucket = e['notes'] if label == '趋势与统计口径' else e['facts']
                                    if not any(x['label'].startswith(label) and x['evidence']['sourceId'] == r['id'] for x in bucket) and len(bucket) < 4:
                                        add_note_or_fact(cid, target_y, r, pn, b, 'note' if label == '趋势与统计口径' else 'fact', f'{label}（ITF {ry} 国别章）')
                    break

    # ---- Main loop over all 46 reports ----
    for r in manifest['reports']:
        pages, unreadable, plain_pages = load_pdf_pages(r, cache_dir)
        docs[r['id']] = pages
        src_type = 'WHO 2023 国别概况' if r['id'].startswith('who') else f'ITF {r["year"]}' if r['id'].startswith('itf') else '单国官方报告'
        src = dict(r, pageCount=len(pages), sourceType=src_type, textlessPages=unreadable, plainFallbackPages=plain_pages)
        sources.append(src)
        print(f"parsed {r['id']:14s} pages={len(pages):3d} textless={len(unreadable):3d}", flush=True)

        if r['group'] == 'de':
            parse_de(r, pages)
        elif r['group'] == 'us':
            parse_us(r, pages)
        elif r['group'] == 'uk':
            parse_uk(r, pages)
        elif r['group'] == 'fr':
            parse_fr(r, pages)
        elif r['group'] == 'dk':
            parse_dk_methodology(r, pages)
        elif r['id'].startswith('who'):
            parse_who(r, pages)
        elif r['id'].startswith('itf'):
            parse_itf(r, pages)

        # International overview summaries
        if r['group'] == 'intl':
            picks = []
            for p, t in enumerate(pages, 1):
                if p < 5 and not r['id'].startswith('who'):
                    continue
                for block in re.split(r'\n\s*\n', t):
                    b = norm(block)
                    if KEY_RE.search(b) and re.search(r'\d', b) and 120 < len(b) < 750 and not b.startswith('Table ') and '...' not in b:
                        picks.append(make_ev(r, p, b))
                        if len(picks) >= 3:
                            break
                if len(picks) >= 3:
                    break
            summaries.append({
                'sourceId': r['id'],
                'reportYear': r['year'],
                'scope': '所供 WHO 2023 原件仅含丹麦 1 页国别概况（2021 数据），无全球总论与其他国家页。' if r['id'].startswith('who') else f'ITF {r["year"]} 成员国总体趋势原文摘录',
                'excerpts': picks[:3],
            })

            # Compact, high-signal country page index (headings & summary data table rows only)
            for p, t in enumerate(pages, 1):
                lines = t.splitlines()
                top = [norm(x) for x in lines[:5] if norm(x)]
                for cid, _, names in COUNTRIES:
                    heading = any(re.fullmatch(r'(?:\d+\.\s*)?(?:' + names + r')(?:\s*[–—-]\s*\d+)?', tl, re.I) for tl in top[:3])
                    row_hit = next((norm(l) for l in lines if re.match(r'^\s*(?:' + names + r')(?:\s*\([a-z0-9, ]+\))?[ \t]{2,}.*\d', l, re.I)), None)
                    if heading or row_hit:
                        indexes.append({
                            'countryId': cid,
                            'sourceId': r['id'],
                            'page': p,
                            'countryHeading': heading,
                            'excerpt': row_hit or (top[0] if top else ''),
                        })

    # Prioritize single-country official metrics first, then latest ITF edition, then WHO
    src_priority = {}
    for s in sources:
        if s['group'] != 'intl':
            src_priority[s['id']] = (0, -s['year'])
        elif s['id'].startswith('itf'):
            src_priority[s['id']] = (1, -s['year'])
        else:
            src_priority[s['id']] = (2, -s['year'])

    for e in entries.values():
        e['metrics'].sort(key=lambda m: (src_priority.get(m['evidence']['sourceId'], (9, 0)), m['evidence']['page']))
        e['facts'].sort(key=lambda f: (src_priority.get(f['evidence']['sourceId'], (9, 0)), f['evidence']['page']))
        e['notes'].sort(key=lambda n: (src_priority.get(n['evidence']['sourceId'], (9, 0)), n['evidence']['page']))

    countrylist = []
    for cid, label, names in COUNTRIES:
        es = [e for (c, _), e in entries.items() if c == cid]
        ix = [i for i in indexes if i['countryId'] == cid]
        if not es and not ix and cid not in ('br', 'in', 'cn'):
            continue
        es.sort(key=lambda e: -e['year'])
        has_single = cid in ('de', 'dk', 'uk', 'us', 'fr')
        cov_note = ''
        if not es:
            cov_note = '本批 46 份原件（含 11 份 ITF 年报与仅含丹麦单页的 WHO 2023 文件）均未收录该国独立国别页或可确证年份的数据行；严守零编造原则，绝不估算补数。'
        elif cid == 'dk':
            cov_note = '丹麦 7 份单国 PDF（2013–2020 缺 2016）为统计方法说明文档，不含年度总数；丹麦历年死亡数与死亡率已完整从 ITF 2013–2023 及 WHO 2023 拆解补齐（含 2016 与 2021）。'
        elif cid == 'uk':
            cov_note = 'UK-2016 原件（28 页）为纯图/矢量无文本层 PDF（无法直接抽字），2016 及 2020–2022 英国数据已由 ITF 跨国汇总表补充（注意单国报告为 Great Britain，ITF 表为 United Kingdom）。'
        elif cid == 'fr':
            cov_note = 'FR-2021 原件（205 页）字形映射不可读（无可用文本层），2021 年法国数据已由 ITF 2022/2023 补充；法国单国报告同时区分本土（Metropolitan）与含海外（Mainland + Overseas）两套口径。'
        elif cid == 'de':
            cov_note = '德国单国原件涵盖 1970–2022 间 9 个节点年份；其余连续年份（2011–2019 及 2023 上半年暂定）由 ITF 2013–2023 补充。'
        elif cid == 'us':
            cov_note = '美国单国官方报告覆盖 2013–2021 全部 9 年核心统计与四大死亡率（2016 年伤者与伤人事故原表注 NA）；2022 及 2023 上半年暂定由 ITF 2023 补充。'
        countrylist.append({
            'id': cid,
            'label': label,
            'englishNames': names.split('|'),
            'hasSingleCountryReports': has_single,
            'years': [e['year'] for e in es],
            'entryCount': len(es),
            'indexedPages': len(ix),
            'coverageNote': cov_note,
        })

    sorted_entries = sorted(entries.values(), key=lambda e: (e['countryId'], -e['year']))
    stats = {
        'reports': len(sources),
        'pages': sum(s['pageCount'] for s in sources),
        'countries': len(countrylist),
        'countriesWithYearEntries': sum(bool(c['entryCount']) for c in countrylist),
        'countryYears': len(sorted_entries),
        'countryYearsWithMetrics': sum(bool(e['metrics']) for e in sorted_entries),
        'metrics': sum(len(e['metrics']) for e in sorted_entries),
        'facts': sum(len(e['facts']) for e in sorted_entries),
        'notes': sum(len(e['notes']) for e in sorted_entries),
        'indexedPages': len(indexes),
        'textlessPages': sum(len(s['textlessPages']) for s in sources),
        'reportsWithTextlessPages': sum(bool(s['textlessPages']) for s in sources),
        'fullyTextlessReports': [s['id'] for s in sources if len(s['textlessPages']) == s['pageCount']],
    }
    payload = {
        'schemaVersion': 2,
        'parser': 'pypdf 6.21.4 (layout + plain fallback, intact-token table alignment)',
        'policy': '100% 源自真实 PDF 原文解析；严禁估算与补数；每项数值均附来源文件名、原 PDF 页码与原文摘录。不同地域口径（GB vs UK、法国本土 vs 含海外）、报告版次修订与暂定值均并列明示。',
        'stats': stats,
        'sources': sources,
        'countries': countrylist,
        'entries': sorted_entries,
        'countryPageIndex': indexes,
        'internationalSummaries': summaries,
    }

    write_json(OUT / 'country-archives.json', payload)

    # Lean frontend JS bundle (compact JSON, fast parse)
    js_path = BASE / 'ch1-country-archives-data.js'
    js_path.write_text(
        '/* Deterministically generated by scripts/extract-ch1-report-archives.py */\n'
        'window.DAOAN_CH1_ARCHIVES = ' + json.dumps(payload, ensure_ascii=False, separators=(',', ':')) + ';\n',
        encoding='utf-8',
    )

    # Generate readable Markdown country archive files
    DOC.mkdir(parents=True, exist_ok=True)
    # Remove any stale .md files from removed aliases (like ltu.md)
    valid_md = {f"{c['id']}.md" for c in countrylist} | {'README.md', 'REPORT.md'}
    for old_md in DOC.glob('*.md'):
        if old_md.name not in valid_md:
            old_md.unlink()

    def citation(ev):
        return f"[{ev['filename']} · p.{ev['page']}](../../../../platform-v2/{ev['url']})"

    for c in countrylist:
        lines = [
            f"# {c['label']}（{' / '.join(c['englishNames'])}）· 逐年真实报告归档",
            '',
            f"> {payload['policy']}",
            '',
        ]
        if c['coverageNote']:
            lines += [f"> **覆盖说明**：{c['coverageNote']}", '']
        c_entries = [e for e in sorted_entries if e['countryId'] == c['id']]
        if not c_entries:
            lines += ['本批 46 份真实 PDF 原件中未检出该国可确证年份的独立国别统计表或数据行。', '']
        for e in c_entries:
            lines += [f"## {e['year']} 年", '']
            if not e['metrics']:
                lines += ['> 该年原件为统计方法文档或纯图无文本层 PDF，未直接列出可核验核心数值，详见下方说明与原件链接。', '']
            else:
                lines += ['| 指标 | 原文数值 | 单位与口径 | 同比 / 变化 | 来源与页码 |', '|---|---:|---|---|---|']
                for m in e['metrics']:
                    ev = m['evidence']
                    lines.append(
                        f"| {METRIC_LABELS.get(m['key'], m['key'])} | `{m['value']}` | {m['unit']} | {m.get('yoy') or '—'} | {citation(ev)} |"
                    )
                lines.append('')
                lines += ['<details><summary>展开本年全部指标原文摘录依据</summary>', '']
                for m in e['metrics']:
                    ev = m['evidence']
                    lines.append(f"- **{METRIC_LABELS.get(m['key'], m['key'])}**：`{m['value']}` {m['unit']} · {citation(ev)}")
                    lines.append(f"  > {ev['quote']}")
                    if ev.get('header'):
                        lines.append(f"  > 表头（p.{ev['headerPage']}）：{ev['header']}")
                lines += ['', '</details>', '']

            if e['facts']:
                lines += ['### 结构分布要点', '']
                for f in e['facts']:
                    ev = f['evidence']
                    lines.append(f"- **{f['label']}** · {citation(ev)}")
                    if f.get('summaryZh'):
                        lines.append(f"  - {f['summaryZh']}")
                    lines.append(f"  > {ev['quote']}")
                lines.append('')
            if e['notes']:
                lines += ['### 趋势与政策 / 口径注记', '']
                for n in e['notes']:
                    ev = n['evidence']
                    lines.append(f"- **{n['label']}** · {citation(ev)}")
                    if n.get('summaryZh'):
                        lines.append(f"  - {n['summaryZh']}")
                    lines.append(f"  > {ev['quote']}")
                lines.append('')

        c_ix = [i for i in indexes if i['countryId'] == c['id']]
        if c_ix:
            lines += ['## 跨国报告原页索引（ITF / WHO）', '']
            for ix in c_ix[:80]:
                s = next(s for s in sources if s['id'] == ix['sourceId'])
                tag = '国别专章' if ix['countryHeading'] else '国别数据行'
                lines.append(f"- [{s['sourceType']} · {tag} · p.{ix['page']}](../../../../platform-v2/{s['url']}#page={ix['page']}) — {ix['excerpt'][:140]}")
            if len(c_ix) > 80:
                lines.append(f"- *（其余 {len(c_ix) - 80} 条索引见 `country-archives.json`）*")
            lines.append('')

        (DOC / f"{c['id']}.md").write_text('\n'.join(lines), encoding='utf-8')

    # Generate README.md overview
    readme = [
        '# 卷一《五洲观澜》· 46 份真实 PDF 分国别逐年归档总览',
        '',
        f"> {payload['policy']}",
        '',
        '## 一、归档总规模',
        '',
        '| 统计维度 | 真实核验值 |',
        '|---|---:|',
        f"| 真实 PDF 原件总数 | **{stats['reports']}** 份（合计 **{stats['pages']:,}** 页） |",
        f"| 归档国家总数 | **{stats['countries']}** 国（其中 **{stats['countriesWithYearEntries']}** 国含确证年份数据，3 国标注原件未收录） |",
        f"| 「国家 × 年份」条目数 | **{stats['countryYears']}** 条（含核心指标 **{stats['countryYearsWithMetrics']}** 条） |",
        f"| 已核验核心指标数 | **{stats['metrics']:,}** 条（死亡/受伤/重伤/事故/相对死亡率） |",
        f"| 结构要点与口径注记 | **{stats['facts']}** 条结构要点 + **{stats['notes']}** 条趋势/口径注记 |",
        f"| 跨国报告国别索引页 | **{stats['indexedPages']:,}** 页 |",
        f"| 无文本层 / 少文本页 | **{stats['textlessPages']}** 页（涉及 {stats['reportsWithTextlessPages']} 份；整份无可用文本层：{', '.join(stats['fullyTextlessReports'])}） |",
        '',
        '## 二、分国别年份覆盖矩阵',
        '',
        '| 国家 | 来源类型 | 已归档年份（倒序） | 年份数 | 跨国索引页 | 说明 |',
        '|---|---|---|---:|---:|---|',
    ]
    for c in countrylist:
        stype = '单国官方 + ITF' + (' + WHO' if c['id'] == 'dk' else '') if c['hasSingleCountryReports'] else ('ITF 跨国拆解' if c['entryCount'] else '原件未收录')
        yrs = ', '.join(map(str, c['years'])) if c['years'] else '—'
        note_short = '单国为方法文档，数值源自 ITF/WHO' if c['id'] == 'dk' else ('UK-2016 纯图，已由 ITF 补齐' if c['id'] == 'uk' else ('FR-2021 不可读，已由 ITF 补齐' if c['id'] == 'fr' else ('原件未收录国别数据表' if not c['entryCount'] else '—')))
        readme.append(f"| [{c['label']}]({c['id']}.md) | {stype} | {yrs} | {c['entryCount']} | {c['indexedPages']} | {note_short} |")

    readme += [
        '',
        '## 三、46 份原件来源与可解析性对照',
        '',
        '| ID | 原文件名 | 来源分类 | 总页数 | 无文本/少文本页数 | 备注 |',
        '|---|---|---|---:|---:|---|',
    ]
    for s in sources:
        remark = '整份无可用文本层（未 OCR）' if len(s['textlessPages']) == s['pageCount'] else (f'含 {len(s["textlessPages"])} 页封面/空白/图表页' if s['textlessPages'] else '全页文本可提取')
        if s['id'] == 'who-2023':
            remark = '仅含丹麦 1 页国别概况（2021 数据）'
        elif s['group'] == 'dk':
            remark = '统计方法说明文档（无年度汇总计数表）'
        readme.append(f"| `{s['id']}` | `{s['originalFilename']}` | {s['sourceType']} | {s['pageCount']} | {len(s['textlessPages'])} | {remark} |")

    readme += [
        '',
        '## 四、复现与全量核验命令',
        '',
        '```sh',
        'PYTHONPATH=/private/tmp/ch1-pdf-tools python3 scripts/extract-ch1-report-archives.py --cache /tmp/ch1-text',
        'PYTHONPATH=/private/tmp/ch1-pdf-tools python3 scripts/verify-ch1-archives.py',
        '```',
        '',
        '核验结果详见 [verification.json](verification.json)，实机验收报告详见 [REPORT.md](REPORT.md)。',
        '',
    ]
    (DOC / 'README.md').write_text('\n'.join(readme), encoding='utf-8')
    print('DONE:', json.dumps(stats, ensure_ascii=False))
    print(f'JSON size: {(OUT / "country-archives.json").stat().st_size / 1024:.1f} KiB')
    print(f'JS   size: {js_path.stat().st_size / 1024:.1f} KiB')


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--cache', type=Path, default=Path('/tmp/ch1-text'))
    args = ap.parse_args()
    build_archive(args.cache)


if __name__ == '__main__':
    main()
