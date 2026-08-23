#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const index = args.indexOf("--input");
if (index < 0 || !args[index + 1]) {
  console.error("Usage: map-workflows.mjs --input /path/to/workflows.json");
  process.exit(2);
}

let workflows;
try {
  const parsed = JSON.parse(readFileSync(resolve(args[index + 1]), "utf8"));
  workflows = Array.isArray(parsed) ? parsed : parsed.workflows;
} catch (error) {
  console.error(`Could not parse workflow inventory: ${error.message}`);
  process.exit(2);
}
if (!Array.isArray(workflows)) {
  console.error("Workflow inventory must be an array or contain workflows.");
  process.exit(2);
}

const counts = { automate: 0, augment: 0, eliminate: 0, not_ready: 0 };
const mapped = workflows.map((workflow) => {
  let category;
  const reasons = [];
  if (workflow.necessary === false) {
    category = "eliminate";
    reasons.push("The workflow outcome is explicitly no longer necessary.");
  } else {
    const missing = [];
    if (workflow.context_available !== true) missing.push("verified context");
    if (workflow.access_available !== true) missing.push("authorized access");
    if (workflow.verifiable !== true) missing.push("a verification path");
    if (missing.length) {
      category = "not_ready";
      reasons.push(`Missing ${missing.join(", ")}.`);
    } else if (workflow.human_judgment === "high" || workflow.human_approval_required === true || workflow.sensitive === true) {
      category = "augment";
      reasons.push("Human judgment, approval, or sensitive data remains in the loop.");
    } else if (workflow.repeatable === true) {
      category = "automate";
      reasons.push("Repeatable workflow with available context, authorized access, and verifiable output.");
    } else {
      category = "augment";
      reasons.push("The work is not explicitly repeatable enough for autonomous execution.");
    }
  }
  counts[category]++;
  return { name: String(workflow.name ?? "Unnamed workflow"), owner: workflow.owner ?? null, category, reasons, source: workflow.source ?? null };
});

console.log(JSON.stringify({ workflows_considered: mapped.length, categories: counts, workflows: mapped, note: "Classification uses explicitly supplied conditions; no confidence score or ROI is inferred." }, null, 2));
