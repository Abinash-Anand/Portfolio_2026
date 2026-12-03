import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

export const randomToken = () => randomBytes(32).toString("hex");
export const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
export const hmac = (key: string, value: string) => createHmac("sha256", key).update(value).digest("hex");
export const sixDigitCode = () => String(randomInt(0, 1_000_000)).padStart(6, "0");

/** Constant-time comparison of two strings of any length (compares fixed-size digests). */
export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}
