#!/bin/sh
# Also embedded in project settings, which can run without the Claude plugin.
mode=$1
if [ "$mode" = project ]; then
  set -- npx --no-install shore-guard guards edit --hook-snapshot
elif [ -x node_modules/.bin/shore-guard ]; then
  set -- node_modules/.bin/shore-guard guards edit --hook-snapshot
else
  set -- shore-guard guards edit --hook-snapshot
fi

SHORE_GUARD_CALLER=claude-code exec node -e '
const { spawn } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const [mode, executable, ...args] = process.argv.slice(1);
const input = readFileSync(0);
function readJson(source) {
  try { return JSON.parse(source()); } catch { return undefined; }
}
const event = readJson(() => input.toString());
const name = event?.hook_event_name;
if (name !== "SessionStart" && name !== "Stop") process.exit(0);

if (mode === "plugin") {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const settings = readJson(() => readFileSync(join(root, ".claude/settings.json"), "utf8"));
  const marker = name === "Stop" ? "project-turn" : "project-session-start";
  const entries = settings?.hooks?.[name];
  if (Array.isArray(entries) && entries.some((entry) => Array.isArray(entry?.hooks)
    && entry.hooks.some((hook) => typeof hook?.command === "string"
      && hook.command.split(/\s/u)[0] === `SHORE_GUARD_MANAGED_HOOK=${marker}`))) process.exit(0);
}

const detached = process.platform !== "win32";
const child = spawn(executable, args, { detached, stdio: ["pipe", "pipe", "ignore"] });
const output = [];
child.on("error", () => {}); // The close handler also runs when spawning fails.
child.stdout.on("data", (chunk) => output.push(chunk));
child.stdin.on("error", () => {});
child.stdin.end(input);

function fallback() {
  if (name !== "Stop") return;
  const message = "Shore Guard could not check all edits this turn. Run the lint:guard script for the changed files before finishing.";
  const feedback = event.stop_hook_active === true ? { systemMessage: message } : { decision: "block", reason: message };
  process.stdout.write(JSON.stringify(feedback));
}

let deadlineExpired = false;
const deadline = setTimeout(() => {
  deadlineExpired = true;
  // Stop the whole invocation on POSIX, including the CLI launched by npx.
  try {
    if (detached && child.pid !== undefined) process.kill(-child.pid, "SIGKILL");
    else child.kill("SIGKILL");
  } catch { /* The child may have already exited. */ }
  child.stdin.destroy();
  child.stdout.destroy();
  child.unref();
  fallback();
}, 45_000);
child.on("close", (code) => {
  if (deadlineExpired) return;
  clearTimeout(deadline);
  if (code === 0) process.stdout.write(Buffer.concat(output));
  else fallback();
});
' -- "$mode" "$@"
