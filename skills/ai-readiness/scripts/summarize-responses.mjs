#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const index = args.indexOf("--input");
if (index < 0 || !args[index + 1]) {
  console.error("Usage: summarize-responses.mjs --input /path/to/responses.json");
  process.exit(2);
}

let responses;
try {
  const parsed = JSON.parse(readFileSync(resolve(args[index + 1]), "utf8"));
  responses = Array.isArray(parsed) ? parsed : parsed.responses;
} catch (error) {
  console.error(`Could not parse assessment responses: ${error.message}`);
  process.exit(2);
}
if (!Array.isArray(responses)) {
  console.error("Assessment data must be an array or contain responses.");
  process.exit(2);
}

const roles = new Map();
const frequencies = new Map();
const blockers = new Map();
const workflows = new Map();
const increment = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
let missingFrequency = 0;
for (const response of responses) {
  increment(roles, response.role ?? "unknown");
  if (typeof response.frequency === "string" && response.frequency.trim()) increment(frequencies, response.frequency);
  else missingFrequency++;
  for (const blocker of new Set(Array.isArray(response.blockers) ? response.blockers.filter((value) => typeof value === "string") : [])) increment(blockers, blocker);
  for (const workflow of new Set(Array.isArray(response.workflows) ? response.workflows.filter((value) => typeof value === "string") : [])) increment(workflows, workflow);
}

function entries(map) { return [...map].map(([label, count]) => ({ label, count, denominator: responses.length })).sort((a, b) => b.count - a.count); }
console.log(JSON.stringify({ response_count: responses.length, roles: entries(roles), reported_use_frequency: entries(frequencies), missing_frequency_responses: missingFrequency, reported_blockers: entries(blockers), reported_workflows: entries(workflows), limitations: ["Results describe submitted responses, not the entire organization unless sampling is established.", "No individual maturity scores, performance rankings, or causal impact claims are calculated."] }, null, 2));
