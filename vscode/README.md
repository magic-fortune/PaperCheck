# PaperCheck for VS Code

Use **PaperCheck: Select Conference and Stage** and choose the edition. The next menu shows available manuscript stages, anonymity defaults and page limits. Check the decision letter before using an invited revision. Run **Check Current File** from the editor or Explorer. Use **Check Manuscript Files…** to resolve references across selected files. Findings appear in Problems and the PaperCheck output channel.

The bundled text checks and **Open Paper Review** work without an API key or a Python installation. The offline reader also accepts PDFs. For native PDF or image checks in the editor and optional AI review, install the project wheel with Python 3.10+, make Node 20+ available on PATH and set the machine setting `papercheck.python` to the Python executable. Set local aliases in `papercheck.names`. AI review requires a separate command and a per-run confirmation. Keep credentials in environment variables.

No guarantee of anonymity or publisher compliance. Check the actual rendered submission and conference edition.
