#!/usr/bin/env node
import { existsSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";

const args = process.argv.slice(2);
const index = args.indexOf("--repo");
if (index < 0 || !args[index + 1]) {
  console.error("Usage: find-checks.mjs --repo /absolute/path/to/project");
  process.exit(2);
}

const root = resolve(args[index + 1]);
const checks = [];
const add = (kind, command, source, proves) => checks.push({ kind, command, source, proves });
const manifestPath = join(root, "package.json");
if (existsSync(manifestPath)) {
  let manifest;
  try { manifest = JSON.parse(readFileSync(manifestPath, "utf8")); }
  catch (error) { console.error(`Could not parse package.json: ${error.message}`); process.exit(2); }
  const manager = manifest.packageManager?.split("@")[0] ?? (existsSync(join(root, "pnpm-lock.yaml")) ? "pnpm" : existsSync(join(root, "yarn.lock")) ? "yarn" : existsSync(join(root, "bun.lock")) ? "bun" : "npm");
  for (const name of Object.keys(manifest.scripts ?? {})) {
    if (!/test|lint|typecheck|type-check|check|build|e2e|playwright|cypress/i.test(name)) continue;
    const command = manager === "npm" ? `npm run ${name}` : `${manager} ${name}`;
    const kind = /e2e|playwright|cypress/i.test(name) ? "browser" : /test/i.test(name) ? "test" : /type/i.test(name) ? "typecheck" : /lint/i.test(name) ? "lint" : /build/i.test(name) ? "build" : "composite";
    add(kind, command, "package.json", kind === "browser" ? "A configured browser-level check exists; inspect its coverage." : `A configured ${kind} check exists; it does not independently prove every acceptance condition.`);
  }
}
if (existsSync(join(root, "Cargo.toml"))) { add("test", "cargo test", "Cargo.toml", "Configured Rust tests can execute."); add("typecheck", "cargo check", "Cargo.toml", "The Rust project can be typechecked."); }
if (existsSync(join(root, "go.mod"))) { add("test", "go test ./...", "go.mod", "Configured Go tests can execute."); }
if (existsSync(join(root, "pyproject.toml"))) { add("test", "pytest", "pyproject.toml", "Python tests may execute if pytest is configured and available."); }

console.log(JSON.stringify({ repository: basename(root), root, checks, warning: "Discovery does not execute checks or establish that they pass.", recommendation: "Choose the narrowest check that directly proves the requested behavior, then run it and inspect its output." }, null, 2));
