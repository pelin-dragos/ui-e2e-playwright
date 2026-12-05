// Runs the visual tests inside the official Playwright container, the only place baselines are made.
//   node scripts/visual.mjs            compare with the stored baselines
//   node scripts/visual.mjs update     replace the baselines (then look at the pictures)
//
// The image tag must match the version of @playwright/test in package.json.

import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const version = JSON.parse(readFileSync("package.json", "utf8")).devDependencies[
  "@playwright/test"
];
const image = `mcr.microsoft.com/playwright:v${version}-noble`;
const update = process.argv[2] === "update";

const inside = [
  "npm ci --ignore-scripts --no-audit --no-fund",
  `npx playwright test --project=visual${update ? " --update-snapshots" : ""}`,
].join(" && ");

const result = spawnSync(
  "docker",
  [
    "run",
    "--rm",
    "--ipc=host",
    // The application runs on the host; the container reaches it by this name.
    "--add-host=host.docker.internal:host-gateway",
    "-e",
    "VISUAL_HOST=host.docker.internal",
    // Playwright is told where the application is; it is the same ports as on the host.
    "-e",
    "TOOLSHOP_UI_URL=http://localhost:4200",
    "-v",
    `${process.cwd()}:/work`,
    // Keep the container's own dependencies apart from the host's.
    "-v",
    "/work/node_modules",
    "-w",
    "/work",
    image,
    "bash",
    "-c",
    inside,
  ],
  { stdio: "inherit" },
);
process.exit(result.status ?? 1);
