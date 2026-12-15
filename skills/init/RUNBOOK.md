# Shore Guard initialization runbook

Work on a branch other than the protected branch.

1. Install the CLI globally: `npm install -g shore-guard`.
2. Alternatively, set up the CLI without a global install: `npx shore-guard setup`.
3. For Codex, run `shore-guard agents install codex` and review and trust the hook with `/hooks` in Codex. Use the terminal commands below for repository setup. Log in from your terminal and never paste the key into chat: `shore-guard login`.
4. In Shore Sight, verify that this repository is connected.
5. Review the planned changes: `shore-guard init --plan --json`.
6. Identify the remote and base for the setup branch from `shore-guard doctor`. Confirm the intended remote and base if a choice is required.
7. Create and enter a setup branch if needed: `git switch -c shore-guard/setup <default-branch>`.
8. Run `shore-guard init --json`. On exit 6 with repository candidates, confirm the intended connection and rerun with `--repo <owner/name|connection-id>`. If there are no connected repositories, choose **Add repository** in Shore Sight and rerun init or pass `--repo` once connected. On exit 3, log in. On exit 4, restore access to the Shore service and retry. Resolve any blocked connection step shown by the preview before continuing.
9. Inspect changed paths: `git status --porcelain`.
10. Inspect the ignore changes: `git diff -- .gitignore`.
11. Inspect the complete configuration: `cat .shore/guard.json`.
12. Stage the generated files: `git add .shore/guard.json .gitignore`.
13. Commit the configuration: `git commit -m "chore: add Shore Guard configuration"`.
14. Push the configuration commit on the chosen branch before brownfield discovery. An agent must first receive approval to push, or wait for the user to push. Then follow the discovery skill (`shore-guard:discovery`) and run `shore-guard discover --json` for brownfield, or its documented greenfield command. In a monorepo this evaluates every codebase.
15. Let the agent compare each codebase's derived proposal with catalog choices based on that package's own facts, answer interview fields supported by repository evidence, and record every decision in `.shore/architecture-manifest.json`.
16. For a monorepo, review one table covering every codebase and confirm it once. For a single codebase, review the agent's short summary of modules, forbidden dependencies, entry-point rules, and grandfathered violations; choose proceed or stop.
17. On proceed, follow the guards skill with `--manifest .shore/architecture-manifest.json` for a monorepo, or `--blueprint <id>` or `--source <proposalPath>` for a single codebase; it shows one approval list of required and optional repository tooling and asks yes to all, no, or choose each item one at a time.
18. To accept the whole list manually, run `shore-guard guards apply --blueprint <id> --choice shore --accept all --json`.
19. Accept `agent-instructions` to install the repository completion guidance. Note the exact filename from apply output. For a casing variant of `AGENTS.md`, users on case-sensitive filesystems can add that name to Codex’s `project_doc_fallback_filenames`. For an existing pull-request workflow, add a step that runs `npm run guard:rules -- --baseline-ref <base commit SHA>` and ensure checkout has full history.
20. Review `data.globFindings` before committing. Apply grandfathers existing Vite glob findings by file and count and lists their locations, patterns, and known target modules. Unsupported patterns are reported as “could not be analysed; not enforced.” Added findings fail the edit and commit gates. Inspect the generated rules, baselines, and other changes to be staged. Run `git add -A && shore-guard guards enforce --staged` to validate them. After it passes, commit with `git commit -m "chore: add Shore Guard rules and guards"`.
21. Push the setup branch: `git push -u <remote> shore-guard/setup`.
22. Open the pull request: `gh pr create --base <default-branch> --title "Add Shore Guard configuration" --body "Adds Shore Guard configuration, generated rules, guards, and baselines from /shore-guard:init."`.
23. Check the completed setup with `shore-guard doctor --json`. Run `shore-guard verify --json` after the final commit is pushed. An installed edit gate is recorded as skipped because it runs at edit time.
24. Rerun `shore-guard guards apply --json` and confirm it reports already applied.

To stay on the current branch, skip steps 7 and 22 and use that branch when pushing in steps 14 and 21. From here, the rules belong to this repository. Your agent may add, change, or remove them as the architecture evolves. Explicitly reapplying guards can regenerate these files from the original source. For CI, set `SHORE_API_KEY` in the CI secret store.
