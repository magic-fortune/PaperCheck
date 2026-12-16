import json
from argparse import Namespace
from io import BytesIO
from pathlib import Path
import subprocess
from unittest.mock import MagicMock
import pytest
from papercheck import ai
from papercheck.cli import main, run_engine
from papercheck.extract import read_file
from papercheck.figures import previews, style, inspect, export_bars


def test_conference_profiles(capsys):
    assert main(["venues"]) == 0
    catalogue = json.loads(capsys.readouterr().out)
    assert len(catalogue) == 45
    assert "isca26" in catalogue and "taco" not in catalogue
    assert main(["check", "examples/main.tex", "--venue", "taco"]) == 2
    assert "papercheck venues" in capsys.readouterr().err


def test_cli_venue_stages(capsys):
    assert main(["venues", "icml26"]) == 0
    profile = json.loads(capsys.readouterr().out)
    assert list(profile["stages"]) == ["initial", "final"]
    assert main(["venues", "unknown"]) == 2
    assert "Unknown conference" in capsys.readouterr().err
    args = ["check", "examples/review.pdf", "--json", "--stage", "revision", "--venue"]
    assert main(args + ["icml26"]) == 2
    assert "initial or final" in capsys.readouterr().err
    assert main(args + ["iclr26", "--fail-on", "never"]) == 0
    report = json.loads(capsys.readouterr().out)
    assert report["limit"] == 10 and report["blind"]
    assert report["pageCounts"][0]["pages"] == 2


def test_pdf():
    pdf = read_file("examples/review.pdf")
    assert len(pdf["pages"]) == 2
    issues = run_engine({"files": [pdf]})["issues"]
    assert {
        "anon.email",
        "anon.metadata",
        "anon.link",
        "layout.embedding",
        "layout.font",
        "figure.dpi",
        "data.conflict",
        "ref.missingNumber",
    } <= {i["id"] for i in issues}
    assert all(i["page"] in [1, 2] for i in issues)


def test_batch(capsys):
    assert (
        main(["check", "--json", "examples", "--config", "examples/papercheck.json"])
        == 1
    )
    report = json.loads(capsys.readouterr().out)
    assert report["pages"] == 2 and len(report["files"]) == 5
    assert any(x["id"] == "ref.missing" for x in report["issues"])
    assert main(["check", "examples/review.pdf", "--stage", "final"]) == 0
    assert main(["check", "missing.tex"]) == 2


def test_config_cannot_enable_network(tmp_path):
    p = tmp_path / "profile.json"
    p.write_text('{"ai":"openai","allow_remote":true}')
    assert main(["check", "examples/main.tex", "--config", str(p)]) == 2


def test_print(tmp_path):
    img = read_file("examples/bars.png")
    assert img["pair"]
    previews(img["name"], tmp_path)
    assert len(list(tmp_path.glob("*.png"))) == 6
    with pytest.raises(FileExistsError):
        previews(img["name"], tmp_path)


def test_matplotlib(tmp_path):
    import matplotlib

    matplotlib.use("Agg")
    from matplotlib import pyplot as plt

    fig, ax = plt.subplots()
    a = ax.bar([0, 1], [0.31, 0.26], width=0.2, label="Base", color="#3768aa")
    b = ax.bar([0.22, 1.22], [0.32, 0.275], width=0.2, label="Test", color="#bd4849")
    ax.set_xticks([0.11, 1.11], labels=["D1", "D2"])
    ax.text(0.5, 0.1, "Example")
    ax.text(0.5, 0.1, "Plot")
    findings = inspect(fig)
    assert any("Overlapping" in s for s in findings)
    assert any("grayscale" in s for s in findings)
    style(fig)
    assert a[0].get_hatch() != b[0].get_hatch()
    path = tmp_path / "fig.csv"
    export_bars(fig, path, "AP")
    assert "Test/D2/AP,0.275" in path.read_text()
    assert b[0].get_height() == 0.32
    plt.close(fig)


def test_remote_denied(monkeypatch):
    block = MagicMock(side_effect=AssertionError("unexpected network"))
    monkeypatch.setattr(ai.request, "build_opener", block)
    for p in ("openai", "claude", "deepseek", "custom"):
        with pytest.raises(ValueError, match="allow-remote"):
            ai.review_files(
                [],
                {},
                Namespace(
                    ai=p, allow_remote=False, endpoint="https://example.org/chat"
                ),
            )
    assert not block.called


@pytest.mark.parametrize("p", list(ai.PROVIDERS))
def test_models_use_verified_quotes(monkeypatch, p):
    env = ai.PROVIDERS[p][1]
    if env:
        monkeypatch.setenv(env, "test-dummy-key")
    raw = json.dumps(
        [
            dict(title="Check", evidence="real excerpt", advice="Review"),
            dict(title="Bad", evidence="invented", advice="Fix"),
        ]
    )
    obj = {
        "ollama": {"message": {"content": raw}},
        "claude": {"content": [{"type": "text", "text": raw}]},
    }.get(p, {"choices": [{"message": {"content": raw}}]})
    opener = MagicMock()
    opener.open.return_value = BytesIO(json.dumps(obj).encode())
    monkeypatch.setattr(ai.request, "build_opener", lambda *a: opener)
    report = dict(issues=[], checks=[], warnings=[], blind=True)
    ai.review_files(
        [dict(kind="tex", text="real excerpt" + "x" * 15000)],
        report,
        Namespace(
            ai=p,
            model="mock",
            endpoint="https://example.org/v1/chat/completions",
            reviewer=True,
            allow_remote=True,
        ),
    )
    assert len(report["issues"]) == 1 and len(report["warnings"]) == 2
    body = json.loads(opener.open.call_args[0][0].data)
    assert len(body["messages"][-1]["content"]) == 14000
    assert "test-dummy-key" not in str(body)


def test_web_vendor_and_examples():
    for path in Path("papercheck/web/sample").iterdir():
        assert path.read_bytes() == (Path("examples") / path.name).read_bytes()
    for script in ["checks.js", "zh.js", "app.js", "venues.js", "runner.cjs"]:
        subprocess.run(["node", "--check", "papercheck/web/" + script], check=True)
    subprocess.run(["node", "--check", "vscode/extension.js"], check=True)
