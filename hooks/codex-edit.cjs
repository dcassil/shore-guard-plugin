const { spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const { dirname, isAbsolute, join, relative, resolve, sep } = require('node:path');

function patchedFiles(patch, cwd, root) {
  const files = new Set();
  for (const match of patch.matchAll(/^\*\*\* (?:Add File: |Update File: |Delete File: |Move to: )(.+)\r?$/gm)) {
    const file = relative(root, resolve(cwd, match[1]));
    if (file && file !== '..' && !file.startsWith('..' + sep) && !isAbsolute(file)) {
      files.add(file);
    }
  }
  return [...files];
}

function guardRoot(cwd) {
  let dir = cwd;
  while (true) {
    if (existsSync(join(dir, '.shore', 'guard.json'))) return dir;
    const parent = dirname(dir);
    if (parent === dir || existsSync(join(dir, '.git'))) return undefined;
    dir = parent;
  }
}

function runEditHook(event, { timeout = 45_000, run = spawnSync } = {}) {
  if (event?.tool_name !== 'apply_patch' || typeof event.cwd !== 'string' || !isAbsolute(event.cwd)) return;
  const patch = event.tool_input?.command;
  if (typeof patch !== 'string') return;
  const root = guardRoot(event.cwd);
  if (!root) return;
  const config = JSON.parse(readFileSync(join(root, '.shore', 'guard.json'), 'utf8'));
  if (config?.setupDecisions?.['on-save'] === 'declined') return;
  if (config?.lint?.tool !== 'eslint' && !existsSync(join(root, 'eslint.config.shore.mjs'))) return;
  const files = patchedFiles(patch, event.cwd, root);
  if (!files.length) return;
  const executable = join(root, 'node_modules', '.bin', 'shore-guard');
  if (!existsSync(executable)) return feedback('Shore Guard edit feedback needs the repository dependencies. Install them and run the lint:guard script.');
  const result = run(executable, ['guards', 'edit'], {
    cwd: root,
    env: { ...process.env, SHORE_GUARD_CALLER: 'codex' },
    input: JSON.stringify({ paths: files }),
    encoding: 'utf8',
    timeout,
    killSignal: 'SIGKILL',
  });
  if (result.status === 0) return;
  if (result.error?.code === 'ETIMEDOUT') {
    return feedback('Shore Guard edit feedback timed out. Run the lint:guard script for the changed files.');
  }
  return feedback([result.stdout, result.stderr, result.error?.message].filter(Boolean).join('\n').trim()
    || 'Shore Guard edit feedback failed. Run the lint:guard script for the changed files.');
}

function feedback(additionalContext) {
  return { hookSpecificOutput: { hookEventName: 'PostToolUse', additionalContext } };
}

module.exports = { patchedFiles, runEditHook };

if (require.main === module) {
  const output = runEditHook(JSON.parse(readFileSync(0, 'utf8')));
  if (output) process.stdout.write(JSON.stringify(output) + '\n');
}
