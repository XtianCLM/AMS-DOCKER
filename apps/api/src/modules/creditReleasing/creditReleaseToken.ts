import { createHash, randomBytes } from "node:crypto";

export function generateCreditReleaseToken() {
  const token = randomBytes(32).toString("hex");

  return {
    token,
    tokenHash: hashCreditReleaseToken(token),
  };
}

export function hashCreditReleaseToken(token: string) {
  return createHash("sha256")
    .update(token)
    .digest("hex");
}