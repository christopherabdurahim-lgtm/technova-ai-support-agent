import { randomBytes, randomInt } from "node:crypto";

/** Human-friendly, non-sequential order number, e.g. NR-26K4-7QXM2. */
export function generateOrderNumber(date = new Date()) {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const pick = (n: number) => Array.from({ length: n }, () => alphabet[randomInt(alphabet.length)]).join("");
  const yy = String(date.getFullYear()).slice(-2);
  const month = "ABCDEFGHJKLM"[date.getMonth()];
  return `NR-${yy}${month}${pick(1)}-${pick(5)}`;
}

export function generateToken(bytes = 24) {
  return randomBytes(bytes).toString("base64url");
}
