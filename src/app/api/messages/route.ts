import { NextResponse, type NextRequest } from "next/server";

import { apiError, handleApiError, readJsonObject } from "@/lib/api";
import { getListing } from "@/lib/listings";
import { getSupabase, type Message } from "@/lib/supabase";
import { isUuid, validateMessage } from "@/lib/validation";

const PREVIEW_SIZE = 5;

export type MessagePreview = Pick<
  Message,
  "id" | "buyer_email" | "message" | "created_at"
>;

/** Listings are public, so never send full buyer addresses to the browser. */
function maskEmail(email: string): string {
  const [name = "", domain = ""] = email.split("@");
  return `${name.slice(0, 1)}***@${domain}`;
}

function toPreview(message: MessagePreview): MessagePreview {
  return {
    id: message.id,
    buyer_email: maskEmail(message.buyer_email),
    message: message.message,
    created_at: message.created_at,
  };
}

export async function GET(request: NextRequest) {
  const listingId = request.nextUrl.searchParams.get("listing_id");
  if (!isUuid(listingId)) return apiError("Send a valid listing_id.", 400);

  try {
    const { data, error } = await getSupabase()
      .from("messages")
      .select("id, buyer_email, message, created_at")
      .eq("listing_id", listingId)
      .order("created_at", { ascending: false })
      .limit(PREVIEW_SIZE);
    if (error) throw error;
    return NextResponse.json({ messages: data.map(toPreview) });
  } catch (error) {
    return handleApiError(error, "Could not load messages.");
  }
}

export async function POST(request: NextRequest) {
  const body = await readJsonObject(request);
  if (!body) return apiError("Send a JSON object.", 400);
  if (!isUuid(body.listing_id)) {
    return apiError("Send a valid listing_id.", 400);
  }

  const result = validateMessage(body);
  if (!result.ok) {
    return apiError("Check the highlighted fields.", 400, result.errors);
  }

  try {
    const listing = await getListing(body.listing_id);
    if (!listing) return apiError("This listing no longer exists.", 404);

    const { data, error } = await getSupabase()
      .from("messages")
      .insert({
        ...result.data,
        listing_id: listing.id,
        // Taken from the listing, so a sender cannot redirect the message.
        seller_email: listing.seller_email,
      })
      .select()
      .single();
    if (error) throw error;
    return NextResponse.json({ message: toPreview(data) }, { status: 201 });
  } catch (error) {
    return handleApiError(error, "Could not send the message.");
  }
}
