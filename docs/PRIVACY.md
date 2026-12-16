# Data handling

The portable HTML page contains a synthetic example, the rule engine, fonts supplied by the browser and the PDF.js parser. It blocks network fetches with a content security policy. The hosted and extension variants load their own local assets. They do not submit your manuscript to a server. The Chrome extension asks for no host access. Following a venue link opens the publisher's website.

Selected files remain in memory while you work. **New check** clears the loaded files and results. Review settings, including typed aliases, remain in the tab until you reset them or reload the page. Browser history, explicitly saved reports, editor output, operating system caches and downloaded previews are outside that control. Reports may contain filenames, bibliographic keys, excerpts, author fields and document diagnostics. Share them with care. Avoid posting real manuscript data in issue reports.

The Python scanner reads supplied files. A directory scan includes supported files recursively. Use a file list for confidential projects. Do not treat the parsers as a sandbox for hostile files. Keep Python packages and bundled PDF.js up to date. No TeX, plot scripts or repository links are executed by a scan.

Optional semantic review uses the first 14,000 characters from supported manuscript text in input order. This may include metadata written into TeX or text extracted from a PDF. The integration skips separate BibTeX, CSV, log and raster files. It sends plain text and system instructions, without tools. The CLI never reads an AI provider or endpoint from a manuscript or its rules file. Environment variables hold credentials. A custom endpoint receives only the dedicated PAPERCHECK_API_KEY credential if set. Remote requests require explicit consent. Ollama targets loopback and requires a local model for offline operation. Do not select a cloud-backed model for confidential material.

Manuscripts scanned on GitHub Actions are processed on the selected runner. Log visibility follows repository settings. A local run is preferable for unpublished manuscripts. Only synthetic examples are included here.
