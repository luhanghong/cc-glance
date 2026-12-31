# Agent Instructions

Instructions for every AI agent tool working in this repository. This file is
the single source of instructions; `CLAUDE.md` is a symbolic link to it.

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

- GitHub flow: every change reaches `main` through a pull request, which lands
  as a merge commit titled like the pull request. All its commits stay in the
  history of `main`, so tidy the branch before review. The maintainer merges
  their own pull requests once CI passes; nobody else could approve them.
- Commit messages and pull request titles follow
  [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), and
  branch names follow [Conventional Branch](https://conventionalbranch.org/):
  `feature/`, `bugfix/`, `hotfix/`, `release/`, or `chore/`.
- Repository files are English and ASCII only, except `README.md`,
  `CONTRIBUTING.md`, and their translations in `docs/i18n/<NAME>.<locale>.md`.
  Each translation changes in the same change set as its English file.
- When a change makes a doc inaccurate, fix the doc in the same change set. That
  includes the images in `.github/assets/` when the line looks different.
- A change users notice gets a line under Unreleased in `CHANGELOG.md`.

## Releases

Versions follow Semantic Versioning. Renaming or removing a setting is a
breaking change; before 1.0.0 it raises the minor version.

1. In a pull request, set the version in `.claude-plugin/plugin.json`, rename
   the Unreleased section of `CHANGELOG.md` to the version and date, and add a new
   empty one. When a single pull request is released right after it lands, this
   goes into that pull request.
2. After it lands, tag its merge commit on `main` with an annotated tag `vX.Y.Z`
   and push the tag.
3. Publish a GitHub release from the tag with the section as its notes.

A release tag never moves and is never deleted: fix a bad release with a new
version.
