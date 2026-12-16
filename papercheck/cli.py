"""CLI and static web app launcher."""

import argparse
import functools
import http.server
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import webbrowser

from .extract import SUFFIXES, read_file
from .ai import PROVIDERS, review_files

WEB = Path(__file__).parent / "web"


def run_engine(data):
    node = shutil.which("node")
    if not node:
        raise RuntimeError("Node.js 20+ required for the shared rule engine")
    result = subprocess.run(
        [node, str(WEB / "runner.cjs")],
        input=json.dumps(data, allow_nan=False),
        text=True,
        capture_output=True,
        timeout=90,
        encoding="utf-8",
    )
    if result.returncode:
        raise ValueError(result.stderr.strip()[:450])
    return json.loads(result.stdout)


def collect(paths):
    out = []
    seen = set()
    for path in paths:
        p = Path(path)
        if not p.exists():
            raise ValueError("Missing file: " + str(p))
        if p.is_dir():
            files = sorted(
                f
                for f in p.rglob("*")
                if f.suffix.lower() in SUFFIXES
                and f.is_file()
                and not f.is_symlink()
                and not any(
                    k.startswith(".") or k in ("node_modules", "dist", "vendor", "venv")
                    for k in f.relative_to(p).parts
                )
            )
        else:
            files = [p]
        for f in files:
            if f.resolve() not in seen:
                seen.add(f.resolve())
                out.append(f)
    if not out:
        raise ValueError("No supported input files")
    if len(out) > 250 or sum(f.stat().st_size for f in out) > 200 * 1024**2:
        raise ValueError("Scan smaller groups (250 files, 200 MiB per scan)")
    return out


def options(args):
    opt = json.loads(Path(args.config).read_text("utf-8")) if args.config else {}
    valid = {
        "venue",
        "stage",
        "blind",
        "limit",
        "names",
        "minFont",
        "column",
        "dpi",
        "margin",
        "tolerance",
    }
    if not isinstance(opt, dict) or set(opt) - valid:
        raise ValueError("Unknown rule option in configuration")
    for k in valid:
        v = getattr(args, k, None)
        if v is not None:
            opt[k] = v
    if any(
        not isinstance(opt[k], (int, float))
        or isinstance(opt[k], bool)
        or not 0 <= opt[k] < 1e6
        for k in valid - {"stage", "venue", "blind", "names"}
        if k in opt
    ):
        raise ValueError("Invalid non-negative numeric threshold")
    if "blind" in opt and type(opt["blind"]) is not bool:
        raise ValueError("blind must be boolean")
    if "names" in opt and (
        not isinstance(opt["names"], list)
        or not all(isinstance(n, str) for n in opt["names"])
    ):
        raise ValueError("names must be an array of strings")
    return opt


def clean(text):
    return re.sub(r"[\x00-\x1f\x7f-\x9f]", " ", str(text)).replace("::", ": :")


def display(report):
    yield (
        "PaperCheck  ·  "
        + report["venue"]["name"]
        + "  ·  "
        + report["stage"]
        + "  ·  "
        + ("blind" if report["blind"] else "named")
    )
    yield "%d files / %d pages / %d check groups / %d findings" % (
        len(report["files"]),
        report["pages"],
        len(report["checks"]),
        len(report["issues"]),
    )
    limits = []
    if report["limit"]:
        limits.append(f"body ≤ {report['limit']}")
    if report["total"]:
        limits.append(f"total ≤ {report['total']}")
    if report["limit"] == 0:
        limits.append("page checks off")
    yield "Page limits · " + (" / ".join(limits) or "check guide manually")
    for row in report["pageCounts"]:
        yield f"{clean(row['file'])} · estimated body {row['body']} / PDF {row['pages']}"
    for item in report["issues"]:
        loc = item["file"] + (
            " p." + str(item["page"])
            if "page" in item
            else ":" + str(item.get("line", ""))
        )
        yield clean(
            "[%(level)s] %(id)s  " % item
            + loc
            + "  "
            + item["title"]
            + "  "
            + item.get("detail", "")
        )
    for note in report["warnings"]:
        yield clean("Coverage · " + note)
    yield "Automated screening only. Verify the final rendered manuscript."


