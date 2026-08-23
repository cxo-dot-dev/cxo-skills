#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const args = process.argv.slice(2);
const inputIndex = args.indexOf("--input");
if (inputIndex < 0 || !args[inputIndex + 1]) {
  console.error("Usage: analyze-pull-requests.mjs --input /path/to/prs.json");
  process.exit(2);
}

let pulls;
try {
  const parsed = JSON.parse(readFileSync(resolve(args[inputIndex + 1]), "utf8"));
  pulls = Array.isArray(parsed) ? parsed : parsed.pull_requests ?? parsed.data?.repository?.pullRequests?.nodes;
} catch (error) {
  console.error(`Could not parse PR export: ${error.message}`);
  process.exit(2);
}
if (!Array.isArray(pulls)) {
  console.error("PR export must be an array or contain pull_requests.");
  process.exit(2);
}

const reviewHours = [];
const mergeHours = [];
const failures = new Map();
const reviewers = new Map();
let reviewedPulls = 0;
for (const pr of pulls) {
  const created = Date.parse(pr.createdAt ?? pr.created_at);
  const reviews = (Array.isArray(pr.reviews) ? pr.reviews : pr.reviews?.nodes ?? []).filter((review) => review.submittedAt || review.submitted_at);
  if (reviews.length && Number.isFinite(created)) {
    reviewedPulls++;
    const first = Math.min(...reviews.map((review) => Date.parse(review.submittedAt ?? review.submitted_at)).filter(Number.isFinite));
    if (Number.isFinite(first)) reviewHours.push((first - created) / 3_600_000);
  }
  const authors = new Set(reviews.map((review) => review.author?.login ?? review.user?.login).filter(Boolean));
  for (const author of authors) reviewers.set(author, (reviewers.get(author) ?? 0) + 1);
  const merged = Date.parse(pr.mergedAt ?? pr.merged_at);
  if (Number.isFinite(created) && Number.isFinite(merged)) mergeHours.push((merged - created) / 3_600_000);
  const checks = Array.isArray(pr.statusCheckRollup) ? pr.statusCheckRollup : pr.statusCheckRollup?.nodes ?? [];
  for (const check of checks) {
    const conclusion = String(check.conclusion ?? check.state ?? "").toUpperCase();
    if (["FAILURE", "ERROR", "TIMED_OUT", "ACTION_REQUIRED", "CANCELLED"].includes(conclusion)) {
      const name = check.name ?? check.context ?? check.workflowName ?? "unnamed_check";
      failures.set(name, (failures.get(name) ?? 0) + 1);
    }
  }
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const midpoint = Math.floor(sorted.length / 2);
  return Math.round((sorted.length % 2 ? sorted[midpoint] : (sorted[midpoint - 1] + sorted[midpoint]) / 2) * 100) / 100;
}

console.log(JSON.stringify({ sampled_pull_requests: pulls.length, reviewed_pull_requests: reviewedPulls, merged_pull_requests: mergeHours.length, median_hours_to_first_review: median(reviewHours), first_review_sample_size: reviewHours.length, median_hours_to_merge: median(mergeHours), merge_sample_size: mergeHours.length, failed_checks: [...failures].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count), reviewer_load: [...reviewers].map(([reviewer, pull_requests_reviewed]) => ({ reviewer, pull_requests_reviewed, denominator: reviewedPulls })).sort((a, b) => b.pull_requests_reviewed - a.pull_requests_reviewed), limitations: ["Missing review events do not establish why a PR waited.", "No AI authorship or causal productivity claim is inferred."] }, null, 2));
