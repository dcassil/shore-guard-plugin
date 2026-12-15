---
name: doctor
description: Diagnose setup through the Shore Guard CLI.
---
Run `shore-guard doctor --json`. Read the CommandResult envelope and apply the `completion-contract` skill (`shore-guard:completion-contract`) exit-code table. If required data is not exposed, extend the CLI rather than bypassing it.
If `shore-guard` is not on PATH, run `node "${CLAUDE_PLUGIN_ROOT}/bin/shore-guard"` with the same arguments, or install it with `npm install -g github:dcassil/shore-guard-plugin`.

Report the selected Git remote and base branch and why each was selected. When the command asks for a remote (exit 6), ask the user which remote carries the base. A saved Shore Sight connection ID identifies the repository in Shore Sight independently of the Git remote.

If doctor warns that HEAD is absent from the remote, tell the user to push the branch before running check or verify.

For drift in `.shore/guard.json`, show the diff and ask whether the user wants to accept the current config. With explicit approval, run `shore-guard doctor --accept-config --json` and then `shore-guard doctor --json`. The acceptance applies only to the config fingerprint. Use the same flow for previously saved report consent that caused config drift.
