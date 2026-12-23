import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { ConfigError } from "@/lib/config-error";

export type ListingStatus = "available" | "sold";

export type Listing = {
  id: string;
  title: string;
  description: string | null;
  price: number;
  category: string;
  seller_email: string;
  image_url: string | null;
  location: string | null;
  status: ListingStatus;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
};

export type Message = {
  id: string;
  listing_id: string;
  buyer_email: string;
  seller_email: string;
  message: string;
  created_at: string;
};

export type Seller = {
  id: string;
  email: string;
  stripe_account_id: string;
  charges_enabled: boolean;
  details_submitted: boolean;
  created_at: string;
  updated_at: string;
};

/** `refund_needed` means another buyer paid for the same item first. */
export type OrderStatus = "paid" | "refund_needed";

/** Amounts are in cents. */
export type Order = {
  id: string;
  listing_id: string | null;
  buyer_email: string | null;
  seller_email: string;
  seller_stripe_account_id: string;
  amount_total: number;
  platform_fee_amount: number;
  currency: string;
  stripe_checkout_session_id: string;
  stripe_payment_intent_id: string | null;
  status: OrderStatus;
  created_at: string;
};

type SaleFields = Pick<Listing, "status" | "sold_at">;
export type NewListing = Omit<
  Listing,
  "id" | "created_at" | "updated_at" | keyof SaleFields
>;
export type NewMessage = Omit<Message, "id" | "created_at">;
export type NewSeller = Omit<Seller, "id" | "created_at" | "updated_at">;
export type NewOrder = Omit<Order, "id" | "created_at">;

export type Database = {
  public: {
    Tables: {
      listings: {
        Row: Listing;
        Insert: NewListing;
        Update: Partial<NewListing & SaleFields>;
        Relationships: [];
      };
      messages: {
        Row: Message;
        Insert: NewMessage;
        Update: Partial<NewMessage>;
        Relationships: [
          {
            foreignKeyName: "messages_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
      sellers: {
        Row: Seller;
        Insert: NewSeller;
        Update: Partial<NewSeller>;
        Relationships: [];
      };
      orders: {
        Row: Order;
        Insert: NewOrder;
        Update: Partial<NewOrder>;
        Relationships: [
          {
            foreignKeyName: "orders_listing_id_fkey";
            columns: ["listing_id"];
            isOneToOne: false;
            referencedRelation: "listings";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
  };
};

export const LISTING_IMAGES_BUCKET = "listing-images";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();

export class SupabaseConfigError extends ConfigError {
  constructor() {
    super(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
    this.name = "SupabaseConfigError";
  }
}

let client: SupabaseClient<Database> | null = null;

/**
 * Creates the client on first use instead of at import time, so `next build`
 * succeeds even when the environment variables are not set.
 */
export function getSupabase(): SupabaseClient<Database> {
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new SupabaseConfigError();
  }
  client ??= createClient<Database>(supabaseUrl, supabaseAnonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client;
}

/** True only for public files in this project's listing images bucket. */
export function isListingImageUrl(url: string): boolean {
  if (!supabaseUrl) return false;
  try {
    const target = new URL(url);
    return (
      target.origin === new URL(supabaseUrl).origin &&
      target.pathname.startsWith(
        `/storage/v1/object/public/${LISTING_IMAGES_BUCKET}/`,
      )
    );
  } catch {
    return false;
  }
}
