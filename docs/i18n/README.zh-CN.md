<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../assets/brand/svg/wordmark/wordmark-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="../../assets/brand/svg/wordmark/wordmark-light.svg">
  <img alt="cc-glance" src="../../assets/brand/svg/wordmark/wordmark-light.svg" width="380">
</picture>

<p><b>Claude Code 输入框上方安静的一行：项目、分支、context 和套餐额度</b></p>

<p>
  <a href="../../LICENSE"><img alt="License" src="https://img.shields.io/github/license/luhanghong/cc-glance"></a>
  <a href="https://github.com/luhanghong/cc-glance/actions/workflows/check.yml"><img alt="check" src="https://github.com/luhanghong/cc-glance/actions/workflows/check.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/luhanghong/cc-glance/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/luhanghong/cc-glance"></a>
  <a href="#-快速开始"><img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-D97757?logo=claude&logoColor=white"></a>
  <a href="CONTRIBUTING.zh-CN.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-brightgreen"></a>
  <a href="https://www.conventionalcommits.org"><img alt="Conventional Commits" src="https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white"></a>
  <!-- Reserved badge: uncomment after the first release.
  <a href="https://github.com/luhanghong/cc-glance/releases"><img alt="Release" src="https://img.shields.io/github/v/release/luhanghong/cc-glance"></a>
  -->
</p>

<p>🌐 <a href="../../README.md">English</a> | <b>简体中文</b></p>

</div>

一个 Claude Code 插件，一眼回答四个问题：在哪个项目、哪个分支、context 用了多少，以及套餐额度能不能撑到重置。支持 VS Code 扩展、桌面版和终端。

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../.github/assets/demo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset="../../.github/assets/demo-light.png">
    <img alt="VS Code 里的效果：上面是平时的样子，下面提醒 5 小时额度将在 1h20m 后用完" src="../../.github/assets/demo-light.png" width="672">
  </picture>
</p>

## ✨ 亮点

- **平时安静**：文字保持灰色，只有额度或 context 需要你留意时，才出现颜色和几个字的提醒。
- **不只看百分比，还看速度**：照现在的速度，额度会在重置前用完时，它会告诉你还能用多久。
- **按真实可用的 context 计算**：以你的自动压缩窗口为准。
- **详情一点就到**：点一下打开，再点一次关闭。
- **面板变窄也不丢内容**：放不下就换行，不会删掉任何一项。

## 🚀 快速开始

在终端的 Claude Code 会话中：

```text
/plugin install cc-glance --marketplace luhanghong/cc-glance
```

或在 shell 中：

```sh
claude plugin install cc-glance --marketplace luhanghong/cc-glance
```

安装到 user scope 后，VS Code 扩展（2.1.299 或更高版本）和桌面版 Code tab 的本地会话也能使用。已在 Claude Code 2.1.358 上测试。

## 📖 怎么看

用量默认画成圆环，按真实比例显示，也可以换成进度条。终端只能用字符画圆环，所以每次填充四分之一。下面是终端里使用进度条的样子：

```text
my-app (main* ↑2) | ctx ===------- 34% | 5h ==-------- 23% 2h30m | 7d ====------ 41% 3d
```

- `(main* ↑2)`：当前分支，`*` 表示有未提交的改动，后面是还没推送的提交数。
- `my-app › lib (main)`：Claude 正在另一个仓库（例如 submodule）里工作，分支也是那个仓库的。它有没有未提交的改动不会显示，因为 Claude Code 只提供会话自身仓库的状态。
- `ctx`：context 用了多少。比例按自动压缩窗口计算（由你或模型设定），而不是模型的完整窗口。详情面板会显示已用的 token 数、总量，以及用到多少时触发自动压缩。
- `5h`、`7d`：5 小时额度和周额度已用的比例，以及距离重置的时间。
- `--`：暂时没有数据。额度随 Claude 的回复一起返回，所以新会话在第一条回复之前没有数字。

