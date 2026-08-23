---
name: repo-readiness
description: Inspect a real repository for the context, setup commands, fast feedback loops, and guardrails an AI coding agent needs to work safely. Use when asked whether a repo is agent-ready, why agents struggle in a codebase, what AGENTS.md should contain, or which developer-experience investments would unblock agent work.
---

# Repository readiness

Evaluate an actual repository through three lenses: **context**, **feedback loops**, and **guardrails**. Identify missing or inconsistent capabilities; never assign a made-up readiness percentage.

## Collect evidence

1. Confirm the requested repository and the smallest relevant project directory. Read its local `AGENTS.md`, `CLAUDE.md`, or equivalent before suggesting changes.
2. Run the bundled read-only helper against the target directory:

   ```sh
   node scripts/audit-repo.mjs --repo /absolute/path/to/project
   ```

3. Inspect the returned instruction files, package manifests, declared scripts, lockfiles, CI definitions, and test-file counts. Missing evidence means **unknown**, not absent.
4. When allowed and inexpensive, run the existing targeted setup, test, lint, typecheck, or development commands. Record the actual command, exit status, and observed duration. Do not install packages, fetch secrets, change remote state, or run migrations without authorization.

## Diagnose by operating capability

- **Context:** Can an agent identify ownership, package boundaries, setup, domain vocabulary, architecture decisions, and unsafe paths?
- **Feedback loops:** Can it run a focused test, typecheck, lint, and user-visible verification without waiting for full CI?
- **Guardrails:** Are review boundaries, sensitive surfaces, test expectations, and destructive-operation restrictions explicit?

For each finding report the observed evidence, affected workflow, and smallest useful fix. Separate a missing command from a command that exists but fails.

## Finish

Present the three most important fixes in order. Include the evidence boundary: inspected files, executed commands, and anything inaccessible. Only edit instructions, scripts, tests, or configuration if the user explicitly asks for implementation; rerun the affected check after any approved fix.
