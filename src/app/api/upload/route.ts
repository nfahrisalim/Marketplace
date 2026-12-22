import { NextResponse, type NextRequest } from "next/server";

import { apiError, handleApiError } from "@/lib/api";
import { getSupabase, LISTING_IMAGES_BUCKET } from "@/lib/supabase";
import { imageFileError } from "@/lib/validation";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

/** Detects the type from the file's bytes; the declared type can be faked. */
function detectImageType(bytes: Uint8Array): string | null {
  const header = String.fromCharCode(...bytes.subarray(0, 12));
  if (header.startsWith("\xFF\xD8\xFF")) return "image/jpeg";
  if (header.startsWith("\x89PNG\r\n\x1A\n")) return "image/png";
  if (header.startsWith("GIF87a") || header.startsWith("GIF89a")) {
    return "image/gif";
  }
  if (header.startsWith("RIFF") && header.slice(8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}

export async function POST(request: NextRequest) {
  const formData = await request.formData().catch(() => null);
  const file = formData?.get("file");
  if (!(file instanceof File)) {
    return apiError("Send an image in the `file` form field.", 400);
  }

  const fileError = imageFileError(file);
  if (fileError) return apiError(fileError, 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const type = detectImageType(bytes);
  if (!type) return apiError("That file is not a valid image.", 400);

  try {
    const bucket = getSupabase().storage.from(LISTING_IMAGES_BUCKET);
    const path = `${crypto.randomUUID()}.${EXTENSIONS[type]}`;
    const { error } = await bucket.upload(path, bytes, {
      contentType: type,
      cacheControl: "31536000",
    });
    if (error) throw error;
    const { data } = bucket.getPublicUrl(path);
    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Could not upload the photo.");
  }
}
