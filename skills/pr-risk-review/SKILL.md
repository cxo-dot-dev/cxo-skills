---
name: pr-risk-review
description: Inspect a real pull-request diff for sensitive code paths, permission changes, migrations, infrastructure, dependency changes, and blast radius, then determine the verification and human review warranted by the actual change. Use when assessing whether an AI-generated or human-authored PR is safe to merge, assigning review depth, or investigating risky changes hidden inside a routine diff.
---

# Pull request risk review

Assess changed code and its downstream effects, not the author's identity, PR title, or number of lines alone. Default to read-only review.

## Establish the actual change

1. Confirm the PR, commit range, or local diff and the repository's current state.
2. Obtain changed paths and inspect the actual diff, surrounding implementations, call sites, tests, and relevant architecture decisions.
3. Use the bundled path classifier as a starting point:

   ```sh
   node scripts/classify-change.mjs --input /path/to/changed-files.json
   ```

4. Treat path matches as leads, not proof. A file named `auth.ts` deserves inspection; its name alone cannot prove a vulnerability.

## Inspect risk surfaces

- Authentication, authorization, tenant boundaries, and access tokens.
- Billing, payments, subscriptions, credits, and financial state.
- Database schema, migrations, deletes, backfills, and irreversible operations.
- Infrastructure, deployment configuration, CI credentials, and external side effects.
- Dependency, lockfile, generated-code, and public API changes.
- Sensitive data, logging, exports, webhooks, email, and notification behavior.

For each real finding explain the changed behavior, plausible failure, who is affected, existing safeguards, and the specific evidence that would reduce uncertainty.

## Finish

Recommend review depth based on the demonstrated risk: routine targeted checks, additional focused tests, specialist review, or explicit human approval. Never merge, approve, dismiss reviews, change branch protections, or publish comments without authorization.
