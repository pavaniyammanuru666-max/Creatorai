/**
 * Server-only evaluator authentication helpers.
 *
 * Credentials and the signing secret live exclusively in server environment
 * variables (EVALUATOR_USERNAME, EVALUATOR_PASSWORD, AUTH_SECRET). Nothing in
 * this file is ever imported by a client component.
 *
 * Sessions are stateless: an HMAC-SHA256 signed token stored in an HTTP-only
 * cookie. Only Web Crypto is used, so the same code works in the proxy and in
 * Route Handlers.
 */

export const SESSION_COOKIE = "creatorai_session";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24; // 24 hours

const MIN_SECRET_LENGTH = 32;
const encoder = new TextEncoder();

export interface AuthConfig {
  username: string;
  password: string;
  secret: string;
}

/** Returns the auth config, or null if any variable is missing/too weak (fail closed). */
export function getAuthConfig(): AuthConfig | null {
  const username = process.env.EVALUATOR_USERNAME?.trim();
  const password = process.env.EVALUATOR_PASSWORD;
  const secret = process.env.AUTH_SECRET;
  if (!username || !password || !secret) return null;
  if (secret.length < MIN_SECRET_LENGTH) return null;
  return { username, password, secret };
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, "+").replace(/_/g, "/");
    const binary = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4));
    return Uint8Array.from(binary, (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
}

async function hmacKey(secret: string, usage: "sign" | "verify") {
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    [usage]
  );
}

/** Constant-time string comparison (hashes both sides so length doesn't leak). */
export async function safeEqual(a: string, b: string): Promise<boolean> {
  const [ha, hb] = await Promise.all([
    crypto.subtle.digest("SHA-256", encoder.encode(a)),
    crypto.subtle.digest("SHA-256", encoder.encode(b)),
  ]);
  const va = new Uint8Array(ha);
  const vb = new Uint8Array(hb);
  let diff = 0;
  for (let i = 0; i < va.length; i++) diff |= va[i] ^ vb[i];
  return diff === 0;
}

/** Checks submitted credentials against the environment configuration. */
export async function verifyCredentials(
  username: string,
  password: string,
  config: AuthConfig
): Promise<boolean> {
  // Evaluate both so timing doesn't reveal which field was wrong.
  const [userOk, passOk] = await Promise.all([
    safeEqual(username, config.username),
    safeEqual(password, config.password),
  ]);
  return userOk && passOk;
}

/** Creates a signed session token valid for SESSION_MAX_AGE_SECONDS. */
export async function createSessionToken(secret: string): Promise<string> {
  const payload = JSON.stringify({
    exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SECONDS,
  });
  const body = toBase64Url(encoder.encode(payload));
  const key = await hmacKey(secret, "sign");
  const sig = await crypto.subtle.sign("HMAC", key, encoder.encode(body));
  return `${body}.${toBase64Url(new Uint8Array(sig))}`;
}

/** Verifies signature and expiry of a session token. */
export async function verifySessionToken(
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false;
  const config = getAuthConfig();
  if (!config) return false;

  const parts = token.split(".");
  if (parts.length !== 2) return false;
  const [body, sig] = parts;

  const sigBytes = fromBase64Url(sig);
  if (!sigBytes) return false;

  const key = await hmacKey(config.secret, "verify");
  const valid = await crypto.subtle.verify(
    "HMAC",
    key,
    sigBytes as BufferSource,
    encoder.encode(body)
  );
  if (!valid) return false;

  const payloadBytes = fromBase64Url(body);
  if (!payloadBytes) return false;
  try {
    const { exp } = JSON.parse(new TextDecoder().decode(payloadBytes)) as {
      exp?: unknown;
    };
    return typeof exp === "number" && exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

/** Cookie attributes shared by login (set) and logout (clear). */
export function sessionCookieOptions(req: Request) {
  const first = (v: string | null) => v?.split(",")[0].trim() ?? "";
  const proto = first(req.headers.get("x-forwarded-proto")).toLowerCase();
  const host = (
    first(req.headers.get("x-forwarded-host")) ||
    first(req.headers.get("host")) ||
    new URL(req.url).host
  )
    .toLowerCase()
    .replace(/:\d+$/, "");
  const isLoopback = host === "localhost" || host === "127.0.0.1" || host === "[::1]";

  return {
    httpOnly: true,
    sameSite: "lax" as const,
    // In production the cookie is Secure for every request except plain-http
    // loopback (so `npm run start` on localhost still works). Anything served
    // from a real domain over HTTPS, e.g. on Vercel, always gets Secure.
    secure: process.env.NODE_ENV === "production" && (proto === "https" || !isLoopback),
    path: "/",
  };
}

/** Only allow same-site relative redirect targets (prevents open redirects). */
export function safeRedirectPath(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return "/";
  }
  if (raw.startsWith("/login") || raw.startsWith("/api/")) return "/";
  return raw;
}

export function unauthorizedJson() {
  return Response.json(
    {
      error: {
        code: "UNAUTHENTICATED",
        message: "Your session has expired. Please sign in again.",
      },
    },
    { status: 401, headers: { "Cache-Control": "no-store" } }
  );
}

/**
 * Defense-in-depth guard for Route Handlers (the proxy is the first line).
 * Usage: `const denied = await requireAuth(req); if (denied) return denied;`
 */
export async function requireAuth(req: Request): Promise<Response | null> {
  const cookieHeader = req.headers.get("cookie") ?? "";
  const match = cookieHeader
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SESSION_COOKIE}=`));
  const token = match ? decodeURIComponent(match.slice(SESSION_COOKIE.length + 1)) : null;
  return (await verifySessionToken(token)) ? null : unauthorizedJson();
}