一切正常时，用量图形是 Claude 的橙色，文字是灰色。只有需要你留意时，对应的图形和数字才会变黄或变红，并附上几个字：

| 显示 | 含义 |
| --- | --- |
| `out in 1h20m` | 照现在的速度，额度会在重置前用完 |
| `high` | 已用 80% 或更多 |
| `near limit`、`nearly full` | 已用 95% 或更多 |
| `at limit` | 额度已用完 |

窗口过了 10%、并且额度用了 20% 之后才判断速度，所以刚开始的一阵密集使用不会触发提醒。

面板变窄时不会丢掉任何内容：用量先移到项目名下面一行，再窄就自动换成更多行。

点击每一项会打开它自己的详情，再点一次关闭：

- `ctx`：context 里都有什么（分类与 `/context` 相同）、memory 文件、何时触发自动压缩，以及 prompt cache。
- `5h`、`7d`：两项额度准确的重置时刻和消耗速度。
- `⚙`，或运行 `/cc-glance`：打开设置。

除终端外，仓库托管在 GitHub 时，点击分支名会打开它在 GitHub 上的页面。还没推送过的分支没有页面，GitHub 会显示 404。

## ⚙️ 设置

以下设置可以在设置面板、`/config` 和安装时的界面里修改，三处是同一份：

| 设置 | 可选值 |
| --- | --- |
| Style（用量样式） | `rings`（圆环，默认）、`segments`（方块），或 `dots`（圆点，和方块等长，刻度更细） |
| 项目名、分支、未推送提交数、context、5 小时额度、周额度、重置时间 | 开（默认）或关 |

关掉的内容不再出现在这一行里，包括它的提醒。

### 在 VS Code 里隐藏插件标注

VS Code 会在内容上方写一行 "From the cc-glance plugin"，方便你分辨哪些内容来自插件，而且[没有提供隐藏它的设置](https://github.com/anthropics/claude-code/issues/102999)。打开 Hide plugin label（默认关闭）可以只隐藏本插件的这一行：

- 它会在这台电脑上，给已安装的 Claude Code 扩展的 `index.css` 和 `newLook.css` 各加一条带标记的规则。这不是官方支持的修改方式。
- 每次改动后需要重新加载 VS Code 窗口。扩展更新后标注会重新出现，等 cc-glance 运行过一次，再重新加载窗口就会消失。
- 关掉这个设置，或停用、卸载 cc-glance，都会把规则移除。

## 🔍 局限与隐私

- 只有会返回额度数据的套餐才显示额度。使用 API key 时，只显示项目、分支和 context。
- Claude Code 只向插件提供 5 小时和周额度，所以不显示单个模型的额度，请用 `/usage` 查看。
- VS Code 会把插件名标在这一行上方，除非你[隐藏了标注](#在-vs-code-里隐藏插件标注)，开头的效果图就是隐藏后的样子。圆环的颜色不跟随主题。
- 换了系统或字体后，`segments` 和 `dots` 的长度可能略有差别。
- 在终端里，如果已有显示用量的 status line，部分数字会重复。

cc-glance 不发起网络请求。它的设置保存在 Claude Code 的 `settings.json` 里。如果你隐藏了插件标注，它还会记下改过哪些文件，以便还原。

## 🤝 参与贡献

欢迎提 issue 和 pull request。环境搭建、流程和改动要求见[贡献指南](CONTRIBUTING.zh-CN.md)。

## ⚖️ 法律信息

- **许可证**：[MIT](../../LICENSE)
- **行为准则**：[Contributor Covenant 3.0](../../CODE_OF_CONDUCT.md)
- **安全**：请按 [SECURITY.md](../../SECURITY.md) 私下报告漏洞

## ⭐ 星标历史

<a href="https://www.star-history.com/#luhanghong/cc-glance&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=luhanghong/cc-glance&type=Date&theme=dark">
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=luhanghong/cc-glance&type=Date">
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=luhanghong/cc-glance&type=Date" width="600">
  </picture>
</a>
