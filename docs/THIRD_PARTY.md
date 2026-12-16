# Third-party components

The browser reader bundles Mozilla PDF.js 6.2.108 legacy builds and packaged CMaps and standard fonts from pdfjs-dist. Keep [Apache-2.0](../papercheck/web/vendor/LICENSE), [CMap notices](../papercheck/web/vendor/cmaps/LICENSE), [Foxit](../papercheck/web/vendor/standard_fonts/LICENSE_FOXIT) and [Liberation](../papercheck/web/vendor/standard_fonts/LICENSE_LIBERATION) with the corresponding assets. The standalone HTML embeds the two JS modules and Apache license, without the CMap or font collections. The build script escapes closing script sequences for HTML embedding.

The three approximate color transformations use coefficients rounded from the full-severity matrices published by [Machado, Oliveira and Fernandes](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html). The previews apply a simplified RGB transform and do not reproduce calibrated vision or print conditions. Journal names denote independent presets and are not endorsements.

Third-party components retain their original terms.
