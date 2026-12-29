# 贡献指南

<p><a href="../../CONTRIBUTING.md">English</a> | <b>简体中文</b></p>

感谢你帮助改进 cc-glance。这份指南说明如何提出改动，以及合并前需要满足什么要求。

参与即表示你同意遵守[行为准则](../../CODE_OF_CONDUCT.md)。安全问题请按 [SECURITY.md](../../SECURITY.md) 私下报告，不要发在公开 issue 里。

## 参与方式

- **报告 bug**：用 bug 表单提一个 issue。排版问题请附上截图和面板宽度。
- **提出改动**：想在这一行里加新内容或新设置，请先提 issue，商定做法后再动手。
- **提问**：用提问表单提一个 issue。
- **提交 pull request**：代码、文档和翻译的修正可以直接提交。

## 开发环境

> [!NOTE]
> 需要 git 和较新版本的 [Claude Code](https://code.claude.com/docs)。不需要安装其他依赖，也没有构建步骤。

```sh
git clone https://github.com/<you>/cc-glance.git   # your fork
cd cc-glance
claude plugin validate .
claude plugin test .
claude --plugin-dir .       # try it in a session
```

## 流程

1. Fork 仓库，从 `main` 创建一个短期分支，按 [Conventional Branch](https://conventionalbranch.org/) 命名，例如 `bugfix/narrow-panel`。
2. 每个提交只做一件事，提交信息使用 [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/) 格式。
3. 向 `main` 提交 pull request，标题使用同样的格式，它会成为 merge commit 的标题。你的提交会原样留在历史里，所以请在评审前把零碎的修补并入它们所修补的提交。
4. CI 通过并经维护者批准后才会合并。互不相关的改动请拆成多个 pull request。

## 改动要求

- **设计**：遵守 [`AGENTS.md`](../../AGENTS.md) 里的设计规则。这一行要保持安静，面板变窄时不丢内容，没有充分理由不增加新内容或新设置。
- **界面**：VS Code、桌面版和终端的绘制方式各不相同。请在 pull request 里说明在哪里试过，看得见的改动请附截图。
- **测试**：如果某个回归问题没有其他测试能发现，就为它加一个测试。
- **文档同步更新**：在同一个 pull request 里更新 README、`CHANGELOG.md`（Unreleased）和 `docs/i18n/` 里的翻译。如果你不写中文，说明一下，维护者会更新这些文件。
- **AI 辅助**：欢迎使用，但你要对提交的内容负责，请先读过并测试过。

## 提交 pull request 之前

- [ ] `claude plugin validate .` 通过。
- [ ] `claude plugin test .` 通过。
- [ ] 文档和翻译与改动一致。

## 许可证

贡献的内容按仓库的 [MIT 许可证](../../LICENSE)接受。
