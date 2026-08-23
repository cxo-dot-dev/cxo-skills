#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, dirname, join, relative, resolve } from "node:path";

const args = process.argv.slice(2);
const repoIndex = args.indexOf("--repo");
if (repoIndex < 0 || !args[repoIndex + 1]) {
  console.error("Usage: audit-repo.mjs --repo /absolute/path/to/project");
  process.exit(2);
}

const root = resolve(args[repoIndex + 1]);
if (!existsSync(root) || !statSync(root).isDirectory()) {
  console.error("Repository path must be an existing directory.");
  process.exit(2);
}

const candidates = ["AGENTS.md", "CLAUDE.md", "README.md", ".github/copilot-instructions.md"];
const instructions = candidates.filter((name) => existsSync(join(root, name)));
const inheritedInstructions = [];
let gitRoot = root;
let cursor = root;
while (true) {
  if (cursor !== root) {
    for (const name of ["AGENTS.md", "CLAUDE.md"]) {
      if (existsSync(join(cursor, name))) inheritedInstructions.push(join(cursor, name));
    }
  }
  if (existsSync(join(cursor, ".git"))) { gitRoot = cursor; break; }
  const parent = dirname(cursor);
  if (parent === cursor) break;
  cursor = parent;
}
const locks = ["pnpm-lock.yaml", "package-lock.json", "yarn.lock", "bun.lock", "Cargo.lock", "poetry.lock", "uv.lock"].filter((name) => existsSync(join(root, name)));
const manifestPath = join(root, "package.json");
let packageManifest = null;
if (existsSync(manifestPath)) {
  try {
    const parsed = JSON.parse(readFileSync(manifestPath, "utf8"));
    packageManifest = { name: parsed.name ?? null, packageManager: parsed.packageManager ?? null, engines: parsed.engines ?? null, scripts: Object.keys(parsed.scripts ?? {}).sort() };
  } catch {
    packageManifest = { error: "invalid package.json" };
  }
}

const testFiles = [];
let scannedFiles = 0;
let depthTruncated = false;
function walk(directory, depth = 0) {
  if (depth > 4) { depthTruncated = true; return; }
  if (scannedFiles >= 2500) return;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (["node_modules", ".git", ".next", "dist", "coverage", "vendor"].includes(entry.name)) continue;
    const fullPath = join(directory, entry.name);
    if (entry.isDirectory()) walk(fullPath, depth + 1);
    else {
      scannedFiles++;
      if (/\.(?:test|spec)\.[cm]?[jt]sx?$|^test_[^/]+\.py$|_test\.go$|(?:^|[._-])(?:test|spec)(?:[._-]|$).*\.(?:[cm]?[jt]sx?|py|go|rs)$/i.test(entry.name)) testFiles.push(fullPath.slice(root.length + 1));
    }
    if (scannedFiles >= 2500) break;
  }
}
walk(root);

const workflowDirectories = [...new Set([join(root, ".github", "workflows"), join(gitRoot, ".github", "workflows")])];
const workflowFiles = workflowDirectories.flatMap((directory) => existsSync(directory) ? readdirSync(directory).filter((name) => /\.ya?ml$/.test(name)).map((name) => join(directory, name)) : []);
const workflows = workflowFiles.map((path) => relative(gitRoot, path));
const findings = [];
if (!instructions.some((name) => /AGENTS\.md|CLAUDE\.md|copilot-instructions/.test(name))) findings.push({ dimension: "context", observation: "No project-local agent instruction file found." });
if (packageManifest && !packageManifest.scripts?.some((name) => /test|check|lint|type/.test(name))) findings.push({ dimension: "feedback_loops", observation: "The package manifest declares no obvious verification scripts." });
if (testFiles.length === 0) findings.push({ dimension: "guardrails", observation: "No test-like files were found within the bounded scan." });

const projectRelativePath = relative(gitRoot, root).replaceAll("\\", "/");
if (packageManifest?.scripts?.includes("test")) {
  for (const workflow of workflowFiles) {
    const content = readFileSync(workflow, "utf8");
    const jobs = content.split(/(?=^  [A-Za-z0-9_-]+:\s*$)/m);
    for (const job of jobs) {
      if (projectRelativePath && !job.includes(`working-directory: ${projectRelativePath}`)) continue;
      if (!projectRelativePath && !/\brun:\s*/.test(job)) continue;
      const invokesTests = /(?:^|[\s;])(?:pnpm|npm|yarn|bun)\s+(?:run\s+)?test(?:[\s:]|$)/m.test(job);
      if (!invokesTests) findings.push({ dimension: "guardrails", observation: "A CI job targets this project but does not invoke its declared test script.", evidence: relative(gitRoot, workflow) });
    }
  }
  const localAgentGuide = instructions.find((name) => name === "AGENTS.md" || name === "CLAUDE.md");
  if (localAgentGuide && !/(?:pnpm|npm|yarn|bun)\s+(?:run\s+)?test\b/.test(readFileSync(join(root, localAgentGuide), "utf8"))) findings.push({ dimension: "context", observation: "Project-local agent guidance does not mention the declared test command.", evidence: localAgentGuide });
}

if (packageManifest?.engines?.node && instructions.includes("README.md")) {
  const readme = readFileSync(join(root, "README.md"), "utf8");
  if (/current\s+Node(?:\.js)?\s+LTS/i.test(readme) && !readme.includes(packageManifest.engines.node)) findings.push({ dimension: "context", observation: `README requests an unspecified current Node LTS while package.json requires Node ${packageManifest.engines.node}.`, evidence: "README.md and package.json" });
}

console.log(JSON.stringify({ repository: basename(root), root, git_root: gitRoot, instructions, inherited_instructions: inheritedInstructions, lockfiles: locks, package: packageManifest, ci_workflows: workflows, test_file_count: testFiles.length, sample_test_files: testFiles.slice(0, 10), scanned_files: scannedFiles, scan_truncated: scannedFiles >= 2500 || depthTruncated, verification_commands_executed: false, findings }, null, 2));
