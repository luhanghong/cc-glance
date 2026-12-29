# Security Policy

## Supported Versions

Fixes land on `main` and ship with the next release. Older versions are not
patched; update to the latest one.

## Reporting a Vulnerability

Please do not report security problems in public issues or pull requests.

Report them privately:
[Report a vulnerability](https://github.com/luhanghong/cc-glance/security/advisories/new)
(the **Security** tab, then **Report a vulnerability**).

Include what you can of:

- the version or commit of cc-glance, and the version of Claude Code;
- where you use it (VS Code, desktop app, or terminal) and your operating system;
- steps to reproduce, the impact, and a suggested fix if you have one.

## What to Expect

- Responses are best effort: this is a single-maintainer project.
- Updates as the report is triaged and fixed, through the private report.
- Coordinated disclosure once a fix is released, with credit to you unless you
  prefer otherwise.

## Scope

In scope: anything here that could make cc-glance write to a file it should not,
edit an extension while Hide plugin label is off, fail to undo that edit, open
an address other than the branch's page on GitHub, or run code taken from a
repository, branch, or file name.

Out of scope: vulnerabilities in Claude Code, its VS Code extension, or git;
report those upstream.
