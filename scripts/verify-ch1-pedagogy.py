#!/usr/bin/env python3
"""Fresh-PDF zero-hallucination verifier for country-pedagogy.json.

Re-opens all 46 original PDFs directly with pypdf (NO cache!) and verifies:
1. All 43 countries exist with >= 6 real PDF documents and >= 1 verbatim passage per document.
2. Every passage's page bounds, `#page=N` URL, exact verbatim text presence in fresh PDF text,
   and strict absence of spoiler / quiz-hint phrasing in zhTranslation.
3. Every country's Act 2 conversion record: exact page bounds, verbatim quote in fresh PDF text,
   intact raw numerator & denominator tokens inside fresh PDF page text, and exact arithmetic
   consistency of expectedValue.
"""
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
ARCHIVE_PATH = BASE / 'assets/ch1-reports/country-archives.json'
PEDAGOGY_PATH = BASE / 'assets/ch1-reports/country-pedagogy.json'

SPOILER_BANNED = [
    '请点击原文', '蓝色词', '本题答案', '请摘取', '最新完整自然年为',
    '请认准最新完整年', '盖石兽印', '落印', '待摘',
]


def norm(s: str) -> str:
    return ' '.join(str(s or '').replace('\u00a0', ' ').split())


def main():
    arc = json.loads(ARCHIVE_PATH.read_text(encoding='utf-8'))
    ped = json.loads(PEDAGOGY_PATH.read_text(encoding='utf-8'))
    src_by_id = {s['id']: s for s in arc['sources']}
    readers = {s['id']: PdfReader(BASE / s['url']) for s in arc['sources']}
    page_cache = {}
    checks = []
    failures = []

    def check(ok: bool, kind: str, detail):
        checks.append(kind)
        if not ok:
            failures.append({'check': kind, 'detail': detail})

    def get_flat_page(sid: str, pno: int) -> str:
        key = (sid, pno)
        if key not in page_cache:
            p = readers[sid].pages[pno - 1]
            t = p.extract_text(extraction_mode='layout') or ''
            if len(norm(t)) < 40:
                pl = p.extract_text() or ''
                if len(norm(pl)) > len(norm(t)):
                    t = pl
            page_cache[key] = norm(t)
        return page_cache[key]

    check(ped['countryCount'] == 43, 'countryCount43', ped['countryCount'])

    for cid, c in ped['countries'].items():
        check(len(c['documents']) >= 6, 'minDocs', {'cid': cid, 'count': len(c['documents'])})
        doc_ids = {d['sourceId'] for d in c['documents']}
        check(c['defaultDocId'] in doc_ids, 'defaultDocValid', {'cid': cid, 'defaultDocId': c['defaultDocId']})

        for d in c['documents']:
            sid = d['sourceId']
            src = src_by_id[sid]
            check(d['filename'] == src['originalFilename'], 'docFilename', {'cid': cid, 'sid': sid})
            check(1 <= d['defaultPage'] <= src['pageCount'], 'docDefaultPage', {'cid': cid, 'sid': sid, 'p': d['defaultPage']})
            check(len(d['passages']) >= 1, 'docHasPassages', {'cid': cid, 'sid': sid})
            for ps in d['passages']:
                pno = ps['page']
                check(1 <= pno <= src['pageCount'], 'passagePageBounds', {'cid': cid, 'sid': sid, 'p': pno})
                check(ps['url'] == f"{src['url']}#page={pno}", 'passageUrl', {'cid': cid, 'url': ps['url']})
                flat = get_flat_page(sid, pno)
                check(ps['verbatim'] in flat, 'passageVerbatim', {'cid': cid, 'sid': sid, 'p': pno, 'v': ps['verbatim'][:90]})
                zh = ps.get('zhTranslation', '')
                check(bool(zh.strip()), 'passageHasZh', {'cid': cid, 'sid': sid, 'p': pno})
                bad = [w for w in SPOILER_BANNED if w in zh]
                check(not bad, 'noSpoilerInMirror', {'cid': cid, 'sid': sid, 'p': pno, 'bad': bad, 'zh': zh[:100]})

        # Verify conversion record
        cv = c['conversion']
        sid = cv['sourceId']
        src = src_by_id[sid]
        pno = cv['page']
        check(1 <= pno <= src['pageCount'], 'convPageBounds', {'cid': cid, 'sid': sid, 'p': pno})
        check(cv['url'] == f"{src['url']}#page={pno}", 'convUrl', {'cid': cid, 'url': cv['url']})
        check(cv['filename'] == src['originalFilename'], 'convFilename', {'cid': cid, 'sid': sid})
        flat = get_flat_page(sid, pno)
        check(cv['quote'] in flat, 'convVerbatimQuote', {'cid': cid, 'sid': sid, 'p': pno, 'q': cv['quote'][:90]})

        num_raw = norm(cv['numerator']['raw'])
        check(num_raw in flat, 'convNumeratorInPdf', {'cid': cid, 'sid': sid, 'p': pno, 'raw': num_raw})
        if cv['mode'] == 'pop_div':
            den_raw = norm(cv['denominator']['raw'])
            check(den_raw in flat, 'convPopInPdf', {'cid': cid, 'sid': sid, 'p': pno, 'raw': den_raw})
            calc = round(cv['numerator']['value'] / cv['denominator']['value'] * 100000, 2)
            check(abs(calc - cv['expectedValue']) < 0.011, 'convMathPop', {'cid': cid, 'calc': calc, 'exp': cv['expectedValue']})
        elif cv['mode'] == 'per_million':
            calc = round(cv['numerator']['value'] / 10, 2)
            check(abs(calc - cv['expectedValue']) < 0.011, 'convMathPerMillion', {'cid': cid, 'calc': calc, 'exp': cv['expectedValue']})
        elif cv['mode'] == 'veh_div':
            veh_tok = norm(cv['denominator']['raw'].split('(')[0])
            check(veh_tok in flat, 'convVehInPdf', {'cid': cid, 'sid': sid, 'p': pno, 'raw': veh_tok})
            calc = round(cv['numerator']['value'] / cv['denominator']['value'] * 10000, 2)
            check(abs(calc - cv['expectedValue']) < 0.011, 'convMathVeh', {'cid': cid, 'calc': calc, 'exp': cv['expectedValue']})
        elif cv['mode'] == 'rate_to_million':
            calc = round(cv['numerator']['value'] * 10, 2)
            check(abs(calc - cv['expectedValue']) < 0.011, 'convMathRateScale', {'cid': cid, 'calc': calc, 'exp': cv['expectedValue']})

    summary = {
        'allPassed': not failures,
        'totalChecks': len(checks),
        'totalFailures': len(failures),
        'freshlyParsedPages': len(page_cache),
        'checkCounts': {k: checks.count(k) for k in sorted(set(checks))},
        'failures': failures[:20],
    }
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    if failures:
        raise SystemExit(1)


if __name__ == '__main__':
    main()
