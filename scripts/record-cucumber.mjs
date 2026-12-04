import { chromium } from "../frontend/node_modules/playwright/index.mjs";
import { spawn } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { convertRecordingToMp4 } from "./recording-utils.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const videos = path.join(root, "docs/assets/videos");
const backendTarget = path.join(root, "backend/target");
const slowMotion = Number(process.env.RECORDING_SLOW_MO_MS || 800);
const framePause = Number(process.env.RECORDING_PAUSE_MS || 4000);

await mkdir(videos, { recursive: true });
await mkdir(backendTarget, { recursive: true });
const browser = await chromium.launch({ channel: "chrome", slowMo: slowMotion });
const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  recordVideo: {
    dir: path.join(backendTarget, "cucumber-recording"),
    size: { width: 1280, height: 900 },
  },
});
const page = await context.newPage();
await page.setContent(
  '<html><head><style>body{background:#14251d;color:#dbe8dc;font:15px/1.45 monospace;margin:28px}h1{font:600 25px system-ui}p{color:#b8cdbd}pre{white-space:pre-wrap;overflow-wrap:anywhere}#status{color:#dbedab}</style></head><body><h1>EatingHalal · Cucumber running against real PostgreSQL</h1><p>Live Maven output from the complete use-case acceptance suite.</p><p id="status">Starting test process…</p><pre id="output"></pre></body></html>',
);
await page.waitForTimeout(framePause);

const args = ["-B", "-ntp"];
if (process.env.MAVEN_REPOSITORY)
  args.push("-Dmaven.repo.local=" + process.env.MAVEN_REPOSITORY);
args.push("test");
const processHandle = spawn(process.env.MAVEN_COMMAND || "./mvnw", args, {
  cwd: path.join(root, "backend"),
});
let output = "";
for (const stream of [processHandle.stdout, processHandle.stderr])
  stream.on("data", (chunk) => {
    output += chunk.toString();
  });
const timer = setInterval(
  () =>
    page
      .evaluate((text) => {
        document.querySelector("#output").textContent = text;
        window.scrollTo(0, document.body.scrollHeight);
      }, output.slice(-9000))
      .catch(() => {}),
  1000,
);
const exitCode = await new Promise((resolve, reject) => {
  processHandle.on("error", reject);
  processHandle.on("close", resolve);
});
clearInterval(timer);
await page.evaluate(
  ({ text, code }) => {
    document.querySelector("#output").textContent = text;
    document.querySelector("#status").textContent =
      "Maven exited with code " + code + ".";
    window.scrollTo(0, document.body.scrollHeight);
  },
  { text: output.slice(-9000), code: exitCode },
);
await page.waitForTimeout(framePause + 1000);
await page.screenshot({
  path: path.join(backendTarget, "cucumber-results.png"),
  fullPage: true,
});
const video = page.video();
await context.close();
const recordedVideo = path.join(backendTarget, "cucumber-tests.webm");
await video.saveAs(recordedVideo);
await browser.close();
await writeFile(path.join(backendTarget, "cucumber-output.txt"), output);
if (exitCode !== 0)
  throw new Error("Cucumber failed; the recording is not passing evidence.");
await convertRecordingToMp4(
  recordedVideo,
  path.join(videos, "cucumber-tests.mp4"),
);
console.log("Saved docs/assets/videos/cucumber-tests.mp4");
