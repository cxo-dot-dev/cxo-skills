import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const fixtures = join(root, "tests", "fixtures");

function run(skill, script, args = []) {
  const output = execFileSync(process.execPath, [join(root, "skills", skill, "scripts", script), ...args], { encoding: "utf8" });
  return { output, json: JSON.parse(output) };
}

test("all nine independently installable skills include metadata and an executable helper", () => {
  const names = readdirSync(join(root, "skills")).sort();
  assert.deepEqual(names, ["agent-friction", "agent-session-analysis", "ai-opportunity-map", "ai-readiness", "anti-todo-list", "pr-risk-review", "repo-readiness", "review-bottleneck", "verification-loop"]);
  for (const name of names) {
    const skill = readFileSync(join(root, "skills", name, "SKILL.md"), "utf8");
    assert.match(skill, new RegExp(`^---\\nname: ${name}\\n`, "m"));
    assert.ok(existsSync(join(root, "skills", name, "agents", "openai.yaml")));
    assert.equal(readdirSync(join(root, "skills", name, "scripts")).length, 1);
    assert.doesNotMatch(skill, /TODO|\[TODO\]/);
  }
});

test("repo readiness identifies existing package scripts and tests without inventing a score", () => {
  const { json, output } = run("repo-readiness", "audit-repo.mjs", ["--repo", root]);
  assert.equal(json.package.name, "cxo-agent-skills");
  assert.ok(json.package.scripts.includes("test"));
  assert.ok(json.test_file_count >= 1);
  assert.ok(json.sample_test_files.every((path) => !path.endsWith(".md")));
  assert.equal(json.verification_commands_executed, false);
  assert.doesNotMatch(output, /maturity_score|readiness_score/);
});

