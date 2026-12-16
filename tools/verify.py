"""Verify artifacts without installing extensions or sending a manuscript."""

from pathlib import Path
import base64
import re
import hashlib
import zipfile
import json
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
html = (DIST / "PaperCheck.html").read_text()
scripts = re.findall('<script(?: type="module")?>(.*?)</script>', html, re.S)
assert len(scripts) == 7
for js in scripts:
    assert (
        "'sha256-"
        + base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
        + "'"
        in html
    )
assert "connect-src 'none'" in html
assert "fetch('./sample/" not in html
assert "import('./vendor/pdf.mjs')" not in html
assert "const PC_ZH=" in html
assert (ROOT / "papercheck/web/venues.js").read_text() in html
for row in (DIST / "SHA256SUMS").read_text().splitlines():
    sha, name = row.split("  ")
    assert hashlib.sha256((DIST / name).read_bytes()).hexdigest() == sha
for package in DIST.iterdir():
    if package.suffix not in {".whl", ".vsix", ".zip"}:
        continue
    with zipfile.ZipFile(package) as z:
        assert z.testzip() is None
        if package.suffix == ".vsix":
            meta = json.loads(z.read("extension/package.json"))
            assert z.read("extension/core/venues.js") == (ROOT / "papercheck/web/venues.js").read_bytes()
            assert meta["version"] == "1.4.0"
            ElementTree.fromstring(z.read("extension.vsixmanifest"))
            assert (
                z.read("extension/PaperCheck.html")
                == (DIST / "PaperCheck.html").read_bytes()
            )
            assert (
                z.read("extension/core/checks.js")
                == (ROOT / "papercheck/web/checks.js").read_bytes()
            )
        else:
            prefix = "papercheck/web/" if package.suffix == ".whl" else ""
            for f in (
                "app.js",
                "app.css",
                "venues.js",
                "zh.js",
                "checks.js",
                "index.html",
                "sample/review.pdf",
                "vendor/pdf.worker.mjs",
                "vendor/pdf.mjs",
                "vendor/LICENSE",
            ):
                assert z.read(prefix + f) == (ROOT / "papercheck/web" / f).read_bytes()
            if not prefix:
                assert json.loads(z.read("manifest.json"))["manifest_version"] == 3
                assert "worker.js" in z.namelist()
print("Artifacts verified. Inline script hashes match and packaged checks are current.")
