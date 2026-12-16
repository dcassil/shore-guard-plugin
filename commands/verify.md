Work on a branch other than the protected branch.

Commit and push the branch before running this command. Ask before pushing on the user’s behalf.
Invoke the completion-contract skill (`shore-guard:completion-contract`). Run `shore-guard verify --json` once in the foreground and wait for the final result. Compare `data.headSha` with `git rev-parse HEAD`. Interpret every exit using the skill's table.
If the full steps of that skill are not in your context, read ${CLAUDE_PLUGIN_ROOT}/skills/completion-contract/SKILL.md before doing anything else; do not proceed from this summary alone.
If `shore-guard` is not on PATH, run `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"` with the same arguments, or install it with `npm install -g github:dcassil/shore-guard-plugin`.

A clean feature branch at the published base passes the health gate with a no-changes message. At the published protected tip, Shore Guard compares with the newest earlier scanned first-parent commit. Without a match, the health gate reports “not compared” and verification exits 6. The other installed gates still run. A different HEAD is compared with the published base tip, including on the base branch. Resolve a remote-selection exit 6 with the user before editing `.shore/guard.json`. Detached HEAD exits 7.
