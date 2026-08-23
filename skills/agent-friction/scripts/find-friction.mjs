#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const args = process.argv.slice(2);
const option = (name) => { const index = args.indexOf(name); return index < 0 ? undefined : args[index + 1]; };
const sessionsPath = option("--sessions");
const repoPath = option("--repo");
if (!sessionsPath || !repoPath) {
  console.error("Usage: find-friction.mjs --sessions /explicit/path --repo /absolute/repo");
  process.exit(2);
}
const root = resolve(repoPath);
const source = resolve(sessionsPath);
if (!existsSync(source)) {
  console.error("Session path does not exist.");
  process.exit(2);
}

const maxFiles = Math.min(Number(option("--max-files") ?? 100), 500);
const files = [];
function collect(path) {
  if (files.length >= maxFiles) return;
  if (statSync(path).isFile()) { if (path.endsWith(".jsonl")) files.push(path); return; }
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    if (entry.name.startsWith(".")) continue;
    collect(join(path, entry.name));
    if (files.length >= maxFiles) break;
  }
}
collect(source);

const categories = {
  missing_executable: /command not found|not recognized as an internal|enoent.*(?:spawn|executable)/i,
  dependency_resolution: /cannot find module|module not found|err_module_not_found|failed to resolve/i,
  permission_denied: /permission denied|operation not permitted|sandbox.*(?:denied|blocked)|eacces/i,
  authentication_failure: /unauthorized|forbidden|invalid (?:api )?token|authentication (?:failed|required)/i,
  network_failure: /enotfound|econnrefused|econnreset|network (?:error|unreachable)/i,
  timeout: /timed? out|timeout|etimedout/i,
  test_failure: /(?:tests?|specs?)\s+(?:failed|failing)|\bfail(?:ed)?\s+\S+\.(?:test|spec)\./i,
  build_or_typecheck_failure: /type error|typescript error|build failed|ts\d{4}/i,
  missing_file: /no such file or directory|file not found/i,
};

const summary = Object.fromEntries(Object.keys(categories).map((key) => [key, { occurrences: 0, sessions: 0 }]));
let included = 0;
let excluded = 0;
let malformed = 0;
for (const file of files) {
  const content = readFileSync(file, "utf8");
  const records = [];
  for (const line of content.split("\n").filter(Boolean)) {
    try { records.push(JSON.parse(line)); } catch { malformed++; }
  }
  const attributed = records.some((event) => {
    const paths = [event.cwd, event.workdir, event.payload?.cwd, event.payload?.workdir, event.context?.cwd];
    return paths.some((path) => typeof path === "string" && (resolve(path) === root || resolve(path).startsWith(root + "/")));
  });
  if (!attributed) { excluded++; continue; }
  included++;
  const found = new Set();
  for (const event of records) {
    const serialized = JSON.stringify(event);
    for (const [category, pattern] of Object.entries(categories)) {
      if (pattern.test(serialized)) {
        summary[category].occurrences++;
        found.add(category);
      }
    }
  }
  for (const category of found) summary[category].sessions++;
}

const friction = Object.entries(summary).filter(([, value]) => value.occurrences).map(([category, counts]) => ({ category, ...counts })).sort((a, b) => b.sessions - a.sessions || b.occurrences - a.occurrences);
console.log(JSON.stringify({ repository: root, scanned_files: files.length, analyzed_sessions: included, excluded_unattributed: excluded, malformed_records: malformed, friction, privacy: "Aggregate failure categories only; no transcript excerpts or raw commands." }, null, 2));
