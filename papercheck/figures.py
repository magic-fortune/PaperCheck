"""Inspect or restyle an in-memory Matplotlib figure supplied by its author."""

from itertools import combinations
from pathlib import Path
from PIL import Image, ImageOps

# Editorial starting points, not publisher-endorsed palettes.
PALETTES = {
    "nature": ["#234b7a", "#d97732", "#388778", "#965887", "#8896a8", "#d6aa3a"],
    "science": ["#036c87", "#d05245", "#5c539b", "#53a68b", "#dba03b", "#718192"],
    "ieee": ["#15376b", "#458fc3", "#777777", "#c17037", "#289283", "#9d4b6d"],
    "acm": ["#213e75", "#3578b6", "#d47431", "#8b98aa", "#297a72", "#965a84"],
}
MATRICES = {
    "protan": (
        0.152,
        1.053,
        -0.205,
        0,
        0.115,
        0.786,
        0.099,
        0,
        -0.004,
        -0.048,
        1.052,
        0,
    ),
    "deutan": (
        0.367,
        0.861,
        -0.228,
        0,
        0.280,
        0.673,
        0.047,
        0,
        -0.012,
        0.043,
        0.969,
        0,
    ),
    "tritan": (
        1.256,
        -0.077,
        -0.179,
        0,
        -0.078,
        0.931,
        0.147,
        0,
        0.005,
        0.691,
        0.304,
        0,
    ),
}
HATCHES = ("///", "\\\\", "..", "xx", "--", "++", "oo", "**")


def previews(path, out, column=85):
    if not 10 <= column <= 500:
        raise ValueError("Column width must be 10–500 mm")
    with Image.open(path) as original:
        if original.width * original.height > 40_000_000:
            raise ValueError("Image exceeds 40 megapixels")
        im = original.convert("RGBA")
    rgb = Image.new("RGB", im.size, "white")
    rgb.paste(im, mask=im.getchannel("A"))
    dest = Path(out)
    dest.mkdir(parents=True, exist_ok=True)
    w = int(column / 25.4 * 300)

    def save(img, name):
        filename = dest / (Path(path).stem + "-" + name + ".png")
        with filename.open("xb") as f:
            img.save(f, format="PNG", dpi=(300, 300))

    save(rgb, "original")
    save(ImageOps.grayscale(rgb), "gray")
    for mode, matrix in MATRICES.items():
        save(rgb.convert("RGB", matrix), mode)
    height = max(1, round(w * rgb.height / rgb.width))
    if w * height > 40_000_000:
        raise ValueError("Column rendering too large")
    save(rgb.resize((w, height), Image.Resampling.LANCZOS), "column")


def inspect(fig, column=85):
    from matplotlib.container import BarContainer
    from matplotlib.text import Text

    fig.canvas.draw()
    renderer = fig.canvas.get_renderer()
    result = []
    sizes = set()

    def check_labels(labels):
        boxes = []
        for t in labels:
            if not t.get_visible() or not t.get_text().strip():
                continue
            box = t.get_window_extent(renderer)
            if not fig.bbox.contains(*box.min) or not fig.bbox.contains(*box.max):
                result.append("Clipped label · " + t.get_text()[:45])
            if t.get_size() * column / (25.4 * fig.get_figwidth()) < 6:
                result.append("Small label at column width · " + t.get_text()[:45])
            for prev in boxes:
                if box.overlaps(prev):
                    result.append("Overlapping label · " + t.get_text()[:45])
                    break
            boxes.append(box)

    for ax in fig.axes:
        labels = []
        for axis in (ax.xaxis, ax.yaxis):
            lo, hi = sorted(axis.get_view_interval())
            labels.extend(
                t
                for loc, t in zip(axis.get_majorticklocs(), axis.get_majorticklabels())
                if lo <= loc <= hi
            )
        sizes.update(t.get_size() for t in labels if t.get_visible())
        check_labels(
            labels + list(ax.texts) + [ax.xaxis.label, ax.yaxis.label, ax.title]
        )
        if ax.get_legend():
            check_labels(ax.get_legend().get_texts())
        bars = [
            b.patches[0]
            for b in ax.containers
            if isinstance(b, BarContainer) and b.patches
        ]

        def gray(b):
            return sum(
                c * w for c, w in zip(b.get_facecolor(), (0.2126, 0.7152, 0.0722))
            )

        for a, b in combinations(bars, 2):
            if abs(gray(a) - gray(b)) < 0.16 and a.get_hatch() == b.get_hatch():
                result.append("Similar grayscale bar fills without distinct hatches")
    check_labels([t for t in fig.texts if isinstance(t, Text)])
    if len(sizes) > 1:
        result.append("Inconsistent tick font sizes across axes")
    return list(dict.fromkeys(result))


def style(fig, preset="acm"):
    """Edit styles only. Call before custom legends, then save under a new name."""
    from matplotlib.container import BarContainer

    colors = PALETTES[preset]
    series = {}
    for ax in fig.axes:
        bars = [b for b in ax.containers if isinstance(b, BarContainer)]
        for i, bar in enumerate(bars):
            label = bar.get_label() or ""
            k = (
                series.setdefault(label, len(series))
                if label and not label.startswith("_")
                else i
            )
            for patch in bar:
                patch.set_facecolor(colors[k % len(colors)])
                patch.set_hatch(HATCHES[k % len(HATCHES)])
                patch.set_edgecolor("#17263b" if k % len(colors) else "#ffffff")
                patch.set_linewidth(0.6)
        if bars and ax.get_legend():
            handles, labels = ax.get_legend_handles_labels()
            if labels:
                ax.legend(handles, labels)
    return fig


def export_bars(fig, path, metric):
    """Export exact plotted values for cross-checking model/dataset/metric claims."""
    import csv
    from matplotlib.container import BarContainer

    fig.canvas.draw()
    rows = []
    seen = set()
    for ax in fig.axes:
        for group in ax.containers:
            if not isinstance(group, BarContainer):
                continue
            horizontal = group.orientation == "horizontal"
            axis = ax.yaxis if horizontal else ax.xaxis
            ticks = list(zip(axis.get_majorticklocs(), axis.get_majorticklabels()))
            model = group.get_label()
            if not model or model.startswith("_") or not ticks:
                raise ValueError("Use labelled bar groups and category ticks")
            for bar in group:
                center = (
                    (bar.get_y() + bar.get_height() / 2)
                    if horizontal
                    else (bar.get_x() + bar.get_width() / 2)
                )
                label = min(ticks, key=lambda t: abs(t[0] - center))[1].get_text()
                key = "/".join([model, label, metric])
                if key in seen:
                    raise ValueError(
                        "Duplicate group/tick. Export distinct panels separately."
                    )
                seen.add(key)
                rows.append((key, bar.get_width() if horizontal else bar.get_height()))
    if not rows:
        raise ValueError("No bar series")
    with Path(path).open("x", encoding="utf8", newline="") as fh:
        writer = csv.writer(fh)
        writer.writerow(["metric", "value"])
        writer.writerows(rows)
