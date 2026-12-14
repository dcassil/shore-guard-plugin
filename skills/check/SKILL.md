---
name: check
description: Check repository health through the Shore Guard CLI.
---
Commit and push the branch to GitHub before running this command. Ask before pushing on the user’s behalf.

Work on a branch other than the protected branch.

Run `shore-guard check --json`. Read the CommandResult envelope and apply the `completion-contract` skill (`shore-guard:completion-contract`) exit-code table. If required data is not exposed, extend the CLI rather than bypassing it.
If `shore-guard` is not on PATH, run `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"` with the same arguments, or install it with `npm install -g github:dcassil/shore-guard-plugin`.

When a failure cannot be remediated after applying the completion contract, follow the report skill (`shore-guard:report`) with stage `check` and outcome `failed`.
If the full steps of that skill are not in your context, read ${CLAUDE_PLUGIN_ROOT}/skills/report/SKILL.md before doing anything else; do not proceed from this summary alone.

A clean feature branch at the published base passes with a no-changes message. At the published protected tip, Shore Guard compares with the newest earlier scanned first-parent commit. Without a match, check exits 0 with `outcome: "error"` and `data.verdict: "not-compared"`. Report that comparison was unavailable and follow the branch guidance. Different commits are compared with the remote base tip, including on the base branch. If exit 6 asks for a Git remote, get the user’s choice before setting `remote` in `.shore/guard.json`. Detached HEAD exits 7.
