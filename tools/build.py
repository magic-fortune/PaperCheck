"""Build the offline page and unsigned developer packages, without registry access."""

from pathlib import Path
import json
import zipfile
import hashlib
from xml.etree import ElementTree as ET
import offline

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
WEB = ROOT / "papercheck/web"


def archive(dest, items):
    with zipfile.ZipFile(dest, "w", zipfile.ZIP_DEFLATED, compresslevel=8) as z:
        for key, value in sorted(items.items()):
            entry = zipfile.ZipInfo(key, (2026, 1, 1, 0, 0, 0))
            entry.compress_type = zipfile.ZIP_DEFLATED
            entry.external_attr = 0o100644 << 16
            z.writestr(entry, value.read_bytes() if isinstance(value, Path) else value)
    with zipfile.ZipFile(dest) as z:
        assert z.testzip() is None


def chrome():
    contents = {
        str(p.relative_to(WEB)): p
        for p in WEB.rglob("*")
        if p.is_file() and not p.name.startswith(".") and p.suffix != ".cjs"
    }
    for f in ("manifest.json", "worker.js"):
        contents[f] = ROOT / "chrome" / f
    archive(DIST / "papercheck-chrome.zip", contents)


def vscode():
    folder = ROOT / "vscode"
    manifest = json.loads((folder / "package.json").read_text())
    meta = f'''<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011" xmlns:d="http://schemas.microsoft.com/developer/vsx-schema-design/2011">
<Metadata>
<Identity Language="en-US" Id="{manifest["name"]}" Version="{manifest["version"]}" Publisher="{manifest["publisher"]}"/>
<DisplayName>PaperCheck</DisplayName>
<Description xml:space="preserve">Preflight for research manuscripts and figures.</Description>
<Categories>Linters,Other</Categories>
<Properties>
<Property Id="Microsoft.VisualStudio.Code.Engine" Value="{manifest["engines"]["vscode"]}"/>
<Property Id="Microsoft.VisualStudio.Code.ExtensionDependencies" Value=""/>
<Property Id="Microsoft.VisualStudio.Code.ExtensionPack" Value=""/>
<Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace"/>
<Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="true"/>
</Properties>
</Metadata>
<Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
<Dependencies/>
<Assets>
<Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
<Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
</Assets></PackageManifest>'''
    types = """<?xml version="1.0" encoding="utf-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
<Default Extension="json" ContentType="application/json"/>
<Default Extension="vsixmanifest" ContentType="text/xml"/>
<Default Extension="js" ContentType="application/javascript"/>
<Default Extension="html" ContentType="text/html"/>
<Default Extension="md" ContentType="text/markdown"/>
<Default Extension="txt" ContentType="text/plain"/>
</Types>"""
    ET.fromstring(meta)
    ET.fromstring(types)
    items = {
        "extension.vsixmanifest": meta,
        "[Content_Types].xml": types,
        "extension/README.md": folder / "README.md",
        "extension/package.json": folder / "package.json",
        "extension/extension.js": folder / "extension.js",
        "extension/PaperCheck.html": DIST / "PaperCheck.html",
        "extension/NOTICE.txt": WEB / "vendor/LICENSE",
        "extension/core/venues.js": WEB / "venues.js",
        "extension/core/checks.js": WEB / "checks.js",
    }
    archive(DIST / ("papercheck-" + manifest["version"] + ".vsix"), items)


if __name__ == "__main__":
    (ROOT / "build").mkdir(exist_ok=True)
    for sample in (WEB / "sample").iterdir():
        if sample.is_file():
            sample.write_bytes((ROOT / "examples" / sample.name).read_bytes())
    offline.build(DIST / "PaperCheck.html")
    chrome()
    vscode()
    with (DIST / "SHA256SUMS").open("w") as output:
        for p in sorted(DIST.iterdir()):
            if p.suffix in (".html", ".vsix", ".zip", ".whl"):
                print(
                    hashlib.sha256(p.read_bytes()).hexdigest(),
                    p.name,
                    sep="  ",
                    file=output,
                )
                print(p.name, p.stat().st_size)
