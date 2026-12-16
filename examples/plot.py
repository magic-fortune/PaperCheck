"""Run with python -m examples.plot from the repository root."""

from pathlib import Path
from matplotlib import pyplot as plt
from papercheck.figures import inspect, style

out = Path("build")
out.mkdir(exist_ok=True)
fig, ax = plt.subplots(figsize=(4.5, 2.5), layout="constrained")
ax.bar([0, 1, 2], [0.42, 0.36, 0.27], width=0.33, label="Model A", color="#3768aa")
ax.bar(
    [0.36, 1.36, 2.36], [0.40, 0.31, 0.21], width=0.33, label="Model B", color="#bd4849"
)
ax.set(
    xticks=[0.18, 1.18, 2.18],
    xticklabels=["D1", "D2", "D3"],
    ylabel="Average precision",
    ylim=(0, 0.55),
)
ax.spines[["top", "right"]].set_visible(False)
ax.legend(ncol=2, frameon=False)
print(inspect(fig))
fig.savefig(out / "before.png", dpi=300)
style(fig, "acm")
ax.legend(ncol=2, frameon=False)
fig.savefig(out / "after.png", dpi=300)
print(inspect(fig))
