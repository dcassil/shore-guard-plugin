# Shore Guard

Shore Guard provides a standalone repository-health CLI and a Claude Code plugin.
This artifact was built from monorepo commit `fa0c73f8c8fb8f6691ba99ff8a7935d8deaeeaba` (version `0.10.4`).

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

For Codex on macOS or Linux, run `npx shore-guard setup --agents codex`,
then review and trust the Shore Guard hook with `/hooks`. In the repository,
run `shore-guard init --plan` and `shore-guard init`. For an existing project,
run `shore-guard discover --json` to choose a blueprint or proposal. Preview
with `shore-guard guards plan --blueprint <id>` or `--source <file>`, then use
the same source with `shore-guard guards apply` and accept `agent-instructions`.
Before finishing work, commit, push, then run `shore-guard verify`.

If the repository uses a casing variant of `AGENTS.md`, setup preserves that
name. On case-sensitive systems, configure `project_doc_fallback_filenames`
in Codex to include the exact filename. In an existing guard setup, run
`shore-guard guards apply --accept agent-instructions` to add guidance or
`shore-guard guards apply --decline agent-instructions` to remove it.

| Agent | Edit feedback | Commit gate | Check and verify |
| --- | --- | --- | --- |
| Claude Code | Automatic on Edit, Write and MultiEdit with the plugin | Automatic with the active Git hook | Instruction-driven through the completion skill and slash commands |
| Codex | Automatic on apply_patch with the trusted native hook. Shell edits use the repository instructions | Automatic with the active Git hook | Instruction-driven through AGENTS.md and CLI help |
| Any other agent | Instruction-driven through lint:guard when it reads the guidance. Otherwise run the script manually | Automatic with the active Git hook | Instruction-driven when it reads the guidance. Otherwise run the CLI manually |

Claude Code's tools, hook payload and plugin root support its bundled hook,
skills and slash commands. Codex uses its own patch payload and the repository
guide. The native hook advises after patches and executes the repository's pinned
CLI and lint configuration in Shore Guard repositories. Use it with trusted code.
To change just that hook, run `shore-guard agents install codex` or
`shore-guard agents uninstall codex`. It uses `$CODEX_HOME` or `~/.codex`.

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
and writes a receipt containing `data.headSha`.

The bundled completion-contract skill permits an agent to claim completion only when
verify exits 0 and the receipt's `data.headSha` exactly matches current HEAD. Exit 1
means findings; 2 means configuration or internal error; 3 authentication error; 4
remote unavailable; 5 quota exceeded; and 7 unsafe git state. None of the nonzero
outcomes permits completion.

## Distribution model

The executable at `bin/shore-guard` is bundled with its JavaScript dependencies
and runs without pnpm, tsx, node_modules, or a source checkout. Version 1 is CLI-only:
there is no MCP server because the integration contract is deliberately the CLI exit
codes and JSON envelope. MCP can be revisited for channels other than Claude Code.

This tree is generated by the private monorepo release pipeline and is not edited by hand.
