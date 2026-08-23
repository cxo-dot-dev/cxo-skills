#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const index = args.indexOf("--input");
if (index < 0 || !args[index + 1]) {
  console.error("Usage: classify-change.mjs --input /path/to/changed-files.json");
  process.exit(2);
}

let files;
try {
  const parsed = JSON.parse(readFileSync(resolve(args[index + 1]), "utf8"));
  files = Array.isArray(parsed) ? parsed : parsed.files;
} catch (error) {
  console.error(`Could not parse changed-file list: ${error.message}`);
  process.exit(2);
}
if (!Array.isArray(files)) {
  console.error("Changed-file data must be an array or contain files.");
  process.exit(2);
}

const rules = [
  ["authentication_or_authorization", /(?:^|\/)(?:auth|authentication|authorization|permissions?|roles?|rbac|sessions?|tokens?|oauth)(?:[./_-]|$)/i, "Inspect authentication, authorization, session, and tenant-boundary behavior."],
  ["billing_or_payments", /(?:^|\/)(?:billing|payments?|stripe|subscriptions?|invoices?|credits?)(?:[./_-]|$)/i, "Inspect financial state changes, idempotency, and customer-visible billing effects."],
  ["database_or_migration", /(?:migration|schema\.prisma|schema\.sql|(?:^|\/)(?:db|database)\/)/i, "Inspect schema compatibility, backfills, rollback, and irreversible operations."],
  ["infrastructure_or_ci", /(?:^\.github\/workflows\/|vercel\.json$|terraform|dockerfile|kubernetes|(?:^|\/)(?:infra|deploy)\/)/i, "Inspect deployment behavior, credentials, automation permissions, and rollout boundaries."],
  ["dependencies", /(?:package(?:-lock)?\.json|pnpm-lock\.yaml|yarn\.lock|Cargo\.lock|go\.sum|requirements[^/]*\.txt)$/i, "Inspect added dependencies, version changes, install scripts, and supply-chain implications."],
  ["sensitive_data_or_exports", /(?:^|\/)(?:export|exports|webhooks?|email|notifications?|secrets?|credentials?|pii)(?:[./_-]|$)/i, "Inspect data exposure, external side effects, redaction, and recipient boundaries."],
];

const findings = [];
for (const entry of files) {
  const path = typeof entry === "string" ? entry : entry.path ?? entry.filename;
  if (typeof path !== "string") continue;
  for (const [category, pattern, review] of rules) {
    if (pattern.test(path)) findings.push({ path, category, review });
  }
}

const categories = [...new Set(findings.map((finding) => finding.category))];
console.log(JSON.stringify({ changed_file_count: files.length, flagged_file_count: new Set(findings.map((finding) => finding.path)).size, risk_categories: categories, findings, review_depth: categories.some((category) => ["authentication_or_authorization", "billing_or_payments", "database_or_migration", "infrastructure_or_ci"].includes(category)) ? "additional_human_review" : findings.length ? "targeted_review" : "routine_review", warning: "Path patterns are investigation leads, not proof of a defect or vulnerability." }, null, 2));
