import { execFile } from "child_process";
import fs from "fs";
import path from "path";
import ffmpegPath from "ffmpeg-static"; // bundled ffmpeg, nothing to install separately

export const VIDEO_EXT = [".mp4", ".mov", ".mkv", ".webm", ".avi"];
export const FRAME_EVERY = Number(process.env.FRAME_EVERY || 5); // one frame every N seconds

const run = (args) =>
  new Promise((resolve, reject) =>
    execFile(
      ffmpegPath,
      ["-v", "error", ...args],
      { encoding: "buffer", maxBuffer: 1024 ** 3 },
      (err, out, errOut) =>
        err
          ? reject(
              new Error(errOut.toString().trim().slice(-300) || err.message),
            )
          : resolve(out),
    ),
  );

// Video -> small JPG frames. Frame number i is at second i * FRAME_EVERY.
export async function extractFrames(videoFile, outDir) {
  fs.rmSync(outDir, { recursive: true, force: true });
  fs.mkdirSync(outDir, { recursive: true });
  await run([
    "-i",
    videoFile,
    "-vf",
    `fps=1/${FRAME_EVERY},scale=512:-2`,
    "-q:v",
    "4",
    path.join(outDir, "f_%05d.jpg"),
  ]);
  return fs
    .readdirSync(outDir)
    .sort()
    .map((file, i) => ({ file, time: i * FRAME_EVERY }));
}

// Video -> mono 16 kHz audio samples (the format Whisper expects).
export async function extractAudio(videoFile) {
  const buf = await run([
    "-i",
    videoFile,
    "-vn",
    "-ac",
    "1",
    "-ar",
    "16000",
    "-f",
    "f32le",
    "pipe:1",
  ]);
  return new Float32Array(
    buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength),
  );
}

// Whisper returns short timestamped phrases; join them into chunks of about 500 characters.
export function speechChunks(chunks, size = 500) {
  const out = [];
  let cur = null;
  for (const c of chunks) {
    if (!cur) cur = { time: Math.floor(c.timestamp?.[0] ?? 0), text: "" };
    cur.text += c.text;
    if (cur.text.length > size) {
      out.push(cur);
      cur = null;
    }
  }
  if (cur && cur.text.trim()) out.push(cur);
  return out.map((c) => ({ ...c, text: c.text.trim() }));
}
