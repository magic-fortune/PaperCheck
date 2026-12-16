<div align="center">

<img src="papercheck/web/mark.svg" alt="" width="54">

# PaperCheck

**投稿前，检查论文里的匿名信息、引用、实验数值和图表。**

[**在线试用 ↗**](https://magic-fortune.github.io/PaperCheck/)　·　[下载离线版](https://magic-fortune.github.io/PaperCheck/PaperCheck-offline.zip)　·　[English](README.md)

论文留在你的设备上。浏览器版无需登录，也无需 API Key。

</div>

[![示例论文首页写着匿名，PDF 的作者属性里仍然保留 Morgan Example。点击打开 PaperCheck。](docs/example.svg)](https://magic-fortune.github.io/PaperCheck/)

## 用一篇匿名论文试试

点击 **[在线试用](https://magic-fortune.github.io/PaperCheck/) → 查看示例**。示例中的五个文件都是专门构造的，第一次体验不用提供自己的论文。

1. **查匿名信息**　首页写着 *Anonymous authors*，展开「优先处理」里的作者提示，会发现 PDF 属性里还留着人名。
2. **回到出错的位置**　点邮箱提示，左侧会高亮 PDF 原文。点缺失引用，左侧会跳到 [main.tex 第 10 行](examples/main.tex#L10) 的 `unknown2024`。
3. **切换到终稿**　点开会议设置，选择「终稿」并应用。此时检查重点会转为首页是否还写着匿名、源文件是否还启用了审稿模式。

检查自己的论文时，点击「换一篇」，选好会议和阶段，再拖入 PDF。把各章节的 TeX 文件和 BibTeX 文献库一起加入，就能跨文件检查引用。

## 投稿前值得核对的五件事

| 你关心的问题 | PaperCheck 能帮你查什么 |
| --- | --- |
| 审稿人能看到作者身份吗？ | 检查 PDF 属性、批注、邮箱、署名、致谢与链接。还可以添加姓名和实验室别名。 |
| 这一版超页了吗？ | 分别估算正文页数、统计 PDF 总页数，并与所选会议阶段的要求比较。 |
| 引用能正常解析吗？ | 对照 TeX、文献库和编译日志，定位缺失的引用键、标签和编译警告。 |
| 更新结果后，摘要和表格同步了吗？ | 对照同名指标和 CSV。示例中摘要写的是 **0.412**，表格里却有 **0.398**，需要确认两处是否指同一项实验。 |
| 读者把图打印成黑白还能区分吗？ | 预览灰度、色觉差异和单栏宽度下的效果，生成带不同条纹的 Matplotlib 样式代码。 |

[**查看 33 个会议系列的 45 项配置及官方来源 →**](docs/VENUES.md) 按届次和赛道选择。20 项只列初稿和终稿，另有 25 项支持修订稿。标有「需核对」的阶段，请按官方指南或决定信确认页数。

<details>
<summary><strong>展开看柱状图加条纹前后的打印效果</strong></summary>

![彩色和灰度打印下，纯色柱与条纹柱的对比](docs/figure-lab.gif)

[图表使用说明](docs/USAGE.zh-CN.md#图表打印效果) · [Matplotlib 示例](examples/plot.py)

</details>

## 选择使用方式

| 入口 | 用法 |
| --- | --- |
| [在线版](https://magic-fortune.github.io/PaperCheck/) | 用较新的桌面版 Chrome 打开即可。 |
| [离线 HTML](https://magic-fortune.github.io/PaperCheck/PaperCheck-offline.zip) | 解压后双击 `PaperCheck.html`，已包含 PDF 阅读器、规则和示例。 |
| [Chrome 扩展](https://magic-fortune.github.io/PaperCheck/papercheck-chrome.zip) | 解压，在 `chrome://extensions` 开启开发者模式，点击「加载已解压的扩展程序」。扩展不申请其他网站的访问权限。 |
| [VS Code 扩展](https://magic-fortune.github.io/PaperCheck/papercheck.vsix) | 在扩展菜单选择「从 VSIX 安装」，再到命令面板搜索 PaperCheck。 |
| [命令行](docs/USAGE.zh-CN.md#使用入口) · [CI](docs/DEVELOPMENT.md#use-as-a-local-github-action) | 批量检查、导出 JSON 或设置自动检查的失败条件。 |

两款扩展均为未签名的开发版。[下载校验值](https://magic-fortune.github.io/PaperCheck/SHA256SUMS) · [完整使用指南](docs/USAGE.zh-CN.md)

### 从源码构建离线版

安装 Python 3.10 或更高版本后运行以下命令。构建网页版只需要 Python 标准库。

```bash
git clone https://github.com/magic-fortune/PaperCheck.git
cd PaperCheck
python3 tools/build.py
```

双击 `dist/PaperCheck.html` 即可打开。若要使用命令行，另需 Node.js 20 或更高版本，建议在 Python 虚拟环境里运行以下命令。

```bash
python3 -m pip install .
papercheck check examples/ --venue isca26 --stage initial --fail-on never
```

## 隐私和检查范围

网页版在本机处理文件，涉密或未公开稿件可使用离线版。导出的报告可能含姓名、文件路径和原文片段，请谨慎分享。命令行和编辑器提供可选的模型审查功能，向远程服务发送内容前需要单独授权。CI 会在选定的运行器上处理文件。

扫描件、特殊字体、复杂宏和间接身份线索可能漏检。请自行核对最终 PDF，页数豁免和匿名要求以当届会议指南和决定信为准。

[隐私说明](docs/PRIVACY.md) · [第三方组件](docs/THIRD_PARTY.md) · [开发与测试](docs/DEVELOPMENT.md)

**发现会议规则过期了？** 欢迎[提交反馈](https://github.com/magic-fortune/PaperCheck/issues/new)，请附会议名称、年份、赛道、投稿阶段和官网链接。复现问题时请用虚构示例，保护未发表的稿件。
