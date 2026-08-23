---
name: review-bottleneck
description: Analyze real GitHub pull-request metadata to identify review wait time, reviewer concentration, repeatedly failing checks, and merge delays. Use when asked why pull requests sit open, whether code review or CI is the bottleneck, how AI-assisted delivery affects review capacity, or which approval and check policies deserve investigation.
---

# Review bottleneck

Diagnose where actual pull requests wait. Treat GitHub timestamps and check outcomes as observations; never infer AI authorship, productivity, or causation without explicit evidence.

## Gather the bounded sample

1. Confirm repository, PR state, requested date range, and sample size.
2. If GitHub access is already authorized, collect read-only PR metadata with the available connector or `gh` CLI. Request fields appropriate to the installed CLI, such as `number`, `title`, `createdAt`, `mergedAt`, `reviews`, `author`, and `statusCheckRollup`.
3. Prefer an explicitly supplied JSON export when GitHub access is unavailable. Do not create comments, add labels, change reviewers, merge, or modify branch protections.
4. Analyze the export locally:

   ```sh
   node scripts/analyze-pull-requests.mjs --input /path/to/prs.json
   ```

## Interpret evidence

- Report the sampled PR count and time window.
- Calculate time from creation to first submitted review only for PRs with both timestamps.
- Calculate time from creation to merge only for merged PRs.
- Count failed checks by actual check name and conclusion.
- Report reviewer concentration as distinct reviewed PRs per reviewer, with the total reviewed PR denominator.
- Preserve missingness: no review event does not establish why a PR waited; absent check data does not establish that checks passed.

Separate review delay, CI failure, and merge delay. Investigate whether particular directories or change types recur only when changed-file data is actually available.

## Finish

Recommend the smallest warranted experiment: fix a repeatedly failing check, redistribute reviewer ownership, reduce unnecessary review on explicitly low-risk changes, or improve targeted verification. State what the evidence cannot establish.
