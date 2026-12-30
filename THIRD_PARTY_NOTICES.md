# 第三方组件与声明

医定行自有代码按 [MIT](LICENSE) 授权。下列上游内容保留各自的版权和许可证。重新分发源码、单文件页面或安装包时，请一并保留适用的声明。

| 组件 | 用途与位置 | 许可证与声明 |
| --- | --- | --- |
| [PDF.js](https://github.com/mozilla/pdf.js) 5.7.284 | PDF 渲染和文本提取，`third_party/pdf.min.mjs` 和 `pdf.worker.min.mjs` | [Apache-2.0](third_party/Apache-2.0.txt) |
| [KaTeX](https://github.com/KaTeX/KaTeX) 0.19.1 | 公式排版，`third_party/katex/` | [MIT](third_party/katex/LICENSE) |
| KaTeX 字体 | 公式用 WOFF2 字体，`third_party/katex/fonts/` | [SIL OFL 1.1](third_party/katex/OFL-1.1.txt) 和[版权及保留字体名](third_party/katex/FONT-NOTICES.txt) |
| [ts-fsrs](https://github.com/open-spaced-repetition/ts-fsrs) 5.2.3 | 间隔复习，`third_party/fsrs/` | [MIT](third_party/fsrs/LICENSE) |
| Tesseract.js 6.0.1、tesseract.js-core 6.0.0、简中和英文语言包 | Android 和离线 HTML 的本地识字，`third_party/ocr41/` | [Apache-2.0](third_party/ocr41/LICENSE)、[来源和版本](third_party/OCR41-NOTICE.md)、[主程序依赖声明](third_party/ocr41/tesseract.min.js.LICENSE.txt)、[Worker 依赖声明](third_party/ocr41/worker.min.js.LICENSE.txt) |
| 周日校园 / KeXiaoMiao Contributors | 教务、学习通适配中的上游实现，见 `web/academic42.js` 和 `web/chaoxing42.js` | [MIT](third_party/SundayCampus-LICENSE.txt) |
| [Playwright Core](https://github.com/microsoft/playwright) | 浏览器测试，版本由 `package-lock.json` 固定。通过 npm 安装，不随应用打包 | [Apache-2.0](third_party/Apache-2.0.txt) |

`build.py` 为离线使用内联脚本、样式、字体和部分数据，并将许可声明嵌入页面。请保留上游文件与构建时插入的注释。Apple 版使用系统提供的 Vision 识字。

学校、学习通和模型服务名称仅用于指明适配对象。使用外部服务仍需相应账号和权限。仓库许可不授予对用户导入资料、第三方平台内容或标识的额外权利。
