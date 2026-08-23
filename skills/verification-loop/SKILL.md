---
name: verification-loop
description: Discover and execute the smallest reliable checks that prove a requested software change works, including focused tests, typechecks, build checks, API readback, and user-visible browser verification. Use when defining acceptance criteria, verifying an agent-generated change, debugging a false completion claim, or deciding how a repository task should demonstrate success.
---

# Verification loop

Turn a requested behavior into executable evidence. A changed file, successful HTTP status, linter pass, or agent summary is not interchangeable with proof of the actual acceptance condition.

## Discover available checks

1. Restate the user-visible or system-visible behavior that must change.
2. Identify the smallest relevant project directory and read its local guidance.
3. Discover existing verification commands:

   ```sh
   node scripts/find-checks.mjs --repo /absolute/path/to/project
   ```

4. Inspect nearby tests, package scripts, CI workflows, browser harnesses, API contracts, and deployment boundaries. Do not install dependencies or start a network-facing process without the access and authorization required by the environment.

## Match proof to the claim

- Pure logic change: targeted behavioral test and relevant typecheck.
- API change: focused test plus authorized request and readback of the actual resulting state.
- UI change: focused test plus browser interaction, screenshot, or accessibility check of the real route.
- Permission, billing, authentication, migration, or other sensitive change: negative-path checks, account or tenant isolation checks, and explicit human-review boundary.
- Regression fix: first reproduce or identify an existing failing test, then show that the same check passes after the fix.

Run the narrowest reliable checks actually available. Report command, exit code, meaningful output, and any acceptance surfaces that remain unverified.

## Finish

Make completion claims proportional to the evidence: distinguish locally verified, browser verified, preview verified, and production verified. If a needed tool, credential, fixture, environment, or browser session is missing, state the blocker rather than substituting a weaker check.
