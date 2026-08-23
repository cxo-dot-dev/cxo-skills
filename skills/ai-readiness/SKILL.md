---
name: ai-readiness
description: Assess organizational AI adoption using observable behaviors, role-specific workflows, technical readiness, operating-model constraints, and reported blockers. Use when reviewing AI adoption surveys, comparing leadership and practitioner perspectives, identifying enablement gaps across engineering, product, or design, or preparing an evidence-backed transformation baseline.
---

# AI readiness

Assess observable ways of working across **culture**, **technical readiness**, and **operating model**. Never calculate an individual maturity score or treat higher usage as automatically better.

## Collect a defensible baseline

1. Confirm the cohort, survey period, attribution and privacy expectations, and authorized data sources.
2. Prefer behavioral questions: what someone used, how frequently, where quality improved or degraded, what blocked progress, and which workflows changed.
3. Keep tools inventory separate from ways-of-working evidence: access to a tool does not demonstrate adoption or impact.
4. Summarize explicitly supplied responses locally:

   ```sh
   node scripts/summarize-responses.mjs --input /path/to/responses.json
   ```

5. Report response counts, missing answers, role breakdowns, observed frequencies, named blockers, and existing workflow changes. Preserve never-used, not-sure, and negative responses.

## Examine the three dimensions

- **Culture:** Leadership demonstration, psychological safety, sharing behavior, useful first experiences, and whether skepticism reflects a real product or quality problem.
- **Technical readiness:** Working access, repository context, reliable feedback loops, verifiable outputs, safe permissions, and ownership of enabling infrastructure.
- **Operating model:** Changed workflows, decision rights, review capacity, cross-functional contribution, and whether time saved translates into better outcomes.

Contrast leader and practitioner perspectives only when role data exists and group sizes are sufficient. Avoid ranking individuals or exposing identifiable responses in shared outputs.

## Finish

State what is observed, what is missing, and the three most actionable constraints. Provide counts and denominators rather than a made-up score, readiness grade, or causal claim.
