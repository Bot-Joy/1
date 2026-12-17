#!/usr/bin/env python3
"""Verify each original, deployed local byte stream and generated manifest."""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
from urllib.request import urlopen

ROOT = Path(__file__).resolve().parents[1]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:8906/platform-v2/')
    parser.add_argument('--source', type=Path, default=Path('/Users/pm/Desktop/项目作业1-6/项目作业1-附件'))
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    manifest = json.loads((ROOT / 'platform-v2/assets/ch1-reports/manifest.json').read_text())
    def verify(r):
        source = args.source / r['sourceDirectory'] / r['originalFilename']
        original = source.read_bytes()
        local = (ROOT / 'platform-v2' / r['url']).read_bytes()
        with urlopen(args.base + r['url']) as response:
            status, content_type, remote = response.status, response.headers.get('Content-Type'), response.read()
        assert status == 200 and original == local == remote, r['id']
        assert len(remote) == r['sizeBytes'] and hashlib.sha256(remote).hexdigest() == r['sha256'], r['id']
        return {'id': r['id'], 'url': args.base + r['url'], 'status': status,
                'bytes': len(remote), 'sha256': r['sha256'], 'contentType': content_type, 'matchesOriginal': True}
    with ThreadPoolExecutor(max_workers=4) as pool:
        results = list(pool.map(verify, manifest['reports']))
    routes = []
    for path in ['student-login.html', 'student.html', 'ch1-guanlan/index.html', 'assets/ch1-reports/manifest.json', 'ch1-reports-data.js', 'ch1-reports.js', 'ch1-reports.css']:
        with urlopen(args.base + path) as response:
            assert response.status == 200
            routes.append({'url': args.base + path, 'status': response.status})
    assert len(results) == 46
    summary = {'count': len(results), 'totalBytes': sum(r['bytes'] for r in results), 'allPassed': True,
               'routes': routes, 'reports': results}
    args.output.parent.mkdir(parents=True, exist_ok=True)
    args.output.write_text(json.dumps(summary, ensure_ascii=False, indent=2) + '\n')
    print(f'PASS: {len(results)} originals, HTTP 200 + byte equality + SHA-256; {len(routes)} entry/assets routes.')

if __name__ == '__main__':
    main()
