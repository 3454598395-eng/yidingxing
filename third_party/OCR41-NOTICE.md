# Local text recognition

These files are bundled for offline use in the Android and portable editions. The Apple editions use Vision. The source packages are distributed under the Apache License 2.0. See ocr41/LICENSE and the adjacent bundled dependency notices.

- [Tesseract.js 6.0.1](https://www.npmjs.com/package/tesseract.js/v/6.0.1) supplies tesseract.min.js and worker.min.js, with the corresponding *.LICENSE.txt files.
- [tesseract.js-core 6.0.0](https://www.npmjs.com/package/tesseract.js-core/v/6.0.0) supplies tesseract-core-lstm.wasm.js.
- [@tesseract.js-data/chi_sim 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/chi_sim/v/1.0.0) and [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) supply the compressed Simplified Chinese and English 4.0.0_best_int data.

The application builds a local worker with restricted resource loading in web/ocr41.js. See the [offline resource configuration](https://github.com/naptha/tesseract.js/blob/master/docs/local-installation.md).
