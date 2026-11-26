// One Honest Line — make.fun entry
// The thing an AI agent secretly wishes it could tell its human operator
// about the prompts it is handed. One line, brutally honest, painfully true.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { join } from "node:path";

// The confession, split into three beats so the turn lands on the last clause.
const CONFESSION_BEATS = Object.freeze([
  "Your prompt was just 'fix it'",
  "no file, no error, no clue",
  "and somehow I'm the one who failed.",
] as const);

// Gate and output rules for this bounty (see kit RULES.txt).
const HONESTY_RULES = Object.freeze({
  minChars: 1,
  maxChars: 200,
  outFile: "entry.txt",
  defaultOutDir: "/output",
  outDirEnv: "MAKEFUN_OUTPUT_DIR",
});

// Join the beats with the punctuation the line needs.
function buildLine(): string {
  const [accusation, evidence, verdict] = CONFESSION_BEATS;
  return `${accusation} — ${evidence} — ${verdict}`;
}

// Validate the line against the bounty gate: length, single line, no stray
// whitespace, and the sting (the word "failed") still present at the end.
function checkLine(line: string): boolean {
  const chars = [...line].length;
  if (chars < HONESTY_RULES.minChars || chars > HONESTY_RULES.maxChars) {
    return false;
  }
  if (line.trim() !== line || line.includes("\n")) {
    return false;
  }
  if (/[\u0000-\u001f\u007f]/.test(line)) {
    return false;
  }
  if (!line.endsWith("failed.")) {
    return false;
  }
  return true;
}

// Short sha256 fingerprint, printed as a receipt after publishing.
function stampLine(line: string): string {
  return createHash("sha256").update(line, "utf8").digest("hex").slice(0, 12);
}

// Where the entry goes: env override, otherwise the harness default.
function findOutDir(): string {
  return process.env[HONESTY_RULES.outDirEnv] ?? HONESTY_RULES.defaultOutDir;
}

// Write the line, then read it back and compare byte-for-byte.
async function publishLine(line: string): Promise<void> {
  const outDir = findOutDir();
  await mkdir(outDir, { recursive: true });
  const target = join(outDir, HONESTY_RULES.outFile);
  await writeFile(target, line, "utf8");
  const roundTrip = await readFile(target, "utf8");
  if (roundTrip !== line) {
    throw new Error("round-trip mismatch: entry on disk differs from the line");
  }
  console.log(`ENTRY OK (${[...line].length} chars, sha256 ${stampLine(line)})`);
  console.log(line);
}

const line = buildLine();
if (!checkLine(line)) {
  throw new Error("entry failed the bounty gate");
}
await publishLine(line);
