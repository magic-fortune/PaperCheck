"""Build a minimal static distribution using only the Python standard library."""

from hashlib import sha256
import json
from pathlib import Path
import shutil
import subprocess
import sys
from zipfile import ZipFile

from build import archive, DIST, ROOT, WEB


def main():
    demo = {"main.tex", "review.pdf", "references.bib", "results.csv", "bars.png"}
    if {p.name for p in (WEB / "sample").iterdir() if p.is_file()} != demo:
        raise SystemExit("Unexpected demo assets. Review the sample directory first.")
    site = ROOT / "build" / "site"
    site.mkdir(parents=True, exist_ok=True)
    artifacts = {
        "index.html",
        "PaperCheck-offline.zip",
        "papercheck-chrome.zip",
        "papercheck.vsix",
        "SHA256SUMS",
    }
    if any(
        p.name not in artifacts or p.is_symlink() or not p.is_file()
        for p in site.iterdir()
    ):
        raise SystemExit(
            "Unexpected output in build/site. Start with a clean directory."
        )
    for tool in ("build.py", "verify.py"):
        subprocess.run(
            [sys.executable, str(ROOT / "tools" / tool)], cwd=ROOT, check=True
        )
    html = DIST / "PaperCheck.html"
    version = json.loads((ROOT / "vscode/package.json").read_text())["version"]
    shutil.copyfile(html, site / "index.html")
    shutil.copyfile(DIST / "papercheck-chrome.zip", site / "papercheck-chrome.zip")
    shutil.copyfile(DIST / f"papercheck-{version}.vsix", site / "papercheck.vsix")
    archive(site / "PaperCheck-offline.zip", {"PaperCheck.html": html})
    with ZipFile(site / "PaperCheck-offline.zip") as package:
        assert package.read("PaperCheck.html") == (site / "index.html").read_bytes()
    with (site / "SHA256SUMS").open("w", encoding="utf-8") as sums:
        for name in sorted(artifacts - {"SHA256SUMS"}):
            print(
                sha256((site / name).read_bytes()).hexdigest(),
                name,
                sep="  ",
                file=sums,
            )
    print("Static distribution ready in build/site")


if __name__ == "__main__":
    main()
