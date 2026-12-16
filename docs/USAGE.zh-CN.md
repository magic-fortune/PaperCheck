# PaperCheck · 使用指南

[返回首页](../README.zh-CN.md) · [在线试用](https://magic-fortune.github.io/PaperCheck/)

[English](USAGE.md) · [隐私说明](PRIVACY.md) · [开发与 CI](DEVELOPMENT.md)

检查 PDF 里的作者信息，定位缺失的引用，核对正文与实验数据中的数值。浏览器版只在本机处理文件，无需账号或 API Key。

## 第一次使用

1. 用桌面 Chrome 打开发行包里的 **dist/PaperCheck.html**。如果下载的是源码，先执行 `python tools/build.py`。
2. 点 **查看示例**。示例首页写着 Anonymous authors，右侧「优先处理」会显示藏在 PDF 属性里的作者名。
3. 点 **发现邮箱地址**，左侧会高亮 PDF 原文。再点 **找不到引用的文献**，左侧会跳到 `main.tex` 第 10 行。
4. 点 **换一篇**，拖入自己的论文。需要核对跨文件引用时，把章节源文件和文献库一起加入。同一次检查中，重新添加同名文件会替换旧版本。

默认采用 **ISCA 2026 · 初次投稿**。点击这个入口可以切换会议、稿件阶段和匿名要求。选择「终稿」并保留「跟随会议与阶段」，点击「应用设置」后，会检查终稿首页是否仍有匿名占位文字、LaTeX 是否仍启用审稿模式。引用和数据检查继续生效。

## 选择会议

点击文件框下方的 **ISCA 2026 · 初次投稿**，再点 **投稿会议**。输入简称、年份或领域，如 `EuroSys 2027`、`ACL 短文`、`量子`。选中后点 **应用设置**。报告页也能切换目标，已有文件会重新检查。

[45 项会议配置和官方来源](VENUES.md) 覆盖 33 个会议系列，按届次和稿件类型分别列出。已保存的会议编号仍对应原来的届次。若旧配置已失效，请重新选择会议。命令行中 `iclr` 对应 2025 年，`iclr26` 对应 2026 年。运行 `papercheck venues` 可导出完整清单。

只列出可上传论文全文的阶段。单独的文字答辩不会增加修改稿选项。受邀修订、讨论期更新、ARR 重投等请按本轮通知选择。切换会议会回到初稿。编辑时，手动页数和匿名选项只用于相应会议的当前阶段。

| 会议 | 初投稿 | 中间阶段 | 终稿 |
| --- | --- | --- | --- |
| [ICML 2026](https://icml.cc/Conferences/2026/AuthorInstructions) | 8 页 | — | 9 页 |
| [ICLR 2026](https://iclr.cc/Conferences/2026/AuthorGuide) | 9 页 | 讨论期更新 10 页 | 10 页 |
| [ASPLOS 2026](https://www.asplos-conference.org/asplos2026/cfp/index.html) | 11 页 | 大修稿 13 页 | 13 页 |

**需核对**表示该阶段尚未预设上限。请核对会议指南或决定信，在「匿名设置、作者与检查阈值」中手动设置。报告的「检查范围与限制」会逐份列出估算正文页数和 PDF 总页数。若未识别到参考文献等分界，估算可能偏高。[KDD 2026 重投](https://kdd2026.kdd.org/research-track-call-for-papers/) 默认首页为修改说明，从第 2 页开始计算正文。

部分会议另有 PDF 总页数上限。手动填写页数会覆盖预设的正文和总页数限制。字数、最低页数和豁免条件仍需人工核对。

## 使用入口

| 入口 | 操作 |
| --- | --- |
| Chrome 扩展 | 解压 `dist/papercheck-chrome.zip`，在 `chrome://extensions` 开启开发者模式，用「加载已解压的扩展程序」选择含 manifest.json 的目录。 |
| VS Code 扩展 | 扩展菜单中选择「从 VSIX 安装」，选中 `dist/papercheck-1.4.0.vsix`。在命令面板搜索 PaperCheck，先选择会议和阶段，再检查当前文件或一组文件。 |
| Python 命令行 | 需要 Python 3.10 以上和 Node.js 20 以上。运行下面的安装命令。 |
| 静态网页 | 可使用 `papercheck serve` 本地启动，或将 `papercheck/web` 部署到静态站点。Pages 工作流在主分支更新后自动部署单文件版及下载包。 |
| GitHub Actions | 使用项目根目录的 `action.yml`。请留意托管运行器和日志的访问范围。 |

```bash
python -m venv .venv
source .venv/bin/activate
python -m pip install '.[figures]'
papercheck check examples/ --config examples/papercheck.json --fail-on never
papercheck check examples/review.pdf --venue isca26 --stage final --json
papercheck preview examples/bars.png --out build/vision --column 85
```

VS Code 的文本检查和离线面板无需安装 Python。要直接从编辑器检查 PDF、图片或使用模型，需要安装命令行工具并把用户级设置 `papercheck.python` 指向对应的 Python 解释器。`papercheck.names` 用来保存人名与单位别名。命令行可通过 `--name` 多次指定，也可以复制 [配置样例](../examples/papercheck.json) 到本地私有的 `papercheck.private.json`，用 `--config` 指定。

## 如何看报告

- **优先处理**包含 PDF 属性或正文中的直接身份信息，以及已提供文献库中缺少的键。**需核对**包含自引、机构、基金、页数、数值和灰度风险。**提示**帮助清理未使用的文献、图表标签或缩写。
- 浏览器版会显示检查范围。命令行额外检查内嵌字体、PDF 中图片的实际 DPI 和潜在文字重叠。LaTeX 宏可能隐藏作者字段，需对照最终 PDF。扫描件和转曲文字需人工查看。
- 用 `papercheck venues iclr26` 查看单个会议的阶段、上限和指南。未开放的阶段会返回错误。可手动指定 `--limit`、`--blind` 或 `--no-blind`。
- 数据核对支持 `D2 AP = 0.412`、`ModelA/D2/AP = 0.412`、两列 TeX 表格以及表头为 `metric,value` 的 CSV。不同模型请使用独立的完整标签。使用 `papercheck.figures.export_bars` 从 Matplotlib 导出实际柱值。程序不会根据位图反推精确数值，也不会改写原稿。
- 命令行退出码 0 表示没有触发指定的失败条件，1 表示存在达到阈值的结果，2 表示检查未能正常完成。请先看覆盖范围，结果为空不能证明完全匿名。

## 图表打印效果

点击阅读区左上角的文件名，选择示例里的 `bars.png` 或自己的图片。打开 **印刷预览**，可以对照原图查看黑白打印、三种色觉模拟或单栏缩放效果。展开「生成 Matplotlib 配色与条纹代码」即可复制绘图代码。

![用不同条纹改善灰度打印时柱状图的可读性](figure-lab.gif)

## 可选模型审查

```bash
papercheck check paper.pdf --ai ollama --model "$MODEL_ID" --reviewer
```

请先安装 Ollama，选择已下载的本地模型，将 MODEL_ID 替换成你使用的模型名。`--reviewer` 启用方法、论据和实验设计方面的审稿建议。未指定该参数时关注匿名线索、术语和数据。模型最多读取前 14,000 个字符。系统只保留能在输入中定位引文的建议，仍需人工判断。

也支持 OpenAI、Claude、DeepSeek 和自定义兼容接口。云端审查需要单独授权，命令行使用 `--allow-remote`，VS Code 每次使用前会询问。请勿将未获授权的未发表论文或敏感内容发送到外部服务。密钥只从环境变量读取。详见 [模型接口](USAGE.md#optional-model-review)。
