# CXO Agent Skills

Nine practical skills for understanding how an organization works with AI, where software delivery slows down, and what to improve next.

These skills inspect real evidence: repository configuration, pull-request history, scoped local agent sessions, and explicitly supplied workflow or assessment data. They do not manufacture maturity scores, silently upload transcripts, or mistake activity for impact.

## Engineering effectiveness

| Skill | Question it answers | Executable helper |
| --- | --- | --- |
| `repo-readiness` | Can an agent understand, set up, change, and verify this repository? | `audit-repo.mjs` |
| `verification-loop` | What command or observed behavior would actually prove this change works? | `find-checks.mjs` |
| `pr-risk-review` | Which changed paths require stronger verification or human judgment? | `classify-change.mjs` |
| `review-bottleneck` | Where are pull requests waiting, and which checks repeatedly fail? | `analyze-pull-requests.mjs` |

## Agent intelligence

| Skill | Question it answers | Executable helper |
| --- | --- | --- |
| `agent-session-analysis` | What happened in the local agent sessions explicitly provided for this repository? | `summarize-sessions.mjs` |
| `agent-friction` | Which recurring, evidenced failures are preventing agents from making progress? | `find-friction.mjs` |

## AI adoption and work design

| Skill | Question it answers | Executable helper |
| --- | --- | --- |
| `anti-todo-list` | Which recurring work consumes the most time and should be eliminated or redesigned? | `rank-tasks.mjs` |
| `ai-opportunity-map` | Which actual workflows should be automated, augmented, eliminated, or kept human-led? | `map-workflows.mjs` |
| `ai-readiness` | What do observable team behaviors reveal about adoption, enablement, and blockers? | `summarize-responses.mjs` |

## Install

After this collection has been moved into its own approved repository, install the complete collection or an individual skill with the open skills CLI:

```sh
npx skills add cxo-dot-dev/cxo-skills
npx skills add cxo-dot-dev/cxo-skills --skill agent-friction
```

The commands above are the intended distribution shape; no remote repository is created or published by this local bundle.

Every skill is independently installable: its instructions, metadata, and executable helper live together in its own directory. Helpers use only built-in Node.js modules and emit machine-readable JSON.

## Privacy and permissions

- Session analysis reads only a file or directory explicitly supplied by the user.
- Repository attribution must be established before session events are counted.
- Session summaries contain aggregate categories and redacted command labels, never raw prompts, assistant responses, transcripts, credentials, or customer content.
- GitHub analysis consumes explicitly exported PR metadata; creating issues, commenting, changing labels, merging, or modifying settings requires separate authorization.
- Repository analysis is read-only unless the user explicitly asks for a fix.
- Assessment outputs report counts and denominators, not individual maturity scores.
- Any identifiers in the included fixtures are fictional.

## Validate

```sh
node --test tests/*.test.mjs
```

The test suite uses synthetic fixtures and makes no network requests.
