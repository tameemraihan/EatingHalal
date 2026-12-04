import { spawn } from "node:child_process";
import { copyFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const frontend = path.join(root, "frontend");
const results = path.join(frontend, "test-results-recording");
const publishedVideos = path.join(root, "docs/assets/videos");
const playwrightCli = path.join(
  frontend,
  "node_modules/@playwright/test/cli.js",
);

async function findVideos(directory) {
  const videos = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) videos.push(...(await findVideos(entryPath)));
    else if (entry.isFile() && entry.name.endsWith(".webm"))
      videos.push(entryPath);
  }
  return videos;
}

const child = spawn(
  process.execPath,
  [
    playwrightCli,
    "test",
    "tests/demo.spec.js",
    "--grep",
    "Search, assessment, personal CRUD and admin review",
  ],
  {
    cwd: frontend,
    stdio: "inherit",
    env: {
      ...process.env,
      RECORD_SYSTEM_DEMO: "true",
      RECORDING_SLOW_MO_MS: process.env.RECORDING_SLOW_MO_MS || "800",
    },
  },
);
const exitCode = await new Promise((resolve, reject) => {
  child.on("error", reject);
  child.on("close", resolve);
});
if (exitCode !== 0) throw new Error("The system use-case demo failed.");

const recordedVideos = await findVideos(results);
if (recordedVideos.length !== 1)
  throw new Error(
    `Expected one system demo video, found ${recordedVideos.length}.`,
  );
await mkdir(publishedVideos, { recursive: true });
await copyFile(
  recordedVideos[0],
  path.join(publishedVideos, "system-use-case-demo.webm"),
);
console.log("Saved docs/assets/videos/system-use-case-demo.webm");
