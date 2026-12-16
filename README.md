<div align="center">

<img src="papercheck/web/mark.svg" alt="" width="54">

# PaperCheck

**Catch submission mistakes in your PDF, LaTeX sources and figures.**

[**Open PaperCheck ↗**](https://magic-fortune.github.io/PaperCheck/)　·　[Download offline](https://magic-fortune.github.io/PaperCheck/PaperCheck-offline.zip)　·　[简体中文](README.zh-CN.md)

Runs in your browser. Your manuscript stays on your device. No account or API key required.

</div>

[![A sample paper shows Anonymous authors on page one, but the PDF author field still contains Morgan Example. Open PaperCheck to try the example.](docs/example.svg)](https://magic-fortune.github.io/PaperCheck/)

## Try the anonymous paper

Click **[Open PaperCheck](https://magic-fortune.github.io/PaperCheck/) → Try example**. The five sample files are synthetic, so you can explore the report without choosing a paper of your own.

1. **Check the PDF properties.** The first page says *Anonymous authors*. Expand the author finding to see the name left in the file.
2. **Follow the evidence.** Select the email to highlight it in the PDF. Select the missing citation to jump to `unknown2024` on [line 10 of main.tex](examples/main.tex#L10).
3. **Switch to camera-ready.** Open the conference settings, change the stage and apply. The checker now looks for anonymous placeholders left in the final version.

For your own paper, select **New check**, choose the conference and stage, then drop in the PDF. Add the TeX files and bibliography together to resolve citations across chapters.

## What to check before you submit

| Question | Where to look |
| --- | --- |
| Can a reviewer identify me? | PDF metadata, annotations, email addresses, author fields, acknowledgements and links. Add your own names or lab aliases for a more specific check. |
| Does this version fit? | Compare the estimated body length and total PDF pages with the selected conference profile. Follow the linked guide for exceptions. |
| Will my references resolve? | Match TeX citations and labels with the supplied sources, bibliography and build log. |
| Did the numbers drift? | Compare results with matching labels across the abstract, tables and CSV. In the example, the abstract reports **0.412** while a table reports **0.398**. Check that they refer to the same experiment. |
| Will readers distinguish the bars? | Preview a figure in grayscale, with simulated color vision differences or at single-column width. Generate Matplotlib styling code with distinct hatches. |

[**Browse all 45 profiles across 33 conference series →**](docs/VENUES.md) Each profile is tied to a year and track. Twenty offer initial and final submissions only. The other 25 also include a manuscript revision stage. **Check guide** flags a limit you need to verify yourself.

<details>
<summary><strong>See what happens when the figure is printed in grayscale</strong></summary>

![A color and grayscale comparison of grouped bars with and without hatching](docs/figure-lab.gif)

[Figure workflow](docs/USAGE.md#figures-and-data) · [Matplotlib example](examples/plot.py)

</details>

## Choose how to run it

| Option | Get started |
| --- | --- |
| [Browser](https://magic-fortune.github.io/PaperCheck/) | Open the link in a recent desktop Chrome browser. |
| [Offline HTML](https://magic-fortune.github.io/PaperCheck/PaperCheck-offline.zip) | Unzip and open `PaperCheck.html`. It includes the PDF reader, rules and demo. |
| [Chrome extension](https://magic-fortune.github.io/PaperCheck/papercheck-chrome.zip) | Unzip, enable Developer mode in `chrome://extensions` and choose **Load unpacked**. The extension requests no access to other sites. |
| [VS Code extension](https://magic-fortune.github.io/PaperCheck/papercheck.vsix) | Choose **Extensions → Install from VSIX…**, then search for **PaperCheck** in the Command Palette. |
| [Command line](docs/USAGE.md#cli-quick-start) · [CI](docs/DEVELOPMENT.md#use-as-a-local-github-action) | Run checks on saved files, export JSON or set a failure threshold in a build. |

The extensions are unsigned developer builds. [Download checksums](https://magic-fortune.github.io/PaperCheck/SHA256SUMS) · [Installation details](docs/USAGE.md#choose-an-entry-point)

### Build the offline app from source

With Python 3.10+ installed, run the following commands. The browser build uses the standard library.

```bash
git clone https://github.com/magic-fortune/PaperCheck.git
cd PaperCheck
python3 tools/build.py
```

Open `dist/PaperCheck.html`. For the CLI, add Node.js 20+ and install the Python package in a virtual environment.

```bash
python3 -m pip install .
papercheck check examples/ --venue isca26 --stage initial --fail-on never
```

## Privacy and limits

The web app checks files locally. For confidential work, you can download the single-file app and open it offline. Reports can include names, paths and excerpts. Optional model review is separate from the browser and needs explicit permission for remote requests. CI processes files on the runner.

Review the final PDF yourself. Scanned pages, unusual fonts, custom macros and indirect identity clues can escape detection. PaperCheck estimates page counts and flags items for review. The conference guide and decision letter determine the rules for your paper.

[User guide](docs/USAGE.md) · [Data handling](docs/PRIVACY.md) · [Third-party notices](docs/THIRD_PARTY.md) · [Development](docs/DEVELOPMENT.md)

**Spotted an outdated rule?** [Open an issue](https://github.com/magic-fortune/PaperCheck/issues/new) with the conference, year, track, stage and official link. Please use a synthetic example to reproduce a bug.
