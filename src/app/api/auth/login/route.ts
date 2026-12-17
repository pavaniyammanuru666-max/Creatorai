import { NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE_SECONDS,
  createSessionToken,
  getAuthConfig,
  sessionCookieOptions,
  verifyCredentials,
} from "@/lib/auth";

export const runtime = "nodejs";

const NO_STORE = { "Cache-Control": "no-store" };
const MAX_FIELD_LENGTH = 256;

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: NO_STORE }
  );
}

export async function POST(req: Request) {
  const config = getAuthConfig();
  if (!config) {
    console.error(
      "[auth] EVALUATOR_USERNAME, EVALUATOR_PASSWORD and AUTH_SECRET (min 32 chars) must be set."
    );
    return errorResponse(
      "AUTH_NOT_CONFIGURED",
      "Login is not configured on the server. Please contact the project owner.",
      503
    );
  }

  let body: { username?: unknown; password?: unknown };
  try {
    body = (await req.json()) as { username?: unknown; password?: unknown };
  } catch {
    return errorResponse("BAD_JSON", "Invalid request.", 400);
  }

  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";

  if (!username || !password) {
    return errorResponse(
      "MISSING_CREDENTIALS",
      "Please enter both your username and password.",
      400
    );
  }
  if (username.length > MAX_FIELD_LENGTH || password.length > MAX_FIELD_LENGTH) {
    return errorResponse("INVALID_CREDENTIALS", "Incorrect username or password.", 401);
  }

  const ok = await verifyCredentials(username, password, config);
  if (!ok) {
    // Small fixed delay slows down online guessing.
    await new Promise((resolve) => setTimeout(resolve, 700));
    return errorResponse(
      "INVALID_CREDENTIALS",
      "Incorrect username or password. Please check your credentials and try again.",
      401
    );
  }

  const token = await createSessionToken(config.secret);
  const res = NextResponse.json({ ok: true }, { headers: NO_STORE });
  res.cookies.set(SESSION_COOKIE, token, {
    ...sessionCookieOptions(req),
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
  return res;
}
