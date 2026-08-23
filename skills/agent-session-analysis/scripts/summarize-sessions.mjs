#!/usr/bin/env node
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const args = process.argv.slice(2);
const option = (name) => { const index = args.indexOf(name); return index < 0 ? undefined : args[index + 1]; };
const sessionsPath = option("--sessions");
const repoPath = option("--repo");
if (!sessionsPath || !repoPath) {
  console.error("Usage: summarize-sessions.mjs --sessions /explicit/path --repo /absolute/repo [--max-files 100]");
  process.exit(2);
}

const source = resolve(sessionsPath);
const repository = resolve(repoPath);
if (!existsSync(source)) { console.error("Session path does not exist."); process.exit(2); }
const maxFiles = Math.min(Number(option("--max-files") ?? 100), 500);
if (!Number.isInteger(maxFiles) || maxFiles <= 0) { console.error("--max-files must be a positive integer."); process.exit(2); }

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

const providers = new Map();
const tools = new Map();
const commands = new Map();
const failures = new Map();
const timestamps = [];
const add = (map, key) => map.set(key, (map.get(key) ?? 0) + 1);
let included = 0;
let excluded = 0;
let malformed = 0;
let events = 0;
let inputTokens = 0;
let outputTokens = 0;

function commandFamily(command) {
  if (typeof command !== "string") return null;
  const words = command.trim().split(/\s+/);
  if (!words.length) return null;
  const executable = basename(words[0]);
  if (!["git", "npm", "pnpm", "yarn", "bun", "node", "npx", "pytest", "cargo", "go", "rg", "gh", "make"].includes(executable)) return "other";
  const subcommand = words[1];
  return subcommand && /^[a-z][a-z0-9:_-]*$/i.test(subcommand) ? `${executable} ${subcommand}` : executable;
}

function inspectContent(content) {
  if (!Array.isArray(content)) return;
  for (const item of content) {
    if (item?.type === "tool_use") {
      add(tools, item.name ?? "unknown");
      const family = commandFamily(item.input?.command ?? item.input?.cmd);
      if (family) add(commands, family);
    }
    if (item?.type === "tool_result" && item.is_error === true) add(failures, "tool_error");
  }
}

for (const file of files) {
  const records = [];
  for (const line of readFileSync(file, "utf8").split("\n").filter(Boolean)) {
    try { records.push(JSON.parse(line)); } catch { malformed++; }
  }
  const attributed = records.some((event) => [event.cwd, event.workdir, event.payload?.cwd, event.payload?.workdir, event.context?.cwd].some((path) => typeof path === "string" && (resolve(path) === repository || resolve(path).startsWith(repository + "/"))));
  if (!attributed) { excluded++; continue; }
  included++;
  const provider = records.some((event) => event.type === "session_meta" || event.type === "response_item") ? "codex" : records.some((event) => event.message || event.type === "assistant" || event.type === "user") ? "claude_code" : "unknown";
  add(providers, provider);
  for (const event of records) {
    events++;
    const stamp = Date.parse(event.timestamp ?? event.created_at);
    if (Number.isFinite(stamp)) timestamps.push(stamp);
    const payload = event.payload ?? {};
    const name = payload.name ?? event.name;
    if ((payload.type === "function_call" || payload.type === "custom_tool_call") && name) {
      add(tools, name);
      let callArgs = payload.arguments ?? payload.input;
      if (typeof callArgs === "string") { try { callArgs = JSON.parse(callArgs); } catch { callArgs = {}; } }
      const family = commandFamily(callArgs?.cmd ?? callArgs?.command);
      if (family) add(commands, family);
    }
    if (payload.type === "function_call_output" || payload.type === "custom_tool_call_output") {
      const output = typeof payload.output === "string" ? payload.output : JSON.stringify(payload.output ?? "");
      if (/permission denied|operation not permitted/i.test(output)) add(failures, "permission_denied");
      if (/command not found/i.test(output)) add(failures, "missing_executable");
      if (/cannot find module|module not found/i.test(output)) add(failures, "dependency_resolution");
      if (/timed? out|timeout/i.test(output)) add(failures, "timeout");
    }
    inspectContent(event.message?.content ?? payload.content);
    const usage = event.message?.usage ?? payload.usage ?? event.usage;
    if (usage) { inputTokens += Number(usage.input_tokens ?? 0); outputTokens += Number(usage.output_tokens ?? 0); }
  }
}

const list = (map, field) => [...map].map(([name, count]) => ({ [field]: name, count })).sort((a, b) => b.count - a.count);
console.log(JSON.stringify({ repository, scanned_files: files.length, analyzed_sessions: included, excluded_unattributed: excluded, malformed_records: malformed, event_count: events, providers: list(providers, "provider"), time_range: timestamps.length ? { first: new Date(Math.min(...timestamps)).toISOString(), last: new Date(Math.max(...timestamps)).toISOString() } : null, tools: list(tools, "tool"), command_families: list(commands, "command"), observed_failures: list(failures, "category"), token_usage: { input_tokens: inputTokens, output_tokens: outputTokens, note: "Only usage metadata explicitly present in session events is counted." }, privacy: "No raw prompts, responses, transcript excerpts, command arguments, or credentials are included." }, null, 2));
