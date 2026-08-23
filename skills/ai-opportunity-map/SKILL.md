---
name: ai-opportunity-map
description: Map real engineering, product, design, or business workflows into automate, augment, eliminate, and not-ready categories using observed repetition, judgment, verification, access, and risk. Use when choosing practical AI use cases, prioritizing workflow experiments, assessing an AI use-case inventory, or deciding which work should stay human-led.
---

# AI opportunity map

Classify actual work, not tools or hypothetical agents. The four outcomes are **automate**, **augment**, **eliminate**, and **not ready**.

## Gather workflow evidence

1. Identify the authorized workflow inventory: interviews, meeting notes, an issue export, recurring tasks, or a user-supplied JSON file.
2. For each workflow record observed frequency, whether the outcome is still necessary, judgment required, available context, system access, verification path, sensitivity, and accountable owner.
3. Run the transparent local classifier:

   ```sh
   node scripts/map-workflows.mjs --input /path/to/workflows.json
   ```

4. Review the generated reasons. The helper makes deterministic recommendations from supplied booleans; missing fields remain unknown rather than silently becoming safe.

## Apply decision rules

- **Eliminate** if the outcome is no longer needed, regardless of whether it could be automated.
- **Not ready** if required context, access, safe approval, or a verification path is missing.
- **Augment** if consequential human judgment or approval remains essential.
- **Automate** only when the work is repeatable, access is available, the outcome can be verified, and the relevant approvals are established.

Do not rank opportunities by invented confidence or unverified financial savings. If frequency and minutes are observed, show the arithmetic and denominator separately.

## Finish

Return a compact map grouped by category. For the top candidates specify the smallest experiment, owner, required access, verification method, and reason it is not already solved. Preserve contradictory or incomplete evidence.
