---
name: guards
description: Install and configure rule engines for a selected blueprint or discovery proposal, with one explicit confirmation.
---
# Guided guards setup

## 0. Follow the safety rules

Never paste or accept a secret credential in chat. Never run a step the user has not approved. `shore-guard <command> --help` is safe. If `shore-guard` is not on PATH, use `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"`. If the CLI is missing, ask the user to run `npx shore-guard setup` or `npm install -g shore-guard` in a terminal.

Before installing anything, read `.shore/guard.json` `setupDecisions`. Never install, add, or wire an item recorded as `declined`; only a later user request to change that decision permits it, and the recorded decision must be updated in the same change.

Apply the `completion-contract` skill (`shore-guard:completion-contract`) exit table to every result. Except for section 4 troubleshooting, stop on every nonzero exit after remediation.

## 1. Read the plan

Carry forward exactly one discovery option. Run `shore-guard guards plan --blueprint <id> --json` or `shore-guard guards plan --source <proposalPath> --json` for a single codebase. For several codebases, run `shore-guard guards plan --manifest .shore/architecture-manifest.json --json`; one installation at the repository root covers every codebase. Parse `data.plan`. If exit 6 asks for a blueprint or source, follow the discovery skill (`shore-guard:discovery`) first and stop. If its full steps are absent, read ${CLAUDE_PLUGIN_ROOT}/skills/discovery/SKILL.md before doing anything else. A missing proposal or unknown blueprint in a manifest is reported with its codebase path and exit 2; fix that decision in the manifest before planning again. For every other nonzero exit, apply the completion-contract table and stop.

## 2. Present the plan

Present every `data.plan.capabilities` entry in a table with Capability, Recommended, Existing, and Status columns, using `id`, `recommended`, `existing`, and `status`. List every `data.plan.impacts` line verbatim. List non-empty `data.plan.unsupported` under **Cannot be enforced** and stop setup. A hard graph rule requires a separate graph enforcement setup.

Present one approval list containing every `data.plan.items` entry whose `status` is `needed`, grouped under these exact headings:

### Required

### Required for commit-time checks

### Suggested, optional

Put each item under the heading matching its `requirement`. Show its title, `installs` (or none), `writes` (or none), and `detail`. Show a recorded `declined` decision as **previously declined — not offered again** and do not ask about it. Show all `present` items together on one line as already in place; they need no approval. Make clear that Shore Guard itself is pinned as an exact devDependency so hooks and CI use the same version on every machine and an update cannot silently change this repository's setup.

After the approval list, list every generated rule file and baseline in `data.plan.writes` as `path — action`, or none, explaining which writes depend on each accepted item.

## 3. Ask for the choices

When `data.plan.choiceRequired` is true, restate every impact. Both choices use the resolved ESLint overlay for Shore rules and keep the repository’s lint scripts. Ask the tools question first with these options:

(a) Use Shore's recommended tools (recommended): on-save single-file checks, boundary rules, and a baseline that grandfathers today's violations so you can clean up over time

(b) Keep my existing tools and add the Shore ESLint overlay for architecture checks

(c) Stop — change nothing

Get an explicit yes before installing or writing anything. Do not proceed without an explicit tools choice. For (c), say `Nothing was changed.` and stop.

Then ask exactly one approval question with exactly these options:

(a) Yes to all

(b) No — Shore Guard will not work without the required items

(c) Choose each one at a time

For (b), say `Nothing was changed.` and stop. For (c), ask about each undecided `needed` item separately, stating its requirement class before the question. After the last answer, restate every declined item and its consequence. If a required item was declined, or both `commit-hook` and `ci` were declined, say that nothing would run the rules, treat the answer as (b), say `Nothing was changed.`, and stop.

Do not ask again about `present` items or recorded decisions. Do not proceed until every other `needed` item has a decision.

## 4. Apply

