<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="assets/brand/svg/wordmark/wordmark-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="assets/brand/svg/wordmark/wordmark-light.svg">
  <img alt="cc-glance" src="assets/brand/svg/wordmark/wordmark-light.svg" width="380">
</picture>

<p><b>One quiet line above the Claude Code prompt: project, branch, context, and plan limits</b></p>

<p>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/github/license/luhanghong/cc-glance"></a>
  <a href="https://github.com/luhanghong/cc-glance/actions/workflows/check.yml"><img alt="check" src="https://github.com/luhanghong/cc-glance/actions/workflows/check.yml/badge.svg?branch=main"></a>
  <a href="https://github.com/luhanghong/cc-glance/commits/main"><img alt="Last commit" src="https://img.shields.io/github/last-commit/luhanghong/cc-glance"></a>
  <a href="#-quick-start"><img alt="Claude Code plugin" src="https://img.shields.io/badge/Claude%20Code-plugin-D97757?logo=claude&logoColor=white"></a>
  <a href="CONTRIBUTING.md"><img alt="PRs welcome" src="https://img.shields.io/badge/PRs-welcome-brightgreen"></a>
  <a href="https://www.conventionalcommits.org"><img alt="Conventional Commits" src="https://img.shields.io/badge/Conventional%20Commits-1.0.0-FE5196?logo=conventionalcommits&logoColor=white"></a>
  <!-- Reserved badge: uncomment after the first release.
  <a href="https://github.com/luhanghong/cc-glance/releases"><img alt="Release" src="https://img.shields.io/github/v/release/luhanghong/cc-glance"></a>
  -->
</p>

<p>🌐 <b>English</b> | <a href="docs/i18n/README.zh-CN.md">简体中文</a></p>

</div>

A plugin that answers four questions at a glance: which project, which branch,
how full the context is, and whether your plan limits will last until they
reset. It works in the VS Code extension, the desktop app, and the terminal.

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/assets/demo-dark.png">
    <source media="(prefers-color-scheme: light)" srcset=".github/assets/demo-light.png">
    <img alt="The line in VS Code: calm on top, and with a warning that the 5-hour limit runs out in 1h20m below" src=".github/assets/demo-light.png" width="672">
  </picture>
</p>

## ✨ Highlights

- **Quiet until it matters**: text stays gray, and color and a few words appear
  only when a limit or the context needs you.
- **Pace, not just percent**: it says when a limit will run out before it resets.
- **The context you really have**: measured against your auto-compact window.
- **Details one press away**: press a part to open them, and again to close.
- **Nothing lost in a narrow panel**: the line wraps instead of dropping parts.

## 🚀 Quick Start

In a terminal session of Claude Code:

```text
/plugin install cc-glance --marketplace luhanghong/cc-glance
```

Or from a shell:

```sh
claude plugin install cc-glance --marketplace luhanghong/cc-glance
```

At user scope, the plugin also works in the VS Code extension (2.1.299 or
later) and in local sessions of the desktop app's Code tab. It is tested with
Claude Code 2.1.358.

## 📖 How to Read It

Usage is drawn as rings that show the exact share, or as bars if you prefer. The
terminal has only characters for a ring, so there it fills a quarter at a time.
This is the terminal with bars:

```text
my-app (main* ↑2) | ctx ===------- 34% | 5h ==-------- 23% 2h30m | 7d ====------ 41% 3d
```

- `(main* ↑2)`: the branch, with `*` when there are uncommitted changes and
  the number of commits not pushed yet.
- `my-app › lib (main)`: Claude is working in another repository, such as a
  submodule, so the branch is of that one. Its uncommitted changes are not
  shown: Claude Code reports them for the session's own repository only.
- `ctx`: how full the context is, measured against the auto-compact window
  where you or the model set one, not the model's full window. The details show
  the tokens used, the total, and where auto-compact runs.
- `5h`, `7d`: how much of the 5-hour and weekly limits is used, and the time
  until each resets.
- `--`: no current figure. Limits are reported with Claude's responses, so a
  new session has none before its first answer.

Usage is drawn in Claude's orange and the text stays gray while all is well. A
figure turns yellow or red, with a few words, only when it needs you:

| You see | Meaning |
| --- | --- |
| `out in 1h20m` | At this pace the limit runs out before it resets |
| `high` | 80% or more is used |
| `near limit`, `nearly full` | 95% or more is used |
| `at limit` | The limit is used up |

Pace is judged only after 10% of a window has passed and 20% of the limit is
used, so a burst at the start raises no alarm.

Nothing is left out when the panel narrows. The figures move to a row below the
project, and then wrap onto as many rows as they need.

Each part opens its own details, and closes them when pressed again:

- `ctx`: what fills the context, in the same groups as `/context`, the memory
  files, when auto-compact runs, and the prompt cache.
- `5h`, `7d`: the exact reset times and the pace of each limit.
- `⚙`, or `/cc-glance`: the settings.

Outside the terminal, the branch opens its page on GitHub when the repository is
there. A branch you have not pushed yet has no page, so GitHub shows a 404.

## ⚙️ Settings

The settings pane, `/config`, and the screen shown at install change the same
settings:

| Setting | Values |
| --- | --- |
| Style | `rings` (default), `segments`, or `dots` for finer steps at the same length as segments |
| Project, branch, unpushed commits, context, 5-hour limit, weekly limit, reset times | On (default) or off |

What you turn off leaves the line, warnings included.

### Hide the plugin label in VS Code

VS Code writes "From the cc-glance plugin" above the line, so that you can tell
what a plugin draws, and has
[no setting to hide it](https://github.com/anthropics/claude-code/issues/102999).
Hide plugin label, off by default, hides it for this plugin alone:

- It adds a marked rule to `index.css` and `newLook.css` of the installed Claude
  Code extension, on this computer. This is not a supported way to change the
  extension.
- Reload the VS Code window after a change. After an update of the extension the
  label is back until cc-glance has run once and you reload again.
- Turning the setting off, or cc-glance itself, takes the rule out again.

## 🔍 Limits and Privacy

- Limits appear only on plans that report them. With an API key, the line shows
  the project, branch, and context.
- Claude Code gives plugins the 5-hour and weekly limits only, so limits for
  single models are not shown. `/usage` has them.
- VS Code names the plugin above the line, unless you
  [hide the label](#hide-the-plugin-label-in-vs-code), as in the picture above.
  The rings keep their own colors in every theme.
- On other systems and fonts, segments and dots can differ slightly in length.
- In the terminal, a status line that already shows usage will repeat some of
  these figures.

cc-glance makes no network requests. It keeps its settings in your Claude Code
`settings.json`. If you hide the plugin label, it also keeps the list of the
files it edited, so that it can undo the change.

## 🤝 Contributing

Issues and pull requests are welcome. Read the
[Contributing guide](CONTRIBUTING.md) for the setup, the workflow, and the
change rules.

## ⚖️ Legal

- **License**: [MIT](LICENSE)
- **Code of Conduct**: [Contributor Covenant 3.0](CODE_OF_CONDUCT.md)
- **Security**: report vulnerabilities privately per [SECURITY.md](SECURITY.md)

## ⭐ Star History

<a href="https://www.star-history.com/#luhanghong/cc-glance&Date">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://api.star-history.com/svg?repos=luhanghong/cc-glance&type=Date&theme=dark">
    <source media="(prefers-color-scheme: light)" srcset="https://api.star-history.com/svg?repos=luhanghong/cc-glance&type=Date">
    <img alt="Star History Chart" src="https://api.star-history.com/svg?repos=luhanghong/cc-glance&type=Date" width="600">
  </picture>
</a>
