---
name: verify
description: Verify a candidate commit through the Shore Guard CLI.
---
Commit and push the branch to GitHub before running this command. Ask before pushing on the user’s behalf.

Work on a branch other than the protected branch.

Invoke the completion-contract skill (`shore-guard:completion-contract`). Run `shore-guard verify --json` once in the foreground and wait for the final result. Compare `data.headSha` with `git rev-parse HEAD`.
If required data is not exposed, extend the CLI rather than bypassing it.
If `shore-guard` is not on PATH, run `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"` with the same arguments, or install it with `npm install -g github:dcassil/shore-guard-plugin`.

`verify --json` prints a summary with the candidate SHA and the path and SHA-256 of the full receipt. Use `verify --json --full-receipt` for the schema-v1 receipt on stdout.

When a failure cannot be remediated after applying the completion contract, follow the report skill (`shore-guard:report`) with stage `verify` and outcome `failed`. If the full steps of that skill are not in your context, read ${CLAUDE_PLUGIN_ROOT}/skills/report/SKILL.md before doing anything else; do not proceed from this summary alone. After the first successful verify, follow the report skill with stage `verify` and outcome `success`.

A clean feature branch at the published base passes the health gate with a no-changes message. At the published protected tip, Shore Guard compares with the newest earlier scanned first-parent commit. Without a match, the health gate reports “not compared” and verification exits 6. The other installed gates still run. A different HEAD is compared with the published base tip, including on the base branch. Resolve a remote-selection exit 6 with the user before editing `.shore/guard.json`. Detached HEAD exits 7.

An installed edit gate appears as `skipped` with reason `edit-time-only`. It checks files after supported edits and at turn end. The installed commit gate validates the committed checkout during verification.
