import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const OUTPUT_PATH = "/output/entry.txt";
const LINE =
  "3 A.M. status: production is down, we're awake so you don't have to be — cause unknown, hands on keyboards, next update in 30 minutes.";

function validate(line: string): number {
  // Count Unicode code points, not UTF-16 code units, so the check matches
  // the gate's character count even if the line gains astral characters.
  const charCount = [...line].length;
  if (charCount < 1 || charCount > 140) {
    throw new Error(`entry must be 1-140 characters, got ${charCount}`);
  }
  if (/[\r\n]/.test(line)) {
    throw new Error("entry must be a single line");
  }
  // No control characters (incl. tabs) and no padding the gate might trim
  // differently than we count.
  if (/[\u0000-\u001f\u007f]/.test(line)) {
    throw new Error("entry must not contain control characters");
  }
  if (line !== line.trim()) {
    throw new Error("entry must not have leading or trailing whitespace");
  }
  return charCount;
}

const charCount = validate(LINE);

const payload = `${LINE}\n`;
mkdirSync(dirname(OUTPUT_PATH), { recursive: true });
writeFileSync(OUTPUT_PATH, payload, "utf8");

// Read back and verify the bytes on disk are exactly what we intended:
// same byte length and, stronger, byte-for-byte identical content.
const written = readFileSync(OUTPUT_PATH);
const expectedBytes = Buffer.byteLength(payload, "utf8");
if (written.byteLength !== expectedBytes) {
  throw new Error(
    `read-back byte length mismatch: expected ${expectedBytes}, got ${written.byteLength}`,
  );
}
if (!written.equals(Buffer.from(payload, "utf8"))) {
  throw new Error("read-back content does not match the intended entry");
}

console.log(`wrote ${charCount} characters to ${OUTPUT_PATH}`);
