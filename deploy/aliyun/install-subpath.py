"""Install verified demo archive alongside the existing Nginx site; keep rollback backup."""
import hashlib
import json
import os
import shutil
import subprocess
import tarfile
import time
from pathlib import Path

stage = Path('/root/daoan-deploy')
base = Path('/var/www/daoan-demo')
config = Path('/etc/nginx/sites-available/socrates')
snippet = Path('/etc/nginx/snippets/daoan-demo.conf')
archive = stage / 'site.tar.gz'
expected = (stage / 'SHA256SUMS').read_text().split()[0]
digest = hashlib.sha256()
with archive.open('rb') as stream:
    for chunk in iter(lambda: stream.read(1024 * 1024), b''):
        digest.update(chunk)
if digest.hexdigest() != expected:
    raise RuntimeError('Uploaded archive checksum mismatch')

stamp = time.strftime('%Y%m%d-%H%M%S', time.gmtime())
release = base / 'releases' / stamp
release.mkdir(parents=True, exist_ok=False)
with tarfile.open(archive, 'r:gz') as bundle:
    members = bundle.getmembers()
    if not all(m.isfile() and not Path(m.name).is_absolute() and '..' not in Path(m.name).parts for m in members):
        raise RuntimeError('Unexpected archive member')
    bundle.extractall(release, filter='data')
for item in release.rglob('*'):
    item.chmod(0o755 if item.is_dir() else 0o644)
release.chmod(0o755)

original = config.read_bytes()
original_snippet = snippet.read_bytes() if snippet.exists() else None
text = original.decode('utf-8')
include = '    include /etc/nginx/snippets/daoan-demo.conf;'
if include not in text:
    if text.count('server {') != 1 or '/daoan/' in text:
        raise RuntimeError('Unexpected existing server configuration; inspect before editing')
    text = text.replace('server {', 'server {\n' + include, 1)
backup = stage / ('socrates-' + stamp + '.conf.backup')
backup.write_bytes(original)
current = base / 'current'
if current.exists() and not current.is_symlink():
    raise RuntimeError('Existing current path is not a symlink')
previous = os.readlink(current) if current.is_symlink() else None
temporary = base / ('current-' + stamp)
temporary.symlink_to(release)
os.replace(temporary, current)
try:
    snippet.parent.mkdir(parents=True, exist_ok=True)
    snippet.write_bytes((stage / 'nginx-subpath.conf').read_bytes())
    config.write_text(text, encoding='utf-8')
    subprocess.run(['nginx', '-t'], check=True)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=True)
except Exception:
    config.write_bytes(original)
    if original_snippet is None:
        snippet.unlink(missing_ok=True)
    else:
        snippet.write_bytes(original_snippet)
    if previous is None:
        current.unlink()
    else:
        temporary.symlink_to(previous)
        os.replace(temporary, current)
    subprocess.run(['nginx', '-t'], check=False)
    subprocess.run(['systemctl', 'reload', 'nginx'], check=False)
    raise

receipt = dict(release=str(release), previous=previous, config_backup=str(backup), sha256=expected,
               public_url='http://47.109.21.186/daoan/')
(stage / 'deployment-receipt.json').write_text(json.dumps(receipt, indent=2))
print(json.dumps(receipt, indent=2), flush=True)
