import type { Listing } from "@/lib/supabase";

export type SavedListing = Pick<Listing, "id" | "title" | "price">;

const STORAGE_KEY = "marketplace:my-listings";

/** With no login, "your listings" are the ones published from this browser. */
export function readMyListings(): SavedListing[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? (saved as SavedListing[]) : [];
  } catch {
    return [];
  }
}

export function rememberMyListing({ id, title, price }: SavedListing) {
  try {
    const saved = [{ id, title, price }, ...readMyListings()].slice(0, 50);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
  } catch {
    // Storage can be unavailable in private browsing; the listing still exists.
  }
}
