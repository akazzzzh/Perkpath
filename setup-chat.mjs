// Optional server-side chat model. Keep weights outside the static asset directory.
import { mkdir, rename } from "node:fs/promises";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { createHash } from "node:crypto";
const folder = new URL("./models/", import.meta.url);
await mkdir(folder, { recursive: true });
const file = new URL("chat.part", folder);
const url =
  "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf";
const expected =
  "b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897";
const digest = createHash("sha256");
console.log("Downloading Qwen3 1.7B Q4_K_M (1.11 GB)…");
const res = await fetch(url);
if (!res.ok) throw Error("Model download failed with HTTP " + res.status);
await pipeline(
  res.body,
  async function* (chunks) {
    for await (const chunk of chunks) {
      digest.update(chunk);
      yield chunk;
    }
  },
  createWriteStream(file),
);
if (digest.digest("hex") !== expected)
  throw Error("Model checksum mismatch. Download was not installed.");
await rename(file, new URL("chat.gguf", folder));
console.log("Model ready. Restart Perkpath to enable conversational replies.");
