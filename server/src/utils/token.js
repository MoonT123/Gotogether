import { createHmac, timingSafeEqual } from "node:crypto";

// Minimal HS256 JSON Web Token implementation (RFC 7519) built on node:crypto.
const encode = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
const sign = (data, secret) => createHmac("sha256", secret).update(data).digest("base64url");

export function signToken(payload, secret, expiresInSeconds) {
  const iat = Math.floor(Date.now() / 1000);
  const head = encode({ alg: "HS256", typ: "JWT" });
  const body = encode({ ...payload, iat, exp: iat + expiresInSeconds });
  return `${head}.${body}.${sign(`${head}.${body}`, secret)}`;
}

/** Returns the payload, or null when the token is malformed, tampered with or expired. */
export function verifyToken(token, secret) {
  if (typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const [head, body, signature] = parts;
  const expected = Buffer.from(sign(`${head}.${body}`, secret));
  const received = Buffer.from(signature);
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) return null;
  try {
    if (JSON.parse(Buffer.from(head, "base64url").toString()).alg !== "HS256") return null;
    const payload = JSON.parse(Buffer.from(body, "base64url").toString());
    if (typeof payload.exp !== "number" || payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}
