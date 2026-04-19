import { createHash, randomBytes } from "node:crypto";

export function generateEmailVerificationToken() {
  const rawToken = randomBytes(32).toString("hex");

  return {
    rawToken,
    tokenHash: hashVerificationToken(rawToken)
  };
}

export function hashVerificationToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}
