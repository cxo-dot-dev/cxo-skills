#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const index = args.indexOf("--input");
if (index < 0 || !args[index + 1]) {
  console.error("Usage: rank-tasks.mjs --input /path/to/tasks.json");
  process.exit(2);
}

let records;
try {
  const parsed = JSON.parse(readFileSync(resolve(args[index + 1]), "utf8"));
  records = Array.isArray(parsed) ? parsed : parsed.tasks;
} catch (error) {
  console.error(`Could not parse task inventory: ${error.message}`);
  process.exit(2);
}
if (!Array.isArray(records)) {
  console.error("Task inventory must be an array or contain tasks.");
  process.exit(2);
}

const tasks = records.map((task) => {
  const frequency = typeof task.times_per_week === "number" && task.times_per_week >= 0 ? task.times_per_week : null;
  const minutes = typeof task.minutes_each === "number" && task.minutes_each >= 0 ? task.minutes_each : null;
  let intervention = "unknown";
  let reason = "Not enough information to recommend an intervention.";
  if (task.necessary === false) { intervention = "eliminate"; reason = "The stated outcome is no longer necessary."; }
  else if (task.sensitive === true || task.human_judgment === "high") { intervention = "augment"; reason = "Human judgment or sensitivity requires an accountable person."; }
  else if (task.repeatable === true && task.verifiable === true) { intervention = "automate"; reason = "The work is explicitly repeatable and its result can be verified."; }
  else if (task.repeatable === false) { intervention = "keep_human_led"; reason = "The work is not reliably repeatable."; }
  return { name: String(task.name ?? "Unnamed task"), weekly_minutes: frequency !== null && minutes !== null ? frequency * minutes : null, times_per_week: frequency, minutes_each: minutes, intervention, reason, source: task.source ?? null };
}).sort((a, b) => (b.weekly_minutes ?? -1) - (a.weekly_minutes ?? -1));

console.log(JSON.stringify({ tasks_considered: tasks.length, tasks_with_observed_burden: tasks.filter((task) => task.weekly_minutes !== null).length, total_observed_weekly_minutes: tasks.reduce((total, task) => total + (task.weekly_minutes ?? 0), 0), note: "Observed burden is not promised time savings or ROI.", tasks }, null, 2));
