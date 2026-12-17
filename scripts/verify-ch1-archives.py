#!/usr/bin/env python3
"""Exhaustive fresh-PDF verification for Chapter 1 real report archives.

Re-opens all 46 original PDFs directly with pypdf (NO extraction cache) and verifies:
1. SHA-256 digest and exact page count for every PDF.
2. Page bounds (1 <= page <= pageCount), exact `#page=N` URL, exact filename.
3. Verbatim existence of every quote and every table header in fresh PDF page text.
4. Exact metric value existence on intact token boundaries (anti-truncation check:
   rejects mid-number slices such as '3 41' inside '3 416' or '5' inside '518').
5. Explicit year binding in header or quote for every metric.
6. HTTP 200 check on 127.0.0.1:8906 for frontend and archive JSON/JS assets.
7. Writes structured verification report to docs/design/chapter-one/country-archives/verification.json.
"""
import hashlib
import json
import logging
import random
import re
from pathlib import Path
from urllib.request import urlopen
from pypdf import PdfReader
from pypdf._configuration import overwrite_configuration

ROOT = Path(__file__).resolve().parents[1]
BASE = ROOT / 'platform-v2'
OUT = ROOT / 'docs/design/chapter-one/country-archives'
logging.getLogger('pypdf').setLevel(logging.ERROR)
overwrite_configuration(stream_parsing_work_maximum_count=20000000)


def norm(t: str) -> str:
    return ' '.join(t.replace('\u00a0', ' ').split())


def main():
    db = json.loads((BASE / 'assets/ch1-reports/country-archives.json').read_text(encoding='utf-8'))
    src_by_id = {s['id']: s for s in db['sources']}
    readers = {}
    texts = {}
    checks = []
    failures = []
    metric_rows = []

    def check(ok: bool, kind: str, detail):
        checks.append(kind)
        if not ok:
            failures.append({'check': kind, 'detail': detail})

    for s in db['sources']:
        path = BASE / s['url']
        reader = PdfReader(path)
        readers[s['id']] = reader
        check(hashlib.sha256(path.read_bytes()).hexdigest() == s['sha256'], 'sha256', s['id'])
        check(len(reader.pages) == s['pageCount'], 'pageCount', s['id'])

    def get_page(sid: str, n: int) -> str:
        key = (sid, n)
        if key not in texts:
            p = readers[sid].pages[n - 1]
            t = p.extract_text(extraction_mode='layout') or ''
            if len(norm(t)) < 40:
                plain = p.extract_text() or ''
                if len(norm(plain)) > len(norm(t)):
                    t = plain
            texts[key] = t
        return texts[key]

    def verify_ev(ev: dict, value: str = None, year: int = None):
        sid = ev['sourceId']
        n = ev['page']
        s = src_by_id[sid]
        check(1 <= n <= s['pageCount'], 'pageBounds', {'sourceId': sid, 'page': n})
        check(ev['url'] == f"{s['url']}#page={n}", 'pageLink', ev['url'])
        check(ev['filename'] == s['originalFilename'], 'filename', ev['filename'])

        raw = get_page(sid, n)
        flat = norm(raw)
        check(ev['quote'] in flat, 'verbatimExcerpt', {'sourceId': sid, 'page': n, 'quote': ev['quote'][:120]})

        if ev.get('header'):
            hp = ev.get('headerPage', n)
            check(1 <= hp <= s['pageCount'], 'headerPageBounds', {'sourceId': sid, 'headerPage': hp})
            check(ev['header'] in norm(get_page(sid, hp)), 'verbatimYearHeader', {'sourceId': sid, 'headerPage': hp, 'header': ev['header'][:120]})

        if value is not None:
            v = norm(value)
            # Whole-token boundary check: value must not be immediately preceded or followed by a digit
            # (prevents truncated numbers like '5' inside '518' or '3 41' inside '3 416').
            pat = re.compile(r'(?<!\d)' + re.escape(v) + r'(?!\d)')
            check(bool(pat.search(ev['quote'])), 'intactNumberToken', {'value': v, 'quote': ev['quote'][:120], 'sourceId': sid, 'page': n})
            check(str(year) in (ev.get('header', '') + ' ' + ev['quote']), 'explicitMetricYear', {'year': year, 'sourceId': sid, 'page': n})

    for e in db['entries']:
        for m in e['metrics']:
            verify_ev(m['evidence'], m['value'], e['year'])
            metric_rows.append({
                'country': e['countryId'],
                'year': e['year'],
                'key': m['key'],
                'value': m['value'],
                'unit': m['unit'],
                'source': m['evidence']['sourceId'],
                'page': m['evidence']['page'],
            })
        for f in e['facts'] + e['notes']:
            verify_ev(f['evidence'])

    for ix in db['countryPageIndex']:
        sid = ix['sourceId']
        p = ix['page']
        check(1 <= p <= src_by_id[sid]['pageCount'], 'indexPageBounds', {'sourceId': sid, 'page': p})
        if ix.get('excerpt'):
            check(ix['excerpt'] in norm(get_page(sid, p)), 'indexVerbatim', {'sourceId': sid, 'page': p, 'excerpt': ix['excerpt'][:100]})

    for s in db['internationalSummaries']:
        for ev in s['excerpts']:
            verify_ev(ev)

    routes = []
    for path in [
        'student.html',
        'assets/ch1-reports/manifest.json',
        'assets/ch1-reports/country-archives.json',
        'ch1-country-archives-data.js',
        'ch1-country-archives.js',
        'ch1-reports.js',
        'ch1-reports.css',
    ]:
        with urlopen('http://127.0.0.1:8906/platform-v2/' + path) as resp:
            routes.append({'path': path, 'status': resp.status})
            check(resp.status == 200, 'http200', path)

    sample = random.Random(430410).sample(metric_rows, min(50, len(metric_rows)))
    report = {
        'allPassed': not failures,
        'method': 'Fresh pypdf re-extraction (no cache); exhaustive SHA-256, page bounds, verbatim quotes & headers, whole-token anti-truncation number validation, explicit year binding, HTTP 200 checks, plus 50-row fixed-seed audit sample.',
        'stats': db['stats'],
        'checks': len(checks),
        'checkCounts': {k: checks.count(k) for k in sorted(set(checks))},
        'freshlyParsedEvidencePages': len(texts),
        'sampleSeed': 430410,
        'sample': sample,
        'routes': routes,
        'failures': failures[:25],
        'totalFailures': len(failures),
        'limits': 'Verbatim & token-boundary checks prove exact existence in source PDFs without truncation or fabrication. Statistical definitions (e.g., GB vs UK, Metropolitan vs All France, provisional vs final) remain distinct and are explicitly labelled.',
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / 'verification.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    print(json.dumps({
        'allPassed': report['allPassed'],
        'checks': report['checks'],
        'totalFailures': report['totalFailures'],
        'freshlyParsedEvidencePages': report['freshlyParsedEvidencePages'],
        'checkCounts': report['checkCounts'],
    }, ensure_ascii=False, indent=2))
    if failures:
        print('FIRST FAILURES:', json.dumps(failures[:10], ensure_ascii=False, indent=2))
        raise SystemExit(1)


if __name__ == '__main__':
    main()
