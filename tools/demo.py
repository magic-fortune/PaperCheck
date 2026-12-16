"""Reproducible illustration of the two displayed bar series under grayscale printing."""

import matplotlib

matplotlib.use("Agg")
from matplotlib import pyplot as plt
from matplotlib.animation import PillowWriter
from papercheck.figures import style


def main():
    fig, axes = plt.subplots(1, 2, figsize=(10, 3.8))
    fig.subplots_adjust(left=0.08, right=0.97, bottom=0.16, top=0.68, wspace=0.27)
    fig.patch.set_facecolor("#f5f8f7")
    fig.text(
        0.05,
        0.87,
        "PaperCheck    /    Figure lab",
        fontsize=16,
        weight="bold",
        color="#153b38",
    )
    caption = fig.text(0.95, 0.87, "", ha="right", color="#09685f", fontsize=12)
    writer = PillowWriter(fps=1)
    with writer.saving(fig, "docs/figure-lab.gif", dpi=110):
        for gray in [False, True]:
            caption.set_text("Grayscale print" if gray else "Color preview")
            for j, ax in enumerate(axes):
                ax.clear()
                ax.bar(
                    [0, 1, 2],
                    [0.42, 0.36, 0.27],
                    width=0.33,
                    label="Model A",
                    color="#3768aa",
                )
                ax.bar(
                    [0.36, 1.36, 2.36],
                    [0.40, 0.31, 0.21],
                    width=0.33,
                    label="Model B",
                    color="#bd4849",
                )
                ax.set(
                    xticks=[0.18, 1.18, 2.18],
                    xticklabels=["D1", "D2", "D3"],
                    ylabel="Average precision",
                    ylim=(0, 0.55),
                )
                ax.set_title(
                    ["Original fills", "Distinct hatches"][j],
                    loc="left",
                    fontsize=13,
                    weight="bold",
                    color="#203b44",
                    pad=10,
                )
                ax.set_facecolor("#f5f8f7")
                ax.spines[["top", "right"]].set_visible(False)
                ax.spines[["bottom", "left"]].set_color("#93aaa8")
                ax.tick_params(colors="#455b61")
            style(fig, "acm")
            for k, bar in enumerate(axes[0].patches):
                bar.set(
                    hatch=None,
                    edgecolor="none",
                    facecolor=["#3768aa", "#bd4849"][k // 3],
                )
            for ax in axes:
                if gray:
                    for b in ax.patches:
                        v = sum(
                            x * y
                            for x, y in zip(b.get_facecolor(), (0.2126, 0.7152, 0.0722))
                        )
                        b.set_facecolor((v, v, v))
                ax.legend(loc="upper right", ncols=2, frameon=False)
            for _ in range(2):
                writer.grab_frame()
    plt.close(fig)


if __name__ == "__main__":
    main()
