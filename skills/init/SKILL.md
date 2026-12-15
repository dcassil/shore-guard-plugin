---
name: init
description: Guided one-time Shore Guard setup for this repository.
---
# Guided initialization

Work on a branch other than the protected branch.

Step ids: `cli, login, connection, write-config, update-gitignore, commit, discovery, guards, report`

## 0. Follow the safety rules

Never paste or accept an API key in chat. Never run a step the user has not approved. `shore-guard <command> --help` is safe to run. If `shore-guard` is not on PATH, use `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"` for every command below. If the CLI is missing entirely, ask the user to run `npx shore-guard setup` in a terminal, or `npm install -g shore-guard`.

Apply the `completion-contract` skill (`shore-guard:completion-contract`) exit-code table to every CLI result: 0 continue; 1 remediate findings; 2 repair configuration or the internal error; 3 log in or escalate; 4 remediate remote availability; 5 remediate quota; 6 follow decision and git-safety guidance; 7 follow the Git remediation, including pushing the commit if needed. When output includes `data.error`, quote its present `httpStatus`, `reason`, `message`, and `requestId` fields. Exit 2 with `data.error` is a rejected request: report it, do not retry blindly, and do not guess that it is quota. On exit 4, follow the reported remote remediation and relay the scan run ID if present. Exit 6 is a decision to make, never an outage. Never infer a cause the output does not state. For any other exit, escalate. Stop on every nonzero exit after giving its remediation.

Manual:
`shore-guard <command> --help`

## 1. Read the plan

Run `shore-guard init --plan --json`. Parse `data.plan`. If the exit is nonzero, apply the completion-contract table and stop with the remediation.

Manual:
`shore-guard init --plan --json`

## 2. Choose where to work

Present `data.plan.steps` as a numbered list. Show a status marker, `title — detail`, every `changes` path when present, and the `manual` command. Then ask exactly one question with exactly these options:

(a) Do all remaining steps on a new worktree branch `shore-guard/setup` (recommended)

(b) Do them on the current branch

(c) I'll do it myself — print the full runbook (`RUNBOOK.md`) and stop

Do not proceed without an explicit choice. For (c), print the complete adjacent `RUNBOOK.md` and stop.

Manual:
Choose (a), (b), or (c).

## 3. Complete login

If `login` is pending or blocked, ask the user to run `shore-guard login` in their own terminal. It prints a URL and code and opens the browser; the user checks that the code matches and approves, then you rerun the plan. If the CLI reports that browser login is not enabled on the server, the user creates an API key in Shore Sight under Account › API keys and runs `shore-guard login` again in an interactive terminal, where the CLI prompts for it. Never ask them to paste a key into chat.

Manual:
`shore-guard login && shore-guard init --plan --json`

## 4. Confirm the connection

If the connection step lists candidates, show the repository names and ask the user which connection belongs to this checkout. Rerun `shore-guard init --plan --json --repo <owner/name|connection-id>` with the selected value. If there are no candidates, use the plan's reason to resolve the connection in Shore Sight or supply a known connection with `--repo` and repeat the plan. Keep the selected value for initialization.

## 5. Prepare the approved branch

For (a), work from the repository root. Use the intended Git remote and base branch for the setup PR. `shore-guard doctor` reports the resolved remote and base, even when config is still missing. Confirm the remote and base with the user if selection is required. Run `git worktree add ../.worktrees/shore-guard-setup -b shore-guard/setup <base-ref>`, then run every remaining command inside that worktree. For (b), confirm the current branch differs from the protected branch and require empty output from `git status --porcelain`; otherwise stop.

## 6. Initialize

Run `shore-guard init --json`, including `--repo <owner/name|connection-id>` if the user selected a connection. If exit 6 lists candidates, ask the user to choose and rerun with `--repo`. If the account has no connected repositories, ask the user to choose **Add repository** in Shore Sight, then rerun init or pass `--repo` once connected. Exit 3 requires login. Exit 4 requires restoring access to the Shore service before retrying. The preview can exit 0 with a blocked connection step. Resolve that step before continuing.

## 7. Review and commit

Show `git status --porcelain`, `git diff -- .gitignore`, and the full `.shore/guard.json`. Ask the user to approve the commit. Only after approval, stage `.shore/guard.json` and `.gitignore`, then commit with `chore: add Shore Guard configuration`.

Manual:
`git add .shore/guard.json .gitignore && git commit -m "chore: add Shore Guard configuration"`

## 8. Publish the worktree branch

For (a), run `git push -u <remote> shore-guard/setup`. If `gh auth status` succeeds, run `gh pr create --base <default> --title "Add Shore Guard configuration" --body <short-body>`; the body must list `.shore/guard.json` and `.gitignore` and say it was generated by `/shore-guard:init`. Otherwise use the confirmed Shore Sight repository name for `<owner>/<repo>`, print `https://github.com/<owner>/<repo>/compare/<default>...shore-guard/setup?expand=1`, and print the manual `gh pr create` command. For (b), tell the user the commit is on the current branch. Ask for approval to push that branch before brownfield discovery, or have the user push it to the selected remote. Wait for the push before running brownfield discovery. Skip pull request creation.

Manual:
`git push -u <remote> shore-guard/setup && gh pr create --base <default> --title "Add Shore Guard configuration" --body <short-body>`

## 9. Discover and set up rules

After the configuration commit and the push required for brownfield discovery, follow the discovery skill (`shore-guard:discovery`); do not reinvent it here. If the full steps are not in context, read ${CLAUDE_PLUGIN_ROOT}/skills/discovery/SKILL.md before doing anything else. For a monorepo it evaluates every codebase, compares each derived proposal with catalog choices based on that package's own facts, records every decision in `.shore/architecture-manifest.json`, and presents one decision table for a single confirmation. For a single codebase it answers determinable interview fields without confirmation, selects one of the three outcomes, summarizes the rules in about ten lines, and asks only whether to proceed or stop.

On proceed, follow the guards skill with `--manifest .shore/architecture-manifest.json` for a monorepo, or the selected `--blueprint <id>` or `--source <proposalPath>` for a single codebase. It presents one approval list of required and optional repository tooling, then asks yes to all, no, or choose each item one at a time. Include the optional agent-instructions item. After setup, show `git status --porcelain`, the generated rule files and baselines, and the exact filename reported for the managed instructions. Ask before committing, then commit them with `chore: add Shore Guard rules and guards`. For option (a), push the same branch so its pull request is updated. For option (b), recap what was written and ask for approval to push, or ask the user to push. Verify after the final commit is pushed.

Tell the user: From here, the rules belong to this repository. Your agent may add, change, or remove them as the architecture evolves. Explicitly reapplying guards can regenerate these files from the original source.

Manual:
`shore-guard discover --json`

## 10. File the setup report

After guards setup finishes, follow the report skill (`shore-guard:report`) with stage init. If reporting is disabled for this repository, continue without changing that choice.

Manual:
`shore-guard report submit --stage init --file .shore/reports/draft-init.json`

## 11. Finish

Run `shore-guard doctor --json` and summarize the result using the completion-contract table. Remind the user to commit and push the branch before running `check` or `verify`.

Manual:
`shore-guard doctor --json`
