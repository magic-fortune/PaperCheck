# Development

## Components

- `papercheck/web/checks.js` runs the same structured rules in the browser, the editor and the CLI. `venues.js` holds the edition, policy, link, date and scope of each profile. `zh.js` maps identifiers to Chinese explanations.
- `papercheck/extract.py` turns local PDFs and images into structured observations. The browser uses PDF.js and Canvas. Different extraction engines have different coverage and may report different counts.
- `papercheck/figures.py` handles Matplotlib inspection, restyling, CSV export and image previews. `tools/demo.py` generates the README animation.
- `papercheck/ai.py` is the only provider adapter. It does not execute model output. `tests/test_local.py` supplies synthetic provider responses.
- `vscode/` contains the desktop extension. `chrome/` contains the MV3 toolbar launcher. `tools/build.py` packages both with the assets they need.

## Conference stages

Keep the stable IDs for initial, revision and final in the shared catalogue. Only enable revision when an official call or author guide supports a full-text update. An author response alone does not qualify. Add the source URL for the exact year and track. Leave an unknown stage limit null. Document any extra pages or exclusions. Regenerate the table with the command below and test the available stage combinations.

## Rebuild and test

Run from the repository root with Python 3.10+ and Node.js 20+.

```bash
python -m pip install '.[dev]'
node tools/venues.cjs
python tools/sample_pdf.py
python -m tools.demo
python tools/build.py
python -m pytest -q
node --test tests/*.test.cjs
python -m pip wheel --no-deps --wheel-dir dist .
python tools/build.py
python tools/verify.py
```

The generated PDF intentionally contains clues and errors. Avoid using real submissions as fixtures. The `build` command synchronizes the static demo with the synthetic examples. If you change any bundled assets, rebuild the wheel and extension packages. Build outputs are ignored by Git. Attach them as release assets when publishing.

The optional end-to-end browser test requires Playwright and a supported Chromium runtime. Run `npm install --no-save playwright`, `npx playwright install chromium` and `node tests/ui.cjs` after building. A screenshot is written under `build/`. The automated workflow uses that sequence on a hosted runner. To test the VS Code extension in development, open the repository and press F5 after building.

## Use as a local GitHub Action

Place a reviewed copy of this project under `tools/papercheck` in the manuscript repository. This example sends no model requests. Review the log visibility of your runner.

```yaml
name: Paper preflight
on: [pull_request]
permissions:
  contents: read
jobs:
  paper:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - uses: actions/setup-node@v4
        with:
          node-version: '22'
      - uses: ./tools/papercheck
        with:
          path: manuscript/
          venue: isca26
          stage: initial
          fail-on: error
```

## GitHub Pages

The Pages workflow deploys pushes to `main` and accepts manual runs. Select GitHub Actions as the Pages source in the repository settings. Reproduce the deployment locally with `python tools/site.py` and serve it with `python -m http.server 8765 --bind 127.0.0.1 --directory build/site`. Only the portable page, offline ZIP, Chrome ZIP, VSIX and checksums go into the site. The page includes the demo files. Keep real manuscripts out of both `examples/` and `papercheck/web/sample/`.

## Adding checks

Give new rules a stable ID and an actionable location. Use `review` for uncertain signals. Document extraction limitations and add a negative example for named and final manuscripts. For venue changes, verify the exact edition and track against an official source and update the snapshot date. For new providers, use a dedicated environment variable, an explicit consent path, response validation and mock-only tests.
