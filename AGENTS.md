# Agent Instructions

Instructions for every AI agent tool working in this repository. This file is
the single source of instructions; `CLAUDE.md` only imports it.

## Project

cc-glance is a Claude Code plugin made of one hooks module (a mod). It draws a
line above the prompt and the panes behind it, in the terminal, the desktop
app, and the VS Code extension.

## Commands

- `claude plugin validate .` and `claude plugin test .`: run both before every
  commit; CI runs them too.
- `claude --plugin-dir .`: try it in a session.

## Layout

```
.claude-plugin/     plugin manifest, its icon, and the marketplace that lists it
hooks/model.ts      figures, warnings and what fits: pure functions
hooks/label.ts      hides the plugin's label in VS Code, only when asked
hooks/settings.ts   the settings, matching `userConfig` in the manifest
hooks/register.tsx  events, state and drawing
types/index.d.ts    the state contract; it may import nothing
tests/              model tests, and drawing tests on every surface
assets/brand/       the mark and its guide
.github/assets/     images for the README only
```

## Design rules

- Claude's orange draws usage and nothing else; text stays gray while all is
  well. Yellow and red mark what needs the user, and always come with words.
- What is clicked opens its own details and closes them again, one pane at a
  time, and settings have an entry of their own. The branch opens its page on
  GitHub instead. The rest is plain text.
- One row where it fits. A narrow panel gets more rows, never less information.
  New information goes in a pane unless the user needs it at every glance. A new
  setting needs the same case: good defaults come first.
- Touch nothing outside the plugin. `hide_label` is the one exception: off by
  default, plain about what it edits, and undone without a trace.
- Never show a figure known to be out of date; show `--`.
- No animation, and theme colors only.
- VS Code names the plugin above the line in every style and at every width. It
  would move the name beside a line that is plainly one row of text; a comment
  in `hooks/register.tsx` says what keeps it from that.
- Draw bars only with characters the chat font has; others leave gaps.
- VS Code ignores absolute positions and `mono`, wraps rows unless told not to,
  draws a Button as its label alone, and underlines a plain one.

## Conventions

- GitHub flow: every change reaches `main` through a pull request.
- Commit messages and pull request titles follow
  [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), and
  branch names follow [Conventional Branch](https://conventionalbranch.org/).
- Repository files are English and ASCII only, except `README.md`,
  `CONTRIBUTING.md`, and their translations in `docs/i18n/<NAME>.<locale>.md`.
  Each translation changes in the same change set as its English file.
- When a change makes a doc inaccurate, fix the doc in the same change set. That
  includes the images in `.github/assets/` when the line looks different.
- A change users notice gets a line under Unreleased in `CHANGELOG.md`. The
  version is in `.claude-plugin/plugin.json`; release tags are `vX.Y.Z`.
