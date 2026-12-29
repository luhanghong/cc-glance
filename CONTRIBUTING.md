# Contributing

<p><b>English</b> | <a href="docs/i18n/CONTRIBUTING.zh-CN.md">简体中文</a></p>

Thanks for helping improve cc-glance. This guide covers how to propose a change
and what it must satisfy before it is merged.

By taking part you agree to follow the [Code of Conduct](CODE_OF_CONDUCT.md).
Report security problems privately as described in [SECURITY.md](SECURITY.md),
never in a public issue.

## Ways to Contribute

- **Report a bug**: open an issue with the bug form. A screenshot and the width
  of the panel help with anything about the layout.
- **Suggest a change**: open an issue first for anything new in the line or a
  new setting, so the approach is agreed before you write it.
- **Ask a question**: open an issue with the question form.
- **Send a pull request**: fixes to code, docs, and translations are welcome
  directly.

## Development Setup

> [!NOTE]
> Requires git and a current [Claude Code](https://code.claude.com/docs). There
> is nothing else to install and nothing to build.

```sh
git clone https://github.com/<you>/cc-glance.git   # your fork
cd cc-glance
claude plugin validate .
claude plugin test .
claude --plugin-dir .       # try it in a session
```

## Workflow

1. Fork the repository and create a short-lived branch off `main`, named per
   [Conventional Branch](https://conventionalbranch.org/), for example
   `bugfix/narrow-panel`.
2. Commit one logical change at a time, with a
   [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/)
   message.
3. Open a pull request against `main`. Give it a title in the same format: it
   becomes the title of the merge commit. Your commits stay in the history as
   they are, so fold fixups into the commits they fix before review.
4. CI must pass and the maintainer must approve before it is merged. Split
   unrelated changes into separate pull requests.

## Change Rules

- **Design**: follow the design rules in [`AGENTS.md`](AGENTS.md). The line
  stays quiet, loses nothing in a narrow panel, and gains a part or a setting
  only for a strong reason.
- **Surfaces**: VS Code, the desktop app, and the terminal draw differently. Say
  in the pull request where you tried the change, with a screenshot when it can
  be seen.
- **Tests**: add one when it would catch a regression that nothing else covers.
- **Docs move with the change**: update the README, `CHANGELOG.md` (Unreleased),
  and the translations in `docs/i18n/` in the same pull request. If you do not
  write Chinese, say so and the maintainer will update those files.
- **AI-assisted work** is welcome; you are responsible for what you submit, so
  read and test it first.

## Before You Open a Pull Request

- [ ] `claude plugin validate .` passes.
- [ ] `claude plugin test .` passes.
- [ ] Docs and translations match the change.

## License

Contributions are accepted under the repository's [MIT license](LICENSE).
