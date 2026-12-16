"""A fictional review manuscript with deliberate errors for interactive testing."""

from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import letter
from reportlab.lib.colors import HexColor
from reportlab.lib.utils import ImageReader
from PIL import Image, ImageDraw

doc = Canvas("examples/review.pdf", pagesize=letter, invariant=1)
doc.setTitle("A small study of transfer under shift")
doc.setAuthor("Morgan Example")
ink = "#1a1c30"
muted = "#555975"
accent = "#4b4596"


def txt(x, y, s, size=12, font="Times-Roman", color=ink):
    doc.setFillColor(HexColor(color))
    doc.setFont(font, size)
    doc.drawString(x, y, s)


def rule(y, left=54, right=558, color="#cecfdf"):
    doc.setStrokeColor(HexColor(color))
    doc.setLineWidth(0.75)
    doc.line(left, y, right, y)


def frame(page):
    txt(54, 750, "RESEARCH NOTE", 9, "Helvetica-Bold", accent)
    txt(439, 750, "SYNTHETIC EXAMPLE", 10, "Helvetica", muted)
    rule(739)
    rule(53)
    txt(54, 34, "Anonymous submission", 9, "Helvetica", muted)
    txt(540, 34, str(page), 10, "Helvetica", muted)


def paragraph(x, y, rows, leading=16):
    for i, s in enumerate(rows):
        txt(x, y - leading * i, s)


frame(1)
txt(54, 687, "A small study of transfer under shift", 28, "Times-Bold")
txt(55, 658, "Anonymous authors", 13, "Times-Italic", muted)
txt(54, 606, "Abstract", 16, "Times-Bold")
paragraph(
    54,
    582,
    [
        "How stable is model performance when the test distribution changes? We compare two models",
        "across three synthetic datasets. Under a fixed training budget, D2 AP = 0.412 on the held-out set.",
        "We report average precision for each split and compare the ordering of the models across splits.",
    ],
    18,
)
rule(520)
txt(54, 485, "1    Evaluation", 16, "Times-Bold")
paragraph(
    54,
    460,
    [
        "Our previous work [1] describes a related baseline [9]. We train both models on a shared source",
        "and evaluate them without additional fine-tuning. Table 1 lists the estimates for the held-out split.",
        "For Model A, D2 AP = 0.398. Figure 1 compares both methods across all three datasets.",
    ],
    18,
)
txt(54, 373, "Table 1. Held-out split", 12, "Times-Bold")
rule(356, 54, 253, accent)
txt(60, 334, "Dataset", 11, "Helvetica-Bold")
txt(156, 334, "Model A (AP)", 11, "Helvetica-Bold")
rule(324, 54, 253)
for i, value in enumerate(["0.361", "0.398", "0.274"]):
    txt(60, 302 - i * 26, f"D{i + 1}")
    txt(176, 302 - i * 26, value)
rule(236, 54, 253, accent)
img = Image.new("RGB", (460, 180), "white")
draw = ImageDraw.Draw(img)
for y in (18, 65, 114, 166):
    draw.line((14, y, 454, y), fill="#dbddea", width=2)
for i, height in enumerate([105, 100, 141, 128, 85, 73]):
    x = 32 + 64 * i + (i // 2) * 22
    draw.rectangle((x, 166 - height, x + 51, 166), fill=["#3768aa", "#bd4849"][i % 2])
img.save("examples/bars.png")
doc.drawImage(ImageReader(img), 292, 252, 260, 102)
for x, s in zip([337, 422, 506], ["D1", "D2", "D3"]):
    txt(x, 246, s, 9, "Helvetica", muted)
for i, s in enumerate(["Model A", "Model B"]):
    doc.setFillColor(HexColor(["#3768aa", "#bd4849"][i]))
    doc.rect(351 + i * 72, 364, 9, 9, fill=1, stroke=0)
    txt(365 + i * 72, 365, s, 10, "Helvetica", muted)
txt(307, 237, "Model A versus model B across three datasets", 5, "Helvetica", muted)
txt(295, 215, "Figure 1. Performance on three test sets.", 12, "Times-Italic")
txt(54, 167, "2    Reproducibility", 16, "Times-Bold")
paragraph(
    54,
    142,
    [
        "Training settings and evaluation code are available in the project repository.",
        "Contact the authors at morgan@example.org for replication details.",
    ],
    18,
)
doc.linkURL("https://github.com/example-lab/demo", (338, 138, 423, 153), relative=0)
doc.showPage()
frame(2)
txt(54, 691, "References", 19, "Times-Bold")
txt(54, 654, "[1] A. Example. Transfer under shift. Example Proceedings, 2025.")
doc.save()
