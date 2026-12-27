<img src="assets/logo.svg" alt="" width="96">

# before-push

**[Website](https://senderidentifier.github.io/before-push/)**

A Claude Code skill that checks what is about to leave your machine. Ask "can I push?" and it looks for secrets (including in older unpushed commits), failing tests, merge markers, debug logs and skipped tests, then answers **ready** or **not ready**. It changes and pushes nothing unless you ask.

## Install

Copy `skills/before-push` into `~/.claude/skills/`, then open a new session.

## Status

In one test on a trapped project (one run each), Claude found the same problems with and without the skill. Its use is a consistent check and report.

## License

[MIT](LICENSE)
