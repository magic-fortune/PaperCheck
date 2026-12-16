"""Portable browser build. Embed unmodified ES modules under hash-only CSP."""

import base64
import hashlib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WEB = ROOT / "papercheck/web"


def base64str(data):
    return base64.b64encode(data).decode()


def build(out):
    html = (WEB / "index.html").read_text()
    html = html.replace(
        '<link rel="stylesheet" href="app.css">',
        "<style>" + (WEB / "app.css").read_text() + "</style>",
    )
    html = html.replace(
        'href="mark.svg"',
        'href="data:image/svg+xml;base64,'
        + base64str((WEB / "mark.svg").read_bytes())
        + '"',
    )
    html = html.replace(
        'src="mark.svg"',
        'src="data:image/svg+xml;base64,'
        + base64str((WEB / "mark.svg").read_bytes())
        + '"',
    )
    scripts = []
    hashes = []

    def inline(raw, module=False):
        raw = raw.replace("</script", "<\\/script")
        hashes.append(
            "'sha256-" + base64str(hashlib.sha256(raw.encode()).digest()) + "'"
        )
        scripts.append(
            ('<script type="module">' if module else "<script>") + raw + "</script>"
        )

    for f in ("vendor/pdf.worker.mjs", "vendor/pdf.mjs"):
        inline((WEB / f).read_text(), True)
    sample = {
        f.name: base64str(f.read_bytes())
        for f in sorted((WEB / "sample").iterdir())
        if f.is_file()
    }
    inline("const exampleBytes = " + json.dumps(sample) + ";")
    for f in ("venues.js", "checks.js", "zh.js", "app.js"):
        js = (WEB / f).read_text()
        if f == "app.js":
            js = js.replace("await import('./vendor/pdf.mjs')", "globalThis.pdfjsLib")
            js = js.replace(
                "cMapUrl:url('cmaps/'),cMapPacked:true,standardFontDataUrl:url('standard_fonts/'),",
                "useSystemFonts:true,",
            )
            js = re.sub(
                r"const r=await fetch\('./sample/'\+name\);.*?\n\s*return new File\(.*?;",
                "return new File([Uint8Array.from(atob(exampleBytes[name]),c=>c.charCodeAt(0))],name);",
                js,
            )
        inline(js)
    html = re.sub(r"<script defer.*?</script>", "", html)
    html = html.replace("script-src 'self'", "script-src " + " ".join(hashes)).replace(
        "connect-src 'self'", "connect-src 'none'"
    )
    html = html.replace("</body>", "\n".join(scripts) + "</body>")
    html = html.replace(
        "</body>",
        "<!-- PDF.js is distributed under Apache-2.0.\n"
        + (WEB / "vendor/LICENSE").read_text().replace("--", "—")
        + "--></body>",
    )
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(html, encoding="utf-8")


if __name__ == "__main__":
    build(ROOT / "dist/PaperCheck.html")
