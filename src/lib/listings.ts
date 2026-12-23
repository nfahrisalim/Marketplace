import { cache } from "react";

import { findSellersAcceptingPayments } from "@/lib/sellers";
import { getSupabase, type Listing } from "@/lib/supabase";
import { isUuid, normalizeEmail } from "@/lib/validation";

export const PAGE_SIZE = 30;

export type BrowseListing = Listing & { seller_accepts_payments: boolean };
export type ListingsPage = { listings: BrowseListing[]; hasMore: boolean };

/** Builds a quoted PostgREST `ilike` pattern that matches the text literally. */
function containsPattern(query: string): string {
  const literal = query.replace(/[\\%_]/g, "\\$&");
  return `"%${literal.replace(/[\\"]/g, "\\$&")}%"`;
}

export async function searchListings({
  category,
  query,
  offset = 0,
}: {
  category?: string;
  query?: string;
  offset?: number;
}): Promise<ListingsPage> {
  let request = getSupabase()
    .from("listings")
    .select("*")
    .order("created_at", { ascending: false })
    .order("id")
    // One extra row tells us whether there is another page.
    .range(offset, offset + PAGE_SIZE);

  if (category) request = request.eq("category", category);
  if (query) {
    const pattern = containsPattern(query);
    request = request.or(
      `title.ilike.${pattern},description.ilike.${pattern},location.ilike.${pattern}`,
    );
  }

  const { data, error } = await request;
  if (error) throw error;

  const listings = data.slice(0, PAGE_SIZE);
  const sellers = await findSellersAcceptingPayments(
    listings.map((listing) => listing.seller_email),
  );
  return {
    listings: listings.map((listing) => ({
      ...listing,
      seller_accepts_payments: sellers.has(normalizeEmail(listing.seller_email)),
    })),
    hasMore: data.length > PAGE_SIZE,
  };
}

/** Cached per request, so the page and its metadata share one query. */
export const getListing = cache(async (id: string): Promise<Listing | null> => {
  if (!isUuid(id)) return null;
  const { data, error } = await getSupabase()
    .from("listings")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data;
});
