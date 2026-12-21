"""Build a static demonstration archive for a Linux/Nginx host; no credentials."""
import hashlib
import subprocess
import tarfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def main():
    subprocess.run(["node", "scripts/build-static-demo.mjs"], cwd=ROOT, check=True)
    source = ROOT / "dist-demo"
    # Keep demo AI endpoints within /daoan/, away from the existing site's /api/.
    agent = source / "platform-v2/monkey-agent.js"
    agent_text = agent.read_text(encoding="utf-8")
    for endpoint in ("status", "invoke"):
        original = f"'/api/ai/{endpoint}'"
        if agent_text.count(original) != 1:
            raise ValueError(f"Unexpected AI endpoint layout: {endpoint}")
        agent_text = agent_text.replace(original, f"'../api/ai/{endpoint}'")
    agent.write_text(agent_text, encoding="utf-8")
    target = ROOT / "output" / "aliyun-demo"
    target.mkdir(parents=True, exist_ok=True)
    archive = target / "site.tar.gz"
    # These provider-specific files are not used by Nginx.
    excluded = {"CNAME", "_headers", ".nojekyll"}
    count = 0
    with tarfile.open(archive, "w:gz", compresslevel=6, format=tarfile.PAX_FORMAT) as bundle:
        for item in sorted(source.rglob("*")):
            relative = item.relative_to(source)
            if item.is_symlink():
                raise ValueError(f"Unexpected symlink: {relative}")
            if item.is_file() and relative.as_posix() not in excluded:
                bundle.add(item, arcname=relative.as_posix(), recursive=False)
                count += 1
    digest = hashlib.sha256()
    with archive.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            digest.update(chunk)
    (target / "SHA256SUMS").write_text(f"{digest.hexdigest()}  site.tar.gz\n", encoding="utf-8")
    (target / "nginx-demo.conf").write_bytes((ROOT / "deploy/aliyun/nginx-demo.conf").read_bytes())
    print(f"Ready: {archive} ({archive.stat().st_size / 1024 / 1024:.1f} MiB; {count} files)")
    print(f"SHA256: {digest.hexdigest()}")


if __name__ == "__main__":
    main()
