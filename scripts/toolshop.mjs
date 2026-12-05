/* Manages the Toolshop application under test.

   Usage: node scripts/toolshop.mjs {fetch|up|reset|down}

     fetch  clone the upstream sources at the pinned tag into .toolshop/
     up     fetch, build, install PHP dependencies, start the stack, seed the database
     reset  drop and re-seed the database (clean data between runs)
     down   stop the stack and remove its volumes

   The version is pinned twice on purpose (tag and commit): the commit check fails loudly
   if the tag is ever moved upstream. */

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CLONE_DIR = join(ROOT, ".toolshop");
const COMPOSE_FILE = join(ROOT, "docker", "compose.yml");

const REPO_URL = "https://github.com/testsmith-io/practice-software-testing.git";
const TAG = "2.0"; // last upstream release published under the MIT license
const COMMIT = "fbe6d4165262001eccec0a39d08c3567fa154192";

const API_READY_URL = "http://localhost:8091/products";
const UI_READY_URL = "http://localhost:4200/";
const READY_TIMEOUT_MS = 240_000;

function capture(command, args) {
  return execFileSync(command, args, { encoding: "utf8" }).trim();
}

function compose(...args) {
  const result = spawnSync("docker", ["compose", "-f", COMPOSE_FILE, ...args], {
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error(`docker compose ${args.join(" ")} failed (exit ${String(result.status)}).`);
    process.exit(result.status ?? 1);
  }
}

function fetchSources() {
  if (!existsSync(CLONE_DIR)) {
    console.log(`Cloning Toolshop ${TAG} into ${CLONE_DIR} ...`);
    capture("git", ["clone", "--depth", "1", "--branch", TAG, REPO_URL, CLONE_DIR]);
  }
  const head = capture("git", ["-C", CLONE_DIR, "rev-parse", "HEAD"]);
  if (head !== COMMIT) {
    console.error(
      `Unexpected commit in ${CLONE_DIR}: ${head} (expected ${COMMIT}). Remove the folder.`,
    );
    process.exit(1);
  }
}

/* Drop and re-seed the database, then empty the application cache.
   The cache matters: Toolshop caches product listings in files under the cloned sources, which
   outlive `down --volumes`. Without clearing it, a freshly seeded database is shadowed by
   product and brand IDs from an earlier seed, and lookups by those IDs fail. */
function reset() {
  compose("exec", "-T", "laravel-api", "php", "artisan", "migrate:fresh", "--seed", "--force");
  compose("exec", "-T", "laravel-api", "php", "artisan", "cache:clear");
}

async function waitUntilReady(name, url) {
  const deadline = Date.now() + READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
      if (response.ok) {
        console.log(`${name} is ready.`);
        return;
      }
    } catch {
      // not up yet
    }
    await sleep(2000);
  }
  console.error(`${name} did not become ready within ${String(READY_TIMEOUT_MS / 1000)} s.`);
  process.exit(1);
}

/* Start everything, in the order the pieces depend on each other. */
async function up() {
  fetchSources(); // sources at the pinned tag and commit
  compose("build"); // PHP and nginx images, and the UI build
  compose("--profile", "setup", "run", "--rm", "composer"); // PHP libraries, once
  compose("up", "-d", "--wait"); // `--wait` blocks until every healthcheck passes
  reset(); // known data before the first test
  await waitUntilReady("Toolshop API", API_READY_URL); // the API itself answers
  await waitUntilReady("Toolshop UI", UI_READY_URL); // and so does the UI
}

function down() {
  // `--volumes` deletes the database, so the next start is clean; `--remove-orphans` removes
  // containers left by an earlier compose file.
  compose("down", "--volumes", "--remove-orphans");
}

const COMMANDS = {
  fetch: fetchSources,
  up,
  reset,
  down,
};

const command = process.argv[2];
const run = command ? COMMANDS[command] : undefined;
if (process.argv.length !== 3 || !run) {
  console.error("Usage: node scripts/toolshop.mjs {fetch|up|reset|down}");
  process.exit(1);
}
await run();
