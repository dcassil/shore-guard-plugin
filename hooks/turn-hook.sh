#!/bin/sh
# Also embedded in project settings, which can run without the Claude plugin.
mode=$1

SHORE_GUARD_CALLER=claude-code exec node -e '
const { spawn } = require("node:child_process");
const { readFileSync } = require("node:fs");
const { join } = require("node:path");
const [mode] = process.argv.slice(1);
const input = readFileSync(0);
function readJson(source) {
  try { return JSON.parse(source()); } catch { return undefined; }
}
const event = readJson(() => input.toString());
const name = event?.hook_event_name;
const shell = event?.tool_name === "Bash" && (name === "PostToolUse" || name === "PostToolUseFailure");
if (name !== "SessionStart" && name !== "Stop" && !shell) process.exit(0);

if (mode === "plugin") {
  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const settings = readJson(() => readFileSync(join(root, ".claude/settings.json"), "utf8"));
  const marker = name === "Stop" ? "project-turn" : name === "SessionStart" ? "project-session-start"
    : name === "PostToolUse" ? "project-after-command" : "project-after-command-failure";
  const entries = settings?.hooks?.[name];
  if (Array.isArray(entries) && entries.some((entry) => Array.isArray(entry?.hooks)
    && entry.hooks.some((hook) => typeof hook?.command === "string"
      && hook.command.split(/\s/u)[0] === `SHORE_GUARD_MANAGED_HOOK=${marker}`))) process.exit(0);
}

const { existsSync } = require("node:fs");
const local = join(process.env.CLAUDE_PROJECT_DIR || process.cwd(), "node_modules", ".bin", "shore-guard");
const args = ["guards", "edit", "--hook-snapshot"];
let executable = existsSync(local) ? local : "shore-guard";
if (mode === "project" && !shell) {
  executable = "npx";
  args.unshift("--no-install", "shore-guard");
}
const detached = process.platform !== "win32";
const child = spawn(executable, args, { detached, stdio: ["pipe", "pipe", "ignore"] });
const output = [];
child.on("error", () => {}); // The close handler also runs when spawning fails.
let size = 0;
child.stdout.on("data", (chunk) => {
  size += chunk.length;
  if (size <= 1024 * 1024) output.push(chunk);
  else abort();
});
child.stdin.on("error", () => {});
child.stdin.end(input);

function fallback() {
  if (name !== "Stop") return;
  const message = "Shore Guard could not check all edits this turn. Run the lint:guard script for the changed files before finishing.";
  const feedback = event.stop_hook_active === true ? { systemMessage: message } : { decision: "block", reason: message };
  process.stdout.write(JSON.stringify(feedback));
}

let deadlineExpired = false;
const deadline = setTimeout(abort, 45_000);
function abort() {
  clearTimeout(deadline);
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
}
child.on("close", (code) => {
  if (deadlineExpired) return;
  clearTimeout(deadline);
  if (code !== 0) { fallback(); return; }
  const stdout = Buffer.concat(output);
  if (!shell) { process.stdout.write(stdout); return; }
  const feedback = readJson(() => stdout.toString())?.hookSpecificOutput;
  if (feedback?.hookEventName === name && typeof feedback.additionalContext === "string" && feedback.additionalContext !== "") {
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: name, additionalContext: feedback.additionalContext } }));
  }
});
' -- "$mode"
