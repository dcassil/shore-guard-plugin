Work on a branch other than the protected branch.

Commit and push the branch before running this command. Ask before pushing on the user’s behalf.
Run `shore-guard check --json`. Interpret the CommandResult envelope and exit code using the `completion-contract` skill (`shore-guard:completion-contract`) table. Do not bypass the CLI.
If `shore-guard` is not on PATH, run `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"` with the same arguments, or install it with `npm install -g github:dcassil/shore-guard-plugin`.

A clean feature branch at the published base passes with a no-changes message. At the published protected tip, Shore Guard compares with the newest earlier scanned first-parent commit. Without a match, check exits 0 with `outcome: "error"` and `data.verdict: "not-compared"`. Report that comparison was unavailable and follow the branch guidance. Different commits are compared with the remote base tip, including on the base branch. If exit 6 asks for a Git remote, get the user’s choice before setting `remote` in `.shore/guard.json`. Detached HEAD exits 7.
