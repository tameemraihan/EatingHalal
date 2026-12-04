import { defineConfig } from "@playwright/test";
const recordingSystemDemo = process.env.RECORD_SYSTEM_DEMO === "true";
const slowMotion = Number(
  process.env.RECORDING_SLOW_MO_MS || (recordingSystemDemo ? 800 : 250),
);
export default defineConfig({
  testDir: "./tests",
  outputDir: recordingSystemDemo
    ? "./test-results-recording"
    : "./test-results",
  timeout: 180_000,
  expect: { timeout: 120_000 },
  workers: 1,
  use: {
    channel: "chrome",
    launchOptions: { slowMo: slowMotion },
    baseURL: "http://127.0.0.1:8080",
    viewport: { width: 1280, height: 900 },
    video: {
      mode: recordingSystemDemo ? "on" : "retain-on-failure",
      size: { width: 1280, height: 900 },
    },
  },
  reporter: [["list"], ["html", { open: "never" }]],
});
