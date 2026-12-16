"""Static file readers. Never compile a manuscript, follow includes or execute plots."""

from collections import Counter
from io import BytesIO
from pathlib import Path
import math

SUFFIXES = {
    ".pdf",
    ".txt",
    ".md",
    ".tex",
    ".bib",
    ".sty",
    ".cls",
    ".log",
    ".csv",
    ".png",
    ".jpg",
    ".jpeg",
    ".webp",
}
MAX_BYTES = 64 * 1024 * 1024


def _fonts(page):
    def get(obj):
        return obj.get_object() if hasattr(obj, "get_object") else obj

    seen = set()
    missing = set()

    def walk(obj, depth=0):
        if depth > 6 or not obj:
            return
        res = get(obj)
        if id(res) in seen:
            return
        seen.add(id(res))
        for font in get(res.get("/Font", {})).values():
            font = get(font)
            for item in get(font.get("/DescendantFonts", [font])):
                current = get(item)
                if current.get("/Subtype") == "/Type3":
                    continue
                desc = get(current.get("/FontDescriptor", {}))
                if not any(
                    key in desc for key in ("/FontFile", "/FontFile2", "/FontFile3")
                ):
                    missing.add(str(current.get("/BaseFont", "unknown")).lstrip("/"))
        for x in get(res.get("/XObject", {})).values():
            walk(get(x).get("/Resources"), depth + 1)

    walk(page.get("/Resources"))
    return sorted(missing)


def _collision(words):
    cells = {}
    for w in words:
        x, y, r, b = [w[a] for a in ("x0", "top", "x1", "bottom")]
        cell = (int(x // 20), int(y // 12))
        for key in [(cell[0] + i, cell[1] + j) for i in (-1, 0, 1) for j in (-1, 0, 1)]:
            for left, top, right, bottom, t in cells.get(key, ()):
                if t == w["text"]:
                    continue
                a = max(0, min(r, right) - max(x, left)) * max(
                    0, min(b, bottom) - max(y, top)
                )
                if a > 0.55 * max(
                    8, min((r - x) * (b - y), (right - left) * (bottom - top))
                ):
                    return True
        cells.setdefault(cell, []).append((x, y, r, b, w["text"]))
    return False


def pdf_data(raw):
    import pdfplumber
    from pypdf import PdfReader

    reader = PdfReader(BytesIO(raw), strict=False)
    if reader.is_encrypted and not reader.decrypt(""):
        raise ValueError("Password-protected PDF")
    if len(reader.pages) > 400:
        raise ValueError("PDF exceeds 400 pages")
    meta = {str(k).lstrip("/"): str(v) for k, v in (reader.metadata or {}).items()}
    xmp = reader.xmp_metadata
    if xmp and xmp.dc_creator:
        meta["dc:creator"] = ", ".join(xmp.dc_creator)
    out = []
    with pdfplumber.open(BytesIO(raw)) as pdf:
        for page, page_obj in zip(pdf.pages, reader.pages):
            words = page.extract_words()
            edge = min(
                (
                    min(
                        w["x0"],
                        w["top"],
                        float(page.width) - w["x1"],
                        float(page.height) - w["bottom"],
                    )
                    for w in words
                ),
                default=None,
            )
            sizes = Counter(
                round(float(c["size"]), 1) for c in page.chars if c["text"].strip()
            )
            small = min(
                (v for v, count in sizes.items() if count >= 5 and v > 0), default=None
            )
            resolutions = []
            for img in page.images:
                if (
                    img.get("srcsize")
                    and min(abs(img["width"]), abs(img["height"])) > 24
                ):
                    resolutions.extend(
                        72 * n / abs(float(img[d]))
                        for n, d in zip(img["srcsize"], ("width", "height"))
                    )
            links = []
            notes = []
            for ref in (
                page_obj.get("/Annots", []).get_object()
                if "/Annots" in page_obj
                else []
            ):
                annot = ref.get_object()
                act = annot.get("/A")
                if act and "/URI" in act.get_object():
                    links.append(str(act.get_object()["/URI"]))
                if annot.get("/T") and annot.get("/Subtype") != "/Widget":
                    notes.append(str(annot["/T"]))
            out.append(
                dict(
                    text=page.extract_text() or "",
                    links=links,
                    notes=notes,
                    width=float(page.width),
                    height=float(page.height),
                    small=small,
                    edge=edge,
                    dpi=min(resolutions, default=None),
                    fonts=_fonts(page_obj),
                    overlap=_collision(words),
                )
            )
            page.close()
    return {"metadata": meta, "pages": out, "native": True}


def palette_warning(image):
    from PIL import Image

    small = image.convert("RGBA")
    small.thumbnail((400, 400))
    bg = Image.new("RGB", small.size, "white")
    bg.paste(small, mask=small.getchannel("A"))
    colors = bg.quantize(12).convert("RGB").getcolors(256) or []
    fills = []
    for count, rgb in sorted(colors, reverse=True):
        if count < bg.width * bg.height * 0.012 or max(rgb) - min(rgb) < 24:
            continue
        y = sum(a * b for a, b in zip(rgb, (0.2126, 0.7152, 0.0722)))
        for other, gray in fills:
            if abs(gray - y) < 19 and math.dist(other, rgb) > 55:
                return " and ".join("#%02x%02x%02x" % c for c in (other, rgb))
        fills.append((rgb, y))
    return None


def read_file(path):
    p = Path(path)
    ext = p.suffix.lower()
    if ext not in SUFFIXES:
        raise ValueError("Unsupported file: " + p.name)
    if p.stat().st_size > MAX_BYTES:
        raise ValueError("File exceeds 64 MiB: " + p.name)
    obj = {"name": str(p), "kind": ext[1:]}
    if ext == ".pdf":
        obj.update(pdf_data(p.read_bytes()))
    elif ext in (".jpg", ".jpeg", ".png", ".webp"):
        from PIL import Image

        with Image.open(p) as im:
            if im.width * im.height > 40_000_000:
                raise ValueError("Image exceeds 40 megapixels")
            obj.update(
                kind="image", width=im.width, height=im.height, pair=palette_warning(im)
            )
    else:
        if ext in (".sty", ".cls"):
            obj["kind"] = "tex"
        obj["text"] = p.read_text("utf-8-sig")
    return obj