For approval option (a), run `shore-guard guards apply --blueprint <id> --choice shore --accept all --json`, `shore-guard guards apply --source <proposalPath> --choice shore --accept all --json`, or, for several codebases, `shore-guard guards apply --manifest .shore/architecture-manifest.json --choice shore --accept all --json`. Use `--choice existing` instead when the tools answer was (b). For approval option (c), pass `--accept <id,id> --decline <id,id>`, listing every undecided `needed` item exactly once; omit items that already have a recorded decision. A manifest problem exits 2 and identifies the codebase path; fix it in the manifest and rerun the same command. After a successful manifest apply, the manifest and proposals it references are removed, just as a discovery proposal is removed after a successful source apply.

List every `data.globFindings` entry with its file, line, pattern, and known target modules. Existing Vite glob findings are grandfathered by file and count. For unsupported patterns, report “could not be analysed; not enforced.” New findings fail the edit and commit gates even when the file already has a glob allowance.

Report every `data.steps` entry as `[x]` for `done`, `[ ]` for `skipped`, or `[!]` for `failed`, including `id` and `detail`. Report baseline counts. List every non-empty `data.unenforced` rule id. Report every `data.notSetUp` entry in plain words under this exact heading:

**Not set up**

On exit 6 naming undecided items, ask about exactly those items and rerun with their decisions. On exit 6 for managed-file drift, show every file and ask whether to rerun with `--force`. Add it only after explicit yes, preserving source, tools choice, decisions, and JSON output. A forced reapply can reuse an available, unchanged source saved in state. If it asks for a source, pass the original `--blueprint`, `--source`, or `--manifest`. For an intentional `.shore/guard.json` edit, follow the doctor skill to accept the reviewed config.

On exit 6 saying guards are already set up from another blueprint or proposal, stop and relay the message. Shore Guard does not replace an existing setup; the repository's rules are changed directly.

If the `hook` step fails because git would not run the Shore Guard hook, follow the remediation in its detail and rerun apply. Never report commit-time checks as set up while this step is failing. If the `ci` step fails because no workflow references `guard:rules`, add the required step to the existing workflow as described in the next section, show the user the diff, and rerun apply.

For another failure, use the failed step, its detail, and `data.resume.nextStep` to diagnose and fix causes within the approved setup. Tell the user before running a supplied manual install command. Follow completion-contract remediation for exits 3, 4, and 5. Never loosen a rule, delete a baseline, or edit generated rules to make apply pass.

After fixing the cause, rerun the same apply command with the same source, tools choice, and decisions. Completed steps remain. The source option and decisions may be omitted on a resume when already recorded. Do not delete generated files and do not pass `--force` to get past a failure. Repeat until exit 0.

If the same step fails twice with the same detail, or a fix lacks user approval, stop and report the blocker, attempts, and incomplete setup. Then follow the report skill (`shore-guard:report`) with stage guards and outcome `partial`.

### Validate before the setup commit

Review the generated rules, baselines, and other changes to be staged. Then run `git add -A && shore-guard guards enforce --staged` before committing. Resolve any findings and rerun the staged check. The `--all` mode validates a committed checkout.

### CI enforcement

If no CI was found and `ci` was accepted, apply creates `.github/workflows/shore-guard.yml`; show the user that file. If CI exists, add one step to the most suitable existing pull-request workflow. Ensure checkout has full history, then run the package manager's `guard:rules` script with `--baseline-ref` set to the pull request's base commit. For GitHub, the argument is `${{ github.event.pull_request.base.sha }}`. The package script runs `shore-guard guards enforce --all`.

Hooks can be skipped by a developer; CI is the check that cannot be skipped locally. If `ci` was declined, do not create or edit a workflow and report CI under **Not set up**.

## 5. Report on-save checking for this stack

Boundary rules run in the pre-commit hook through `npx --no-install shore-guard guards enforce --staged` and in CI through `shore-guard guards enforce --all`; `shore-guard verify` includes the same all-files check. `shore-guard check` is the Shore health check. Local enforcement runs without a login or remote service. A staged check requires working-tree source and resolver inputs to match the index and explains which inputs must be staged or set aside. The commit hook, all-files check, and verify honor `commitChecks.typecheck` in `.shore/guard.json`. Follow the doctor skill to accept intentional config changes.

