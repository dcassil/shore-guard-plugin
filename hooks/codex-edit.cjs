const { spawn, spawnSync } = require('node:child_process');
const { existsSync, readFileSync } = require('node:fs');
const { dirname, isAbsolute, join, relative, resolve, sep } = require('node:path');

const HOOK_BUDGET_MS = 45_000;
const MAX_SNAPSHOT_OUTPUT = 1024 * 1024;
const INCOMPLETE = 'Shore Guard could not check all edits this turn. Run the lint:guard script for the changed files before finishing.';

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

function runEditHook(event, { timeout = HOOK_BUDGET_MS, run = spawnSync } = {}) {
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
    input: JSON.stringify({
      paths: files,
      ...(typeof event.session_id === 'string' ? { session_id: event.session_id, hook_event_name: 'PostToolUse' } : {}),
    }),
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

function snapshotEnabled(root) {
  const config = JSON.parse(readFileSync(join(root, '.shore', 'guard.json'), 'utf8'));
  return config?.setupDecisions?.['on-save'] === 'accepted' && config?.lint?.tool !== 'custom'
    && existsSync(join(root, 'eslint.config.shore.mjs'));
}

function killSnapshot(child) {
  if (child.pid === undefined) return;
  // The CLI can leave a linter or package-manager child holding stdout open.
  try {
    process.kill(-child.pid, 'SIGKILL');
  } catch {
    child.kill('SIGKILL');
  }
}

function spawnSnapshot(executable, root, input, timeout) {
  return new Promise((resolveOutput) => {
    const child = spawn(executable, ['guards', 'edit', '--hook-snapshot'], {
      cwd: root,
      env: { ...process.env, SHORE_GUARD_CALLER: 'codex' },
      detached: true,
      stdio: ['pipe', 'pipe', 'ignore'],
    });
    const chunks = [];
    let size = 0;
    const abort = () => {
      clearTimeout(timer);
      killSnapshot(child);
      child.stdin.destroy();
      child.stdout.destroy();
      resolveOutput(undefined);
    };
    const timer = setTimeout(abort, timeout);
    child.once('error', abort);
    child.stdin.on('error', abort);
    child.stdout.on('error', abort);
    child.stdout.on('data', (chunk) => {
      size += chunk.length;
      if (size > MAX_SNAPSHOT_OUTPUT) abort();
      else chunks.push(chunk);
    });
    child.once('close', (code) => {
      clearTimeout(timer);
      resolveOutput(code === 0 ? Buffer.concat(chunks).toString('utf8') : undefined);
    });
    child.stdin.end(input);
  });
}

function snapshotFallback(event) {
  if (event.hook_event_name !== 'Stop') return;
  return JSON.stringify(event.stop_hook_active === true ? { systemMessage: INCOMPLETE } : { decision: 'block', reason: INCOMPLETE });
}

function snapshotResult(event, stdout) {
  if (stdout === undefined) return snapshotFallback(event);
  if (stdout === '') return;
  const output = JSON.parse(stdout);
  if (!output || typeof output !== 'object' || Array.isArray(output)) return snapshotFallback(event);
  if (event.hook_event_name === 'PostToolUse') {
    const context = output.hookSpecificOutput?.additionalContext;
    return output.hookSpecificOutput?.hookEventName === 'PostToolUse' && typeof context === 'string' && context !== ''
      ? JSON.stringify(feedback(context)) : undefined;
  }
  if (event.hook_event_name === 'Stop' && event.stop_hook_active === true && output.decision === 'block') return snapshotFallback(event);
  return stdout;
}

async function runSnapshotHook(event, input, timeout = HOOK_BUDGET_MS) {
  const cwd = typeof event.cwd === 'string' && isAbsolute(event.cwd) ? event.cwd : process.cwd();
  const root = guardRoot(cwd);
  if (!root) return;
  try {
    if (!snapshotEnabled(root)) return;
    const executable = join(root, 'node_modules', '.bin', 'shore-guard');
    return snapshotResult(event, await spawnSnapshot(executable, root, input, timeout));
  } catch {
    return snapshotFallback(event);
  }
}

module.exports = { patchedFiles, runEditHook, runSnapshotHook };

async function main() {
  const input = readFileSync(0, 'utf8');
  const event = JSON.parse(input);
  if (event?.hook_event_name === 'SessionStart' || event?.hook_event_name === 'Stop'
    || (event?.hook_event_name === 'PostToolUse' && event.tool_name === 'Bash')) {
    const stdout = await runSnapshotHook(event, input);
    if (stdout) process.stdout.write(stdout);
    return;
  }
  const output = runEditHook(event);
  if (output) process.stdout.write(JSON.stringify(output) + '\n');
}

if (require.main === module) void main();
