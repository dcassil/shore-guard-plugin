# Shore Guard

Shore Guard provides a standalone repository-health CLI and a Claude Code plugin.
This artifact was built from monorepo commit `eac3273f2dc1d4521dbfc88c5b1b3bd60c9df5e2` (version `0.13.0`).

## Getting started

Run `npx shore-guard setup`. In Claude Code, open the project and run
`/shore-guard:init`. The agent investigates the repository, recommends an architecture,
and shows one approval list for the repository tooling. On approval it installs the rule
engines, generated rule files and baselines, a commit hook, and a CI workflow in the
working tree. You choose where that happens: a new `shore-guard/setup`
worktree branch (recommended; pushed, with a pull request opened when the GitHub CLI is
signed in) or the current branch.

## Install

Requires Node.js 22 or newer. Add this repository as a marketplace and install the plugin:

```sh
claude plugin marketplace add dcassil/shore-guard-plugin
claude plugin install shore-guard@shore-guard
```

For Codex on macOS or Linux, run `npx shore-guard setup --agents codex`.
Review and trust the Shore Guard edit, after-command and turn-end hooks with /hooks in Codex. In the repository,
run `shore-guard init --plan` and `shore-guard init`. For an existing project,
run `shore-guard discover --json` to choose a blueprint or proposal. Preview
with `shore-guard guards plan --blueprint <id>` or `--source <file>`, then use
the same source with `shore-guard guards apply` and accept `agent-instructions`.
Commit normally and never bypass the commit hook. Before finishing, commit, push, then run `npx --no-install shore-guard verify` in the foreground and wait for it to finish.

If the repository uses a casing variant of `AGENTS.md`, setup preserves that
name. On case-sensitive systems, configure `project_doc_fallback_filenames`
in Codex to include the exact filename. In an existing guard setup, run
`shore-guard guards apply --accept agent-instructions` to add guidance or
`shore-guard guards apply --decline agent-instructions` to remove it.

| Agent | Edit feedback | Commit gate | Check and verify |
| --- | --- | --- | --- |
| Claude Code | After Edit, Write and MultiEdit, and at turn end with on-save enabled | Automatic with the active Git hook | Instruction-driven through the completion skill and slash commands |
| Codex | After apply_patch and at turn end with trusted hooks and on-save enabled | Automatic with the active Git hook | Instruction-driven through AGENTS.md and CLI help |
| Any other agent | Instruction-driven through lint:guard when it reads the guidance. Otherwise run the script manually | Automatic with the active Git hook | Instruction-driven when it reads the guidance. Otherwise run the CLI manually |

Claude Code supports the bundled hooks, skills and slash commands. The native
Codex hooks use the repository's pinned CLI and lint configuration. Turn-end
lint checks persisted changes, including shell edits. If turn-end lint is
unavailable or its hook is untrusted, run the repository's `lint:guard` script
for the changed files. To change the Codex hooks, run `shore-guard agents install codex`
or `shore-guard agents uninstall codex`. It uses `$CODEX_HOME` or `~/.codex`.
After upgrading an existing setup that accepted on-save, re-run `shore-guard guards apply`
to install the new hooks.

Inside Claude Code, the `shore-guard` command is then available in the agent's shell
with no further steps because the plugin's `bin/` directory is on PATH:

```sh
shore-guard login
shore-guard init
shore-guard status --json
```

`shore-guard login` opens a browser for account approval and stores the resulting
credential without printing it.

For terminals and CI, install from GitHub or run the CLI directly:

```sh
npm install -g github:dcassil/shore-guard-plugin   # or: npx github:dcassil/shore-guard-plugin status --json
```

The same CLI is published to npm: `npm install -g shore-guard`.

## Local and CI rule enforcement

The installed pre-commit hook runs:

```sh
npx --no-install shore-guard guards enforce --staged
```

Shore Guard runs resolved ESLint boundary rules with `eslint-plugin-boundaries` and
the TypeScript import resolver. Relative, aliased, and type-only imports are
checked after resolution. On-save checks use `shore-guard guards edit <path>`
with the same uncached rules. Setup captures existing violations in an ESLint
baseline after checking for missing or unsupported resolution inputs.

The generated CI workflow runs `shore-guard guards enforce --all`. On pull requests it
also passes `--baseline-ref <base-sha>` so baseline growth is rejected. Enforcement
checks the generated ESLint boundary rules and TypeScript configuration.
Staged mode checks staged JavaScript and TypeScript files, while all-files mode checks
all tracked JavaScript and TypeScript files. It is local: it needs no Shore login,
`SHORE_API_KEY`, clean working tree, or remote service. Exit 0 passes, exit 1 reports
rule findings, and exit 2 reports configuration or internal errors.

## Agent completion verification

`shore-guard verify --json` is separate from the commit hook and CI workflow. It requires
a clean working tree and Shore authentication from `shore-guard login` or
`SHORE_API_KEY`. It resolves the exact base and HEAD commits, checks Shore's remote
health comparison, runs configured gates including the same all-files rule enforcement,
and writes the full receipt to disk.

Run `shore-guard verify --json` once in the foreground and wait for the final result.
`verify --json` prints a summary with the candidate SHA and the path and SHA-256 of the full receipt. Use `verify --json --full-receipt` for the schema-v1 receipt on stdout.

The bundled completion-contract skill permits an agent to claim completion only when
verify exits 0 and `data.headSha` exactly matches current HEAD. Exit 1
means findings; 2 means configuration or internal error; 3 authentication error; 4
remote unavailable; 5 quota exceeded; and 7 unsafe git state. None of the nonzero
outcomes permits completion.

## Distribution model

The executable at `bin/shore-guard` is bundled with its JavaScript dependencies
and runs without pnpm, tsx, node_modules, or a source checkout. Version 1 is CLI-only:
there is no MCP server because the integration contract is deliberately the CLI exit
codes and JSON envelope. MCP can be revisited for channels other than Claude Code.

This tree is generated by the private monorepo release pipeline and is not edited by hand.
