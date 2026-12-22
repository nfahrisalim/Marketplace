import { NextResponse, type NextRequest } from "next/server";

import { apiError, handleApiError } from "@/lib/api";
import { getListing } from "@/lib/listings";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  try {
    const listing = await getListing(id);
    if (!listing) return apiError("Listing not found.", 404);
    return NextResponse.json({ listing });
  } catch (error) {
    return handleApiError(error, "Could not load the listing.");
  }
}
