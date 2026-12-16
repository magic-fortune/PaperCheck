# PaperCheck user guide

[Home](../README.md) · [Open PaperCheck](https://magic-fortune.github.io/PaperCheck/)

**Check your paper before submission.** Find author names left in PDF properties, trace missing citations to their source lines and compare reported values across files. The browser app processes files locally. No account or API key required.

[中文说明](USAGE.zh-CN.md) · [Privacy](PRIVACY.md) · [Conference profiles](VENUES.md) · [Developer notes](DEVELOPMENT.md)

## Try it in 30 seconds

1. Open **dist/PaperCheck.html** in desktop Chrome. From a source checkout, run `python tools/build.py` first.
2. Select **Try example**. The PDF says “Anonymous authors”. Under **Fix first**, expand the author finding to see whose name is still in its properties.
3. Select the email finding to highlight the passage in the PDF. Select the missing citation to jump to line 10 in `main.tex`.
4. Choose **New check** and drop in your paper. Include all TeX inputs and bibliographies together for cross-file checks. Within a session, adding a file with an existing name replaces that copy.

The default profile is **ISCA 2026 · Initial submission**. Click it to change the conference, stage or anonymity policy. Under **Camera-ready**, PaperCheck looks for leftover anonymous bylines and review options in TeX. Click **Apply** to run the checks again.

**Review the final PDF yourself.** A scan, an unrecognized macro or an indirect reference can still disclose identity. See **Coverage and limitations** in your report.

## Choose an entry point

| Entry | How to use it | Requirements |
| --- | --- | --- |
| Offline app | Double-click `dist/PaperCheck.html` | Recent Chromium, no setup |
| Chrome MV3 | Unzip `dist/papercheck-chrome.zip`. Open `chrome://extensions`, enable Developer mode, choose **Load unpacked** and select the directory containing `manifest.json`. Click the toolbar button. | No access to other websites |
| VS Code | Extensions → **Install from VSIX…** → `dist/papercheck-1.4.0.vsix`. Search for **PaperCheck** in the Command Palette. | Desktop VS Code 1.85+ |
| Python CLI | Install the project or the bundled wheel below | Python 3.10+ and Node.js 20+ on PATH |
| Static web | Serve `papercheck/web` with a static server. The Pages workflow publishes the portable build and download files. | A server that serves `.mjs` as JavaScript |
| CI | Use `action.yml` in a checked-out copy of this project | Python, pip and Node on runner |

The VS Code commands **Check Current File** and **Check Manuscript Files…** work directly on TeX, BibTeX, plain text, CSV and logs. Findings appear in Problems and Output. **Select Conference and Stage…** persists the profile for the workspace. **Open Paper Review** also handles PDF and image files without Python. For direct binary-file scans and model review, install the CLI into a Python environment and set the absolute executable path in the machine setting `papercheck.python`. Add aliases in `papercheck.names`. These commands use saved files and require workspace trust. The extension is unsigned and distributed for local evaluation.

## CLI quick start

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install '.[figures]'
node --version
papercheck check examples/ --config examples/papercheck.json --fail-on never
papercheck check examples/review.pdf --venue isca26 --stage final --json
papercheck preview examples/bars.png --column 85 --out build/vision
papercheck venues
papercheck serve --port 8765
```

For Windows activate with `.venv\Scripts\activate`. To install the prebuilt CLI use `python -m pip install dist/papercheck_local-1.4.0-py3-none-any.whl`. Dependency installation may require network access. A scan is local by default. `serve` binds to 127.0.0.1 and serves static assets only.

| Input | Checks and limits |
| --- | --- |
| PDF | Author metadata and XMP, annotation authors, links, names, email, possible self-attribution, page count, small text, page edges, unresolved glyphs, numbered references and figure mentions. Native Python also checks font embedding, possible overlapping words and effective image DPI. |
| TeX, text, Markdown | Identity fields, grant and acknowledgement clues, labs, configured names, first-person citations, repeated undefined acronyms, labels, environments and scoped metrics. Source-level names can be hidden in the output. |
| BibTeX and logs | Missing, duplicate and unused keys, repeated titles/DOIs, title hints, missing references and common build warnings. No execution of TeX or bibliography tools. |
| PNG, JPEG, WebP | Approximate grayscale conflicts in common colored fills and effective DPI. Inspect ambiguous colors manually. |
| CSV and plotted bars | Compare like-labelled values with an absolute tolerance. Claims in captions and extractable figure text participate. Use a CSV for values available only as pixels. |

Browser PDF extraction uses bundled PDF.js. The standalone file uses system fonts and omits external CMap resources. Use the full Chrome build or CLI for difficult encodings. No OCR, general chart digitization, proof of anonymization or exhaustive style validation is claimed. Use one paper per scan. Supply missing child files explicitly. The source parser is intentionally conservative about expansion and multi-line macros.

### Reports and configuration

- `error` marks direct evidence or a missing key in the supplied files. `review` needs context. `info` suggests editorial cleanup.
- Exit codes are `0` for a completed scan below the failure threshold, `1` for findings at that threshold, `2` for operational errors. `--fail-on error` is the default. Use `review` for stricter CI or `never` for exploration.
- Pass `--venue isca26 --stage initial`, `--stage revision` or `--stage final`. Explicit `--blind` or `--no-blind` overrides the profile. Use the revision option only when the profile offers a revised manuscript stage. Run `papercheck venues iclr26` to see all stages and links for a single conference.
- Copy [the sample configuration](../examples/papercheck.json) to `papercheck.private.json`. Values in the CLI override configuration fields. Keep real names out of version control. `margin` and `minFont` are points, `column` is millimetres. Use a positive `limit` to set a page threshold, or zero to disable it. A page estimate uses the first recognized references heading and may include exempt sections.
- `--json` includes locations, identifiers, coverage warnings and the selected profile. Exported reports can contain private details.

### Conference profiles

Open the profile below the file picker, click **Conference** and search by acronym, field or year. The [45 profiles with official sources](VENUES.md) cover 33 conference series, with separate editions and tracks. Select a result with the arrow keys and Enter, then click **Apply**. You can change the profile from a report without adding your files again.

Conference IDs retain their original edition. If a saved profile is unavailable, choose a conference before scanning. For example, `--venue iclr` uses 2025 and `--venue iclr26` uses 2026. Use `--venue acl-short` for the short-paper track. Run `papercheck venues` for the full JSON catalogue.

Only manuscript uploads are listed. A response window by itself adds no stage. An invitation or an eligible review cycle may be required. Choose the edition first, then the stage. Changing conferences in the browser starts at the initial submission. Manual page and anonymity settings stay with their conference and stage while you edit. Applying a change reruns the scan on loaded files.

| Conference | Initial | Revised manuscript | Camera-ready |
| --- | --- | --- | --- |
| [ICML 2026](https://icml.cc/Conferences/2026/AuthorInstructions) | 8 | — | 9 |
| [ICLR 2026](https://iclr.cc/Conferences/2026/AuthorGuide) | 9 | 10 during discussion | 10 |
| [ASPLOS 2026](https://www.asplos-conference.org/asplos2026/cfp/index.html) | 11 | 13 for major revision | 13 |

**Check guide** means there is no verified automatic limit for that stage. See the instructions or decision letter. **Coverage and limitations** shows body estimates and total pages for each PDF. A missing heading can skew the estimate. For [KDD 2026 resubmissions](https://kdd2026.kdd.org/research-track-call-for-papers/), the first page is reserved for the change summary. Check the actual PDF if it is missing.

Some conferences have a separate total PDF cap. A custom page limit overrides both presets. Article-specific word limits, minimum lengths and exceptions need manual review.

The presets are dated snapshots. Verify the correct track, edition, exemptions, supplementary material and anonymity policy on the linked source. Do not apply a past edition as a current submission rule.

## Figures and data

Click the filename in the reader and switch to a figure such as the example `bars.png`. Choose **Print preview** to compare the original with grayscale, a color vision simulation or a single-column rendering. Expand **Get Matplotlib styling code** for a palette and bar hatches.

![A comparison of grouped bars with and without distinct hatches in color and grayscale](figure-lab.gif)

```python
from papercheck.figures import inspect, style, export_bars

# fig is a Matplotlib figure you have already constructed.
print(inspect(fig, column=85))
export_bars(fig, "figure-values.csv", metric="AP")
style(fig, preset="acm")
fig.savefig("figure-checked.pdf", bbox_inches="tight")
```

Use `acm`, `nature`, `science` or `ieee` as independent starting palettes. Styling modifies the live figure and refreshes bar legends. Set custom legends after styling. Numeric values remain unchanged. Use new destination names. `inspect` requires a renderer such as Agg. The live figure check considers clipped labels, tick-size consistency, estimated print size, label collisions and bar hatches. `preview` produces original, grayscale, three approximate color-vision simulations and a 300-dpi column rendering. A small source gains no extra detail through resizing. See [the working example](../examples/plot.py).

Compare text like `D2 AP = 0.412`, a two-column TeX table row `D2 AP & 0.398 \\` or scoped labels like `ModelA/D2/AP = 0.412` with a CSV starting with `metric,value`. Use short labels without spaces for slash-separated claims. The optional source markers `\pcmetric{ModelA/D2/AP}{0.412}` and `\result{key}{value}` are parsed if your document already defines those macros. The default absolute tolerance is 0.00001. Percentages and fractions are separate units. Prefer an explicit model, split and metric when comparing multiple groups. No source gets silently rewritten.

## Optional model review

No key is needed for the default scanner. For local semantic analysis, install Ollama separately and choose a locally installed model. A cloud-backed Ollama model can forward data. Verify the runtime before using sensitive text. Set `MODEL_ID` to the model you want. Each request reviews at most the first 14,000 characters of eligible manuscript text in input order. Suggestions need an exact matching excerpt, which does not guarantee the interpretation is correct.

```bash
papercheck check paper.pdf --ai ollama --model "$MODEL_ID"
papercheck check paper.pdf --ai ollama --model "$MODEL_ID" --reviewer
```

**Remote review shares manuscript text.** Use only with authorization for all material and an appropriate provider policy. Supply credentials through the environment and add `--allow-remote` on the specific CLI run. In VS Code, **Optional AI Review of Current File…** asks for a provider, model, task and confirmation. No provider requests originate in the web app.

| Provider | Adapter | Credential |
| --- | --- | --- |
| `ollama` | [Local chat](https://docs.ollama.com/api/chat) | None |
| `openai` | [Chat Completions](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create) | `OPENAI_API_KEY` |
| `claude` | [Anthropic Messages](https://docs.anthropic.com/en/api/messages) | `ANTHROPIC_API_KEY` |
| `deepseek` | [DeepSeek Chat](https://api-docs.deepseek.com/api/create-chat-completion/) | `DEEPSEEK_API_KEY` |
| `custom` | OpenAI-compatible full `--endpoint` URL | `PAPERCHECK_API_KEY` if required |

```bash
papercheck check paper.pdf --ai openai --model "$MODEL_ID" --allow-remote
papercheck check paper.pdf --ai custom --endpoint "$CHAT_URL" --model "$MODEL_ID" --reviewer --allow-remote
```

See [privacy and retention](PRIVACY.md) and [third-party notices](THIRD_PARTY.md).
