// news-image-20261127 — "The World in a Day", Friday 27 November 2026.
//
// The entry is a one-page newspaper front page: 34 dated stories from 11
// regions, 16 hand-drawn scenes, a UTC timeline and a date-check audit. It
// was laid out in frontpage.html (kept beside this file) and rendered to
// entry.png with headless Chromium; every story is sourced twice in
// sources-20261127.md. The grader runs with no network, so this program does
// not draw anything at run time: it checks the baked image against the
// competition's gate limits and copies it to the output directory.
//
// Run it outside the grader with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Run it twice: the two outputs must be byte-identical (a copy always is).

import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Gate limits, from the kit's RULES.txt: a PNG or JPEG of at most 1 MiB and
// at most 1024 by 1024 pixels, whole file, nothing else read.
const MAX_BYTES = 1_048_576;
const MAX_SIDE = 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const here = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(here, "entry.png");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const targetPath = join(outDir, "entry.png");

function sha256Hex(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

// Read the width and height out of a PNG's IHDR chunk (bytes 16..24).
function pngDimensions(bytes: Buffer): { width: number; height: number } {
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("entry.png is not a PNG: bad signature");
  }
  if (bytes.toString("ascii", 12, 16) !== "IHDR") {
    throw new Error("entry.png is not a PNG: first chunk is not IHDR");
  }
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

const image = readFileSync(sourcePath);
const size = statSync(sourcePath).size;
if (size !== image.length || size > MAX_BYTES) {
  throw new Error(`entry.png is ${size} bytes, over the ${MAX_BYTES} byte cap`);
}
const { width, height } = pngDimensions(image);
if (width > MAX_SIDE || height > MAX_SIDE) {
  throw new Error(`entry.png is ${width}x${height}, over the ${MAX_SIDE}x${MAX_SIDE} cap`);
}

mkdirSync(outDir, { recursive: true });
copyFileSync(sourcePath, targetPath);

// Prove the copy is exact: read it back and compare hashes.
const written = readFileSync(targetPath);
if (!written.equals(image)) {
  throw new Error("copied entry.png does not match the source byte for byte");
}

console.log(`news-image-20261127: ${width}x${height} PNG, ${size} bytes`);
console.log(`sha256 ${sha256Hex(image)}`);
console.log(`wrote ${targetPath}`);
