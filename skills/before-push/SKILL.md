---
name: before-push
description: Pre-push safety check that finds what should not leave the developer's machine. Use whenever a developer is about to share code - "can I push?", "check before I commit", "is this ready for a PR?", "commit and push this", "je peux push ?" - even if they don't ask for a check. Looks for leaked secrets, debug leftovers, unwanted files, merge markers, disabled tests and broken builds in the exact changes about to be sent. Not a design or code quality review.
---

# Before push

Once something is pushed, taking it back is costly: a leaked key has to be revoked, and others may already have pulled. This check looks at exactly what is about to leave the machine and gives a clear verdict.

Reply in the user's language.

## 1. Find what will be sent

Look at all of it, not only the last change:

- commits not yet on the remote: `git log @{upstream}..HEAD` (with no upstream, compare with the default branch);
- staged, unstaged and untracked files: `git status --porcelain`, `git diff HEAD`. Say which of these will not be part of the push unless committed.

Read the patches of each outgoing commit (`git log -p`), not just the final diff. A secret added in one commit and removed in the next is still in the history and still gets pushed.

## 2. Check it

**Blockers** - do not push:
- secrets: API keys, tokens, passwords, private keys, connection strings, `.env` files;
- merge conflict markers;
- tests, build or type check failing;
- personal or customer data in fixtures, logs or database dumps.

**Warnings** - the developer decides:
- debug leftovers: `console.log`, `print`, `debugger`, breakpoints, commented-out code;
- tests skipped or narrowed (`.only`, `.skip`, `@Ignore`);
- files that don't belong: build output, dependency folders, editor settings, large binaries;
- absolute local paths, `localhost` URLs in production code;
- commit messages that don't say what changed ("wip", "fix").

Judge in context. A `print` in a command-line tool is its output, and a fake key in a test fixture is not a leak. Report what you would actually want a teammate to tell you.

## 3. Run the project's own checks

Use the commands the project already declares (package scripts, Makefile, CI workflow). If there are none, or one can't run here, say so: "not run" is different from "passed".

## 4. Report

Start with the verdict.

**Ready to push** or **Not ready**

- **Blockers:** `file:line`, what it is, how to fix it.
- **Warnings:** same, one line each.
- **Checked:** which commits and files, which commands ran and their result.

Never print a secret's value: show the file, line and type. If a secret is already in a commit, say that deleting the line is not enough: the commit must be rewritten, and the key revoked if it was ever shared.

Report only. Fix, commit or push when the user asks for it.