A gate can display a matching direction warning and forbid error as one error entry for the import. Use the hint and both rule IDs on that entry when addressing it. Human and JSON messages show up to 20 finding rows. Use the suggested `--show-all` command for individual diagnostics from the failing check.

If `on-save` was accepted, apply installs the Claude Code project edit, after-command and turn-end hooks, installs the Codex edit, after-command and turn-end hooks when Codex is present, and merges VS Code settings. Review and trust the Shore Guard edit, after-command and turn-end hooks with /hooks in Codex. Report the status for each caller, including any manual setup instructions. The agent hooks run fast, partial edit checks. Apply adds the optional `eslint_d@~15.1.1` dev dependency and reports package.json and lockfile changes. The hooks use fresh ESLint with the same partial profile if the daemon is unavailable or its output is invalid. After-command checks give advisory feedback on shell edits. The turn-end check catches remaining edits and can ask the agent to fix outstanding findings. VS Code runs its ESLint extension with the Shore overlay on save. `shore-guard doctor` reports edit gate runs and checks the Claude Code edit adapter against a planted violation when quality caps and project dependencies are available. Completion verification records the installed edit gate as skipped because it runs in the agent session. If `on-save` was declined, report that decision under **Not set up**.

If you reduced a capped file, run `shore-guard guards tighten` before staging the final change. The default checks touched capped files. Use `shore-guard guards tighten --all` for whole-repository maintenance.

Prove the setup with a temporary forbidden import written once as a relative import and once through an alias when aliases exist. Confirm both spellings report the same rule, then remove the temporary change. Resolve setup diagnostics and unknown imports before generating the baseline. In a monorepo, type checking uses the root `tsconfig.json`.

## 6. Agent instructions

When `agent-instructions` is accepted, Shore Guard appends its managed section to
the existing root `AGENTS.md` or casing variant. Relay its exact filename and any
`project_doc_fallback_filenames` notice from apply. The section asks agents to fix
lint findings, use the active Git hook, and commit, push, then run `shore-guard verify`
in the foreground and wait for it to finish.

Work on a branch other than the protected branch.
Codex can also install the native hooks with `shore-guard agents install codex`.
Fix findings from the automatic edit, after-command and turn-end checks. These checks run Shore caps, static import syntax checks and Vite glob checks. The full profile includes resolved import edges, unknown dependencies, customer rules, type-aware linting, added-disable checks and ratchets. Use `lint:guard -- --fresh <files>` through the repository package manager to run the full edit check with fresh ESLint. The commit hook runs the full check. Run the repository's `lint:guard` script for modified files when on-save was declined or the automatic checks are unavailable or untrusted. The Claude Code plugin also supplies hooks, skills and slash commands.

## 7. Finish

Rerun `shore-guard guards apply --json` with no option and confirm it reports already applied before saying setup is complete.

When `commit-hook` was accepted, prove the hook with a real commit attempt on a throwaway branch or using a temporary file. Stage a planted forbidden import, run `git commit`, and confirm the commit is rejected and names a rule. Then remove the planted file and unstage it. If the commit succeeds, commit-time checks are not set up: say so and report them under **Not set up**.

`shore-guard check` and `shore-guard verify` refuse to run with uncommitted changes and need the commit on a branch Shore has scanned, so run `shore-guard check` only after the generated files are committed and pushed; exit 7 before that is expected and is not a failed setup.

Explain that accepting on-save sets up edit, after-command and turn-end checks in supported agents, boundary rules run in the commit hook and CI, `shore-guard verify` includes the all-files check, `shore-guard check` checks Shore health, and the baseline only shrinks. Explain that setup choices live in `.shore/guard.json` under `setupDecisions`, and commit-only typechecking is controlled by `commitChecks.typecheck`. Tell the user to review the pull request or recap current-branch changes. State plainly: From here, the rules belong to this repository. Your agent may add, change, or remove them as the architecture evolves. Explicitly reapplying guards can regenerate these files from the original source.

Then follow the report skill (`shore-guard:report`) with stage guards.
