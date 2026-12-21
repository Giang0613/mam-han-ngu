<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Maintenance

After each fix or feature, inspect affected imports and callers, remove code,
files and dependencies made unused by that change, and run the relevant checks.
Keep required compatibility migrations, learning resources and license notices.
Exclude temporary diagnostics, generated builds, caches and personal data from commits.

## Coding workflow

Apply the installed `karpathy-guidelines` skill when writing, reviewing or
refactoring code: `C:/Users/DHD/.codex/skills/karpathy-guidelines/SKILL.md`.
Source: [multica-ai/andrej-karpathy-skills](https://github.com/multica-ai/andrej-karpathy-skills/blob/2c606141936f1eeef17fa3043a72095b4765b9c2/skills/karpathy-guidelines/SKILL.md), MIT.

- Inspect the affected implementation and callers first. State material assumptions
  and define an observable outcome before changing nontrivial behavior.
- Prefer the smallest solution that fits the existing code. Avoid speculative
  features, abstractions and dependencies; match the surrounding style.
- Keep changes focused on the requested work. The user's standing cleanup request
  permits removing verified unused code in the affected area; inspect callers and
  compatibility requirements before deletion. Preserve learning data and licenses.
- Reproduce meaningful bugs and add regression coverage where useful. Run checks
  appropriate to the change, review the final diff and report actual results and
  remaining limitations. Documentation-only edits do not require an app rebuild.
- Resolve routine choices autonomously using existing context. Ask only when
  missing information materially affects behavior, scope or an irreversible action.

## Local development and publishing

The user has paused GitHub publishing. Continue local coding, cleanup and testing.
Do not push to remotes, open/update pull requests or publish GitHub releases until
the user explicitly resumes publishing. Keep learner storage and credentials local.

## Security review

Use `C:/Users/DHD/.codex/skills/vibe-check/SKILL.md` for security audits and its
scanner/checklist for relevant auth, API, storage, dependency and header changes.
Source: https://github.com/benavlabs/vibe-check/tree/3afad9906096a4b236b0427ce407f599d93f690d (MIT).
Treat scanner results as evidence to verify against code. Keep reports redacted,
test mutations only against an explicitly isolated database, and distinguish local
dev checks, production-build checks and actual deployment verification.
