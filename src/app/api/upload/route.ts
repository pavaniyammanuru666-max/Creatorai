import { NextResponse } from "next/server";
import { requireAuth } from "@/lib/auth";
import { getServerFalClient, normalizeServerError } from "@/lib/fal-server";

export const runtime = "nodejs";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/jpg",
  "image/webp",
  "image/gif",
]);

const MAX_FILE_BYTES = 15 * 1024 * 1024; // 15 MB

export async function POST(req: Request) {
  const denied = await requireAuth(req);
  if (denied) return denied;

  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: { code: "INVALID_FILE", message: "No image file provided." } },
        { status: 400 }
      );
    }

    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        {
          error: {
            code: "UNSUPPORTED_MEDIA_TYPE",
            message: "Please upload a PNG, JPEG, WebP, or GIF image.",
          },
        },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          error: {
            code: "FILE_TOO_LARGE",
            message: "Image size must be between 1 byte and 15 MB.",
          },
        },
        { status: 400 }
      );
    }

    const fal = getServerFalClient();
    const url = await fal.storage.upload(file);

    return NextResponse.json({
      url,
      name: file.name,
      mimeType: file.type,
      size: file.size,
    });
  } catch (err) {
    const normalized = normalizeServerError(err);
    return NextResponse.json(
      { error: { code: normalized.code, message: normalized.message } },
      { status: normalized.status }
    );
  }
}
