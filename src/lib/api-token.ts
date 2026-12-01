import "server-only";
import { createHash, randomBytes } from "node:crypto";

const PREFIX = "gst_";

/** Nova chave pessoal: "gst_" + 32 caracteres aleatórios (192 bits). */
export function generateToken() {
  const token = PREFIX + randomBytes(24).toString("base64url");
  return { token, prefix: token.slice(0, PREFIX.length + 6), hash: hashToken(token) };
}

/** Só o hash fica no banco. */
export const hashToken = (token: string) => createHash("sha256").update(token.trim()).digest("hex");