test("repo readiness discovers inherited monorepo instructions and CI test gaps", () => {
  const temporary = mkdtempSync(join(tmpdir(), "cxo-skill-monorepo-"));
  try {
    const site = join(temporary, "apps", "fictional-site");
    mkdirSync(join(temporary, ".github", "workflows"), { recursive: true });
    mkdirSync(site, { recursive: true });
    writeFileSync(join(temporary, ".git"), "synthetic git-root marker\n");
    writeFileSync(join(temporary, "AGENTS.md"), "Use scoped installs.\n");
    writeFileSync(join(site, "AGENTS.md"), "Read the package manifest.\n");
    writeFileSync(join(site, "README.md"), "Prerequisites: a current Node.js LTS release.\n");
    writeFileSync(join(site, "package.json"), JSON.stringify({ name: "fictional-site", engines: { node: "24.x" }, scripts: { test: "node --test" } }));
    writeFileSync(join(site, "example.test.mjs"), "export {};\n");
    writeFileSync(join(temporary, ".github", "workflows", "ci.yml"), "jobs:\n  site-check:\n    defaults:\n      run:\n        working-directory: apps/fictional-site\n    steps:\n      - run: pnpm build\n");
    const { json } = run("repo-readiness", "audit-repo.mjs", ["--repo", site]);
    assert.ok(json.inherited_instructions.includes(join(temporary, "AGENTS.md")));
    assert.ok(json.ci_workflows.includes(".github/workflows/ci.yml"));
    assert.ok(json.findings.some((finding) => /does not invoke its declared test script/.test(finding.observation)));
    assert.ok(json.findings.some((finding) => /unspecified current Node LTS/.test(finding.observation)));
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
});

test("agent friction attributes sessions to the requested repo and excludes unrelated sessions", () => {
  const { json, output } = run("agent-friction", "find-friction.mjs", ["--sessions", join(fixtures, "sessions"), "--repo", "/workspace/acme-platform"]);
  assert.equal(json.analyzed_sessions, 2);
  assert.equal(json.excluded_unattributed, 1);
  assert.ok(json.friction.some((item) => item.category === "missing_executable"));
  assert.ok(json.friction.some((item) => item.category === "dependency_resolution"));
  assert.ok(json.friction.some((item) => item.category === "permission_denied"));
  assert.doesNotMatch(output, /fictional-secret|zebra@example|Customer Zebra|unrelated-private-command/);
});

test("review bottleneck calculates real review timing, failed checks, and reviewer denominators", () => {
  const { json } = run("review-bottleneck", "analyze-pull-requests.mjs", ["--input", join(fixtures, "pull-requests.json")]);
  assert.equal(json.sampled_pull_requests, 3);
  assert.equal(json.reviewed_pull_requests, 2);
  assert.equal(json.median_hours_to_first_review, 12);
  assert.equal(json.median_hours_to_merge, 30);
  assert.deepEqual(json.failed_checks[0], { name: "Frontend tests", count: 2 });
  assert.deepEqual(json.reviewer_load[0], { reviewer: "alex", pull_requests_reviewed: 2, denominator: 2 });
});

test("anti to-do list ranks observed burden and distinguishes elimination from automation", () => {
  const { json } = run("anti-todo-list", "rank-tasks.mjs", ["--input", join(fixtures, "tasks.json")]);
  assert.equal(json.tasks_considered, 4);
  assert.equal(json.tasks_with_observed_burden, 3);
  assert.equal(json.total_observed_weekly_minutes, 170);
  assert.equal(json.tasks[0].intervention, "automate");
  assert.equal(json.tasks.find((task) => task.name.includes("Story-point")).intervention, "eliminate");
  assert.equal(json.tasks.find((task) => task.name.includes("refunds")).intervention, "augment");
  assert.equal(json.tasks.find((task) => task.name.includes("Unmeasured")).weekly_minutes, null);
});

test("AI opportunity map produces all four grounded classifications", () => {
  const { json } = run("ai-opportunity-map", "map-workflows.mjs", ["--input", join(fixtures, "workflows.json")]);
  assert.equal(json.workflows_considered, 4);
  assert.deepEqual(json.categories, { automate: 1, augment: 1, eliminate: 1, not_ready: 1 });
  assert.match(json.workflows.find((item) => item.category === "not_ready").reasons[0], /authorized access/);
});

test("AI readiness preserves never-use responses, missing data, and denominators", () => {
  const { json, output } = run("ai-readiness", "summarize-responses.mjs", ["--input", join(fixtures, "responses.json")]);
  assert.equal(json.response_count, 5);
  assert.equal(json.missing_frequency_responses, 1);
  assert.deepEqual(json.reported_use_frequency.find((item) => item.label === "never"), { label: "never", count: 1, denominator: 5 });
  assert.deepEqual(json.reported_blockers.find((item) => item.label === "slow_tests"), { label: "slow_tests", count: 2, denominator: 5 });
  assert.doesNotMatch(output, /maturity_score|overall_score/);
});

test("verification loop discovers executable checks without pretending they have run", () => {
  const { json } = run("verification-loop", "find-checks.mjs", ["--repo", root]);
  assert.ok(json.checks.some((check) => check.kind === "test" && check.command === "npm run test"));
  assert.match(json.warning, /does not execute/);
});

test("PR risk review identifies actual sensitive changed paths", () => {
  const { json } = run("pr-risk-review", "classify-change.mjs", ["--input", join(fixtures, "changed-files.json")]);
  assert.equal(json.changed_file_count, 5);
  assert.equal(json.review_depth, "additional_human_review");
  assert.ok(json.risk_categories.includes("authentication_or_authorization"));
  assert.ok(json.risk_categories.includes("billing_or_payments"));
  assert.ok(json.risk_categories.includes("database_or_migration"));
  assert.ok(json.risk_categories.includes("infrastructure_or_ci"));
});

test("agent session analysis supports Codex and Claude without leaking transcripts or secrets", () => {
  const { json, output } = run("agent-session-analysis", "summarize-sessions.mjs", ["--sessions", join(fixtures, "sessions"), "--repo", "/workspace/acme-platform"]);
  assert.equal(json.analyzed_sessions, 2);
  assert.equal(json.excluded_unattributed, 1);
  assert.deepEqual(new Set(json.providers.map((provider) => provider.provider)), new Set(["codex", "claude_code"]));
  assert.ok(json.command_families.some((command) => command.command === "npm test"));
  assert.ok(json.command_families.some((command) => command.command === "pnpm lint"));
  assert.equal(json.token_usage.input_tokens, 120);
  assert.equal(json.token_usage.output_tokens, 40);
  assert.doesNotMatch(output, /fictional-secret|zebra@example|Customer Zebra|fictional-customer-name|unrelated-private-command/);
});

test("session tools require explicit user-approved session scope", () => {
  for (const [skill, script] of [["agent-friction", "find-friction.mjs"], ["agent-session-analysis", "summarize-sessions.mjs"]]) {
    assert.throws(() => run(skill, script, ["--repo", root]), (error) => error.status === 2);
  }
});
