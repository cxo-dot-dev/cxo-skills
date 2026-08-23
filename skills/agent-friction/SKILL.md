---
name: agent-friction
description: Detect recurring, evidence-backed failures in explicitly scoped local Claude Code or Codex session logs and connect them to actionable repository fixes. Use when asked why coding agents get stuck, which commands repeatedly fail, where agent sessions waste time, or what repository instructions and developer tooling should be improved.
---

# Agent friction

Turn local agent-session failures into a small, evidence-backed developer-experience backlog. Analyze only session files explicitly in scope; never trawl every session on a machine or copy raw transcripts into an output.

## Establish scope

1. Identify the target repository, time window if provided, and user-approved session file or directory.
2. Run the bundled local-only classifier:

   ```sh
   node scripts/find-friction.mjs \
     --sessions /explicit/path/to/session-files \
     --repo /absolute/path/to/repository
   ```

3. Include only session files whose events contain an explicit repository path or repository-root match. Report excluded and malformed files. Do not infer repo membership from a coincidental filename or project name.

## Find recurring causes

Group observed failures into concrete categories: missing executable, dependency or module resolution, permission or sandbox denial, timeout, test failure, typecheck or build failure, network failure, missing file, and authentication failure.

For every proposed fix:

- Report affected sessions and occurrences separately.
- Identify the concrete command family or error category without revealing private prompts, customer content, secret values, or raw transcript excerpts.
- Confirm the likely remedy against the actual repository: instructions, package manifests, lockfiles, project-local scripts, tests, or CI.
- Distinguish observed failure from an inferred root cause.

## Finish

Return the most frequent actionable failures with their denominators, proposed local fixes, and evidence gaps. Apply changes only on explicit request, then reproduce the original failing workflow and verify that it now succeeds. Never modify GitHub, install dependencies, or upload session content as a side effect.
