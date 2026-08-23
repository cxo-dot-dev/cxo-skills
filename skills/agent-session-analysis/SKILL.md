---
name: agent-session-analysis
description: Summarize explicitly scoped local Claude Code or Codex JSONL sessions using repository attribution, event counts, redacted command families, failure categories, and available usage metadata without exposing raw transcripts. Use when investigating how coding agents work in a repository, comparing session outcomes, understanding agent tool usage, or creating a privacy-preserving baseline for agent observability.
---

# Agent session analysis

Analyze local agent exhaust without exporting or reproducing private conversation content. This skill summarizes events; use `agent-friction` when the primary goal is to prioritize recurring failures and repository fixes.

## Require explicit scope

1. Confirm the specific session file or directory, repository path, requested time window, and maximum number of files.
2. Never search every Claude Code or Codex session on the machine by default. Session files may contain credentials, personal messages, customer information, and proprietary code.
3. Run the bundled local-only summarizer:

   ```sh
   node scripts/summarize-sessions.mjs \
     --sessions /explicit/path/to/session-files \
     --repo /absolute/path/to/repository \
     --max-files 100
   ```

4. Include a session only when its JSON events explicitly identify the requested repository through `cwd`, `workdir`, or an exact normalized repository path. Report unattributed and malformed files separately.

## Summarize safe signals

- Provider when identifiable from the event schema.
- Session counts, timestamp range, event counts, and available token totals.
- Sanitized command families rather than raw command lines.
- Tool invocation counts and observed failure categories.
- Explicitly linked branch, commit, or PR identifiers only when present and authorized.

Never output raw prompts, assistant replies, transcript excerpts, environment values, full command arguments, API keys, customer names, or email addresses. Do not infer which sessions produced merged work unless a verifiable branch, commit, or PR link exists.

## Finish

Report analyzed, excluded, and malformed file counts; the precise repository and time window; observed aggregates; and evidence limitations. Save or transmit session-derived data only when explicitly requested and approved.
