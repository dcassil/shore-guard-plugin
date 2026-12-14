Run `shore-guard doctor --json`. Interpret the CommandResult envelope and exit code using the `completion-contract` skill (`shore-guard:completion-contract`) table. Do not bypass the CLI.
If `shore-guard` is not on PATH, run `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"` with the same arguments, or install it with `npm install -g github:dcassil/shore-guard-plugin`.

Report the selected Git remote and base branch and why each was selected. When the command asks for a remote (exit 6), ask the user which remote carries the base. A saved Shore Sight connection ID identifies the repository in Shore Sight independently of the Git remote.

If doctor warns that HEAD is absent from the remote, push the branch before running check or verify.
