---
name: completion-contract
description: Require an exact-commit Shore Guard verification before completing code work.
---
# Shore Guard completion contract

Work on a branch other than the protected branch.

Repository instructions and explicit user direction outrank these plugin defaults. Commit and push the candidate branch to GitHub, then run
`shore-guard verify --json`, then `git rev-parse HEAD`. Completion is allowed only when
the command exits 0 and `data.headSha` in its receipt exactly equals current HEAD. The
latest verification for current HEAD governs; stale receipts and earlier runs do not.

The JSON output is a `CommandResult` envelope with `command`, `outcome`, `exitCode`,
`message`, and optional `data`. Never infer success from prose or a receipt alone.

`verify --json` prints a summary with the candidate SHA and the path and SHA-256 of the full receipt. Use `verify --json --full-receipt` for the schema-v1 receipt on stdout.

<!-- shore-guard-decision-table:start -->
```json
[
  {"case":"exit-0","code":0,"response":"May complete only when receipt headSha exactly matches current HEAD."},
  {"case":"exit-1","code":1,"response":"Remediate findings and re-verify; do not complete."},
  {"case":"exit-2","code":2,"response":"Repair configuration or internal error; do not complete."},
  {"case":"exit-3","code":3,"response":"Run shore-guard login or escalate; do not complete."},
  {"case":"exit-4","code":4,"response":"Remote unavailable is a distinct non-completion state; remediate or escalate, never pass."},
  {"case":"exit-5","code":5,"response":"Quota unavailable is a distinct non-completion state; remediate or escalate, never pass."},
  {"case":"exit-6","code":6,"response":"Follow the requested decision and git-safety guidance; do not complete while blocked."},
  {"case":"exit-7","code":7,"response":"Follow the Git remediation. Commit or clean the tree, push the branch if needed, or rerun in a minute if Shore cannot yet access the pushed commit."},
  {"case":"wrong-sha","code":null,"response":"Reject the stale result and re-run verify on the actual candidate commit."},
  {"case":"unparseable-json","code":null,"response":"Run doctor and upgrade or repair the CLI; never assume pass."}
]
```
<!-- shore-guard-decision-table:end -->

On the published protected tip, `check` can exit 0 with `outcome: "error"` and `data.verdict: "not-compared"`. Completion requires the passing `verify` receipt described above.

Run the command once in the foreground and wait for its final JSON on stdout. Scan progress goes to stderr. Each scan can take up to five minutes by default. For a failed or timed-out scan, relay the scan run ID and the command’s remediation.

An exit outside 0-7 is an internal error: escalate and do not complete. On channels
without slash commands, invoke this skill's CLI flow directly.
