import { NextResponse, type NextRequest } from "next/server";

import { apiError, handleApiError, readJsonObject } from "@/lib/api";
import { getCategory } from "@/lib/categories";
import { searchListings } from "@/lib/listings";
import { getSupabase, isListingImageUrl } from "@/lib/supabase";
import { validateListing } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const category = params.get("category") || undefined;
  const query = params.get("q")?.trim().slice(0, 100) || undefined;
  const offset = Number(params.get("offset") ?? 0);

  if (category && !getCategory(category)) {
    return apiError("Unknown category.", 400);
  }
  if (!Number.isSafeInteger(offset) || offset < 0) {
    return apiError("Invalid offset.", 400);
  }

  try {
    return NextResponse.json(await searchListings({ category, query, offset }));
  } catch (error) {
    return handleApiError(error, "Could not load listings.");
  }
}

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body) return apiError("Send a JSON object.", 400);

  const result = validateListing(body);
  if (!result.ok) {
    return apiError("Check the highlighted fields.", 400, result.errors);
  }

  const imageUrl = body.image_url ?? null;
  if (
    imageUrl !== null &&
    (typeof imageUrl !== "string" || !isListingImageUrl(imageUrl))
  ) {
    return apiError("Upload the photo through /api/upload first.", 400);
  }

  try {
    const { data, error } = await getSupabase()
      .from("listings")
      .insert({ ...result.data, image_url: imageUrl })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ listing: data }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Could not save the listing.");
  }
}
