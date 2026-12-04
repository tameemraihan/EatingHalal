import { spawn } from "node:child_process";

export async function convertRecordingToMp4(source, destination) {
  const processHandle = spawn(
    "ffmpeg",
    [
      "-y",
      "-i",
      source,
      "-an",
      "-c:v",
      "libx264",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      destination,
    ],
    { stdio: "inherit" },
  );
  const exitCode = await new Promise((resolve, reject) => {
    processHandle.on("error", reject);
    processHandle.on("close", resolve);
  });
  if (exitCode !== 0)
    throw new Error(`FFmpeg conversion failed with exit code ${exitCode}.`);
}
