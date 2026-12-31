# Changelog

Notable changes to this project. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.3] - 2026-12-31

### Changed

- The repository's `CLAUDE.md` is a regular file that imports `AGENTS.md`, as in
  0.1.2; between the two releases it was a symbolic link. The plugin itself does
  not change.

## [0.1.2] - 2026-12-30

### Fixed

- The frame around the line keeps its top corners in VS Code when the plugin's
  label is hidden.

## [0.1.1] - 2026-12-30

### Fixed

- The settings pane saves its changes in VS Code from the start. They were
  refused until the plugins had been reloaded once.
- The 5-hour and weekly limits stay in the line when a session is resumed, and
  show as unknown until the first answer.

## [0.1.0] - 2026-12-30

### Added

- A line above the prompt with the project, branch, context, and the 5-hour and
  weekly limits, each limit with its pace and the time until it resets.
- Details behind each part: what fills the context, and the reset times and pace
  of the limits.
- A settings pane, opened with `/cc-glance` or from the end of the line.
- A link from the branch to its page on GitHub, outside the terminal.
- A setting, off by default, that hides the plugin's label in VS Code.
- Rings or two bar styles, and a switch for each part of the line.

[Unreleased]: https://github.com/luhanghong/cc-glance/compare/v0.1.3...HEAD
[0.1.3]: https://github.com/luhanghong/cc-glance/compare/v0.1.2...v0.1.3
[0.1.2]: https://github.com/luhanghong/cc-glance/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/luhanghong/cc-glance/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/luhanghong/cc-glance/releases/tag/v0.1.0
