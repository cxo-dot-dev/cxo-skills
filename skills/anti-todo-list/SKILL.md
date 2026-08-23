---
name: anti-todo-list
description: Identify recurring work that should be eliminated, automated, delegated, or redesigned using actual task frequency, time spent, and evidence of pain. Use when a leader or team wants to stop doing low-value work, find practical AI automation opportunities, review repetitive administrative or engineering tasks, or choose the first workflows to remove.
---

# Anti to-do list

Find work that should leave a person's or team's to-do list. Start with observed recurring tasks, not generic automation suggestions.

## Build the inventory

1. Use the sources the user authorizes: calendar, task list, meeting notes, issue history, local command history, or a directly supplied inventory.
2. For each task capture its name, observed repetitions per week, typical minutes per occurrence, owner if relevant, known pain, sensitivity, and source. Leave unknown values unknown.
3. Process a supplied JSON inventory with the bundled helper:

   ```sh
   node scripts/rank-tasks.mjs --input /path/to/tasks.json
   ```

4. Calculate weekly minutes only when both frequency and duration are explicitly available. This is observed burden, not promised savings or ROI.

## Choose the correct intervention

- **Eliminate:** The work exists because of an obsolete assumption or produces no needed outcome.
- **Automate:** Inputs, actions, success criteria, and approval boundaries are known and repeatable.
- **Augment:** Human judgment remains necessary, but gathering, drafting, or preparation can be assisted.
- **Keep human-led:** Sensitive judgment, external commitments, ambiguous objectives, or missing verification make automation inappropriate.

Validate whether the work can disappear before suggesting an agent. A faster unnecessary process is still unnecessary.

## Finish

Present three to five candidates with observed burden, evidence source, recommended intervention, first safe experiment, and human approval boundary. Do not send messages, create automations, change policies, or publish artifacts without authorization.
