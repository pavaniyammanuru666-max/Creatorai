import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";

export const runtime = "nodejs";

function isAllowedMediaHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  return (
    host === "fal.media" ||
    host.endsWith(".fal.media") ||
    host === "fal.ai" ||
    host.endsWith(".fal.ai") ||
    host.endsWith(".fal-cdn.com")
  );
}

function sanitizeFilename(raw: string | null): string {
  const fallback = "creatorai-output";
  if (!raw) return fallback;
  const cleaned = raw.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  return cleaned || fallback;
}

export async function GET(req: Request) {
  const denied = await requireAuth(req);
  if (denied) return denied;

  const { searchParams } = new URL(req.url);
  const rawUrl = searchParams.get("url");
  const rawFilename = searchParams.get("filename");

  if (!rawUrl) {
    return NextResponse.json(
      { error: { code: "MISSING_URL", message: "Missing url parameter." } },
      { status: 400 }
    );
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json(
      { error: { code: "INVALID_URL", message: "Invalid media URL." } },
      { status: 400 }
    );
  }

  if (parsed.protocol !== "https:" || !isAllowedMediaHost(parsed.hostname)) {
    return NextResponse.json(
      {
        error: {
          code: "FORBIDDEN_HOST",
          message: "Only trusted fal.media / fal.ai HTTPS asset URLs may be downloaded.",
        },
      },
      { status: 403 }
    );
  }

  try {
    const upstream = await fetch(parsed.toString());
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json(
        {
          error: {
            code: "UPSTREAM_FETCH_FAILED",
            message: `Failed to fetch asset (${upstream.status}).`,
          },
        },
        { status: 502 }
      );
    }

    const contentType =
      upstream.headers.get("content-type") || "application/octet-stream";
    const filename = sanitizeFilename(rawFilename);

    return new Response(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "DOWNLOAD_ERROR",
          message: "Could not download the requested media file.",
        },
      },
      { status: 502 }
    );
  }
}