def serve(args):
    class Files(http.server.SimpleHTTPRequestHandler):
        def end_headers(self):
            self.send_header("X-Content-Type-Options", "nosniff")
            self.send_header("Referrer-Policy", "no-referrer")
            super().end_headers()

        def list_directory(self, path):
            self.send_error(404)

        def log_message(self, *args):
            pass

        extensions_map = {".mjs": "text/javascript", ".js": "text/javascript"}

    with http.server.ThreadingHTTPServer(
        ("127.0.0.1", args.port), functools.partial(Files, directory=str(WEB))
    ) as server:
        url = "http://127.0.0.1:%s/" % server.server_port
        print("PaperCheck · " + url, flush=True)
        if not args.no_open:
            webbrowser.open(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
    return 0


def parser():
    ap = argparse.ArgumentParser(prog="papercheck")
    subs = ap.add_subparsers(dest="command", required=True)
    s = subs.add_parser("serve", help="Open the local browser app")
    s.add_argument("--port", type=int, default=8765)
    s.add_argument("--no-open", action="store_true")
    catalogue = subs.add_parser("venues", help="Show conference profiles by edition and track")
    catalogue.add_argument("conference", nargs="?", help="Show stages and guides for one ID")
    f = subs.add_parser(
        "preview", help="Generate print and vision previews in a new folder"
    )
    f.add_argument("image")
    f.add_argument("--out", required=True)
    f.add_argument("--column", type=float, default=85)
    c = subs.add_parser("check", help="Scan an explicit batch of manuscript files")
    c.add_argument("paths", nargs="+")
    c.add_argument("--config")
    c.add_argument("--venue", help="Conference ID from papercheck venues (default isca26)")
    c.add_argument(
        "--stage", choices=["initial", "revision", "final"],
        help="Use revision only for supported profiles. See papercheck venues ID.",
    )
    c.add_argument("--blind", action=argparse.BooleanOptionalAction, default=None)
    c.add_argument(
        "--name",
        dest="names",
        action="append",
        help="Name, alias or lab. Repeat to add more.",
    )
    for key, t in [
        ("limit", int),
        ("minFont", float),
        ("column", float),
        ("dpi", float),
        ("margin", float),
        ("tolerance", float),
    ]:
        c.add_argument(
            "--min-font" if key == "minFont" else "--" + key, dest=key, type=t
        )
    c.add_argument("--json", action="store_true")
    c.add_argument("--fail-on", choices=["never", "error", "review"], default="error")
    c.add_argument("--ai", choices=PROVIDERS)
    c.add_argument("--model")
    c.add_argument("--endpoint", help="Custom OpenAI-compatible chat completions URL")
    c.add_argument(
        "--reviewer",
        action="store_true",
        help="Ask the selected model for methodological concerns",
    )
    c.add_argument(
        "--allow-remote",
        action="store_true",
        help="Consent to sending a manuscript excerpt to the selected API",
    )
    return ap


def main(argv=None):
    args = parser().parse_args(argv)
    try:
        if args.command == "serve":
            return serve(args)
        if args.command == "preview":
            from .figures import previews

            previews(args.image, args.out, args.column)
            return 0
        if args.command == "venues":
            catalogue = run_engine({"venues": True})
            if args.conference:
                if args.conference not in catalogue:
                    raise ValueError("Unknown conference ID. Run papercheck venues.")
                catalogue = catalogue[args.conference]
            print(json.dumps(catalogue, ensure_ascii=False, indent=2))
            return 0
        if args.reviewer and not args.ai:
            raise ValueError("--reviewer requires --ai and --model")
        files = [read_file(p) for p in collect(args.paths)]
        report = run_engine(dict(files=files, opts=options(args)))
        if args.ai:
            review_files(files, report, args)
        if args.json:
            print(json.dumps(report, ensure_ascii=False, indent=2))
        else:
            print("\n".join(display(report)))
        levels = {"error": ("error",), "review": ("error", "review"), "never": ()}[
            args.fail_on
        ]
        return int(any(i["level"] in levels for i in report["issues"]))
    except Exception as exc:
        print("PaperCheck · " + clean(exc)[:440], file=sys.stderr)
        return 2
