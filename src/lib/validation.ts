import { getCategory } from "@/lib/categories";
import type { NewListing } from "@/lib/supabase";

export const DEFAULT_LOCATION = "Palo Alto, CA";

export const LIMITS = {
  title: 100,
  description: 5000,
  location: 100,
  email: 254,
  message: 2000,
  price: 99_999_999.99,
} as const;

// Vercel Functions reject request bodies over 4.5 MB, so stay below that.
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type FieldErrors<Field extends string> = Partial<Record<Field, string>>;

type Result<Data, Field extends string> =
  | { ok: true; data: Data }
  | { ok: false; errors: FieldErrors<Field> };

export type ListingField =
  | "title"
  | "price"
  | "category"
  | "location"
  | "seller_email"
  | "description";

export type MessageField = "buyer_email" | "message";

export type ConnectField = "email";

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

function text(value: unknown): string {
  if (typeof value === "number") return String(value);
  return typeof value === "string" ? value.trim() : "";
}

/** Listings keep the email as typed, so compare sellers in lowercase. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function emailError(email: string): string | undefined {
  if (!email) return "Enter an email address.";
  if (email.length > LIMITS.email || !EMAIL_PATTERN.test(email)) {
    return "Enter a valid email address, like name@example.com.";
  }
}

/** Used by both the create form and POST /api/listings. */
export function validateListing(
  input: Record<string, unknown>,
): Result<Omit<NewListing, "image_url">, ListingField> {
  const title = text(input.title);
  const description = text(input.description);
  const price = text(input.price).replace(/[$,]/g, "");
  const category = text(input.category);
  const location = text(input.location) || DEFAULT_LOCATION;
  const seller_email = text(input.seller_email);
  const errors: FieldErrors<ListingField> = {};

  if (!title) errors.title = "Enter a title.";
  else if (title.length > LIMITS.title) {
    errors.title = `Keep the title under ${LIMITS.title} characters.`;
  }

  if (!price) errors.price = "Enter a price. Use 0 for free items.";
  else if (!PRICE_PATTERN.test(price)) {
    errors.price = "Enter a price like 99 or 99.50.";
  } else if (Number(price) > LIMITS.price) {
    errors.price = "That price is too high.";
  }

  if (!getCategory(category)) errors.category = "Choose a category.";

  if (location.length > LIMITS.location) {
    errors.location = `Keep the location under ${LIMITS.location} characters.`;
  }

  const sellerEmailError = emailError(seller_email);
  if (sellerEmailError) errors.seller_email = sellerEmailError;

  if (!description) errors.description = "Describe what you are selling.";
  else if (description.length > LIMITS.description) {
    errors.description = `Keep the description under ${LIMITS.description} characters.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    data: {
      title,
      description,
      price: Number(price),
      category,
      location,
      seller_email,
    },
  };
}

/** Used by both the message form and POST /api/messages. */
export function validateMessage(
  input: Record<string, unknown>,
): Result<{ buyer_email: string; message: string }, MessageField> {
  const buyer_email = text(input.buyer_email);
  const message = text(input.message);
  const errors: FieldErrors<MessageField> = {};

  const buyerEmailError = emailError(buyer_email);
  if (buyerEmailError) errors.buyer_email = buyerEmailError;

  if (!message) errors.message = "Write a message.";
  else if (message.length > LIMITS.message) {
    errors.message = `Keep the message under ${LIMITS.message} characters.`;
  }

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { buyer_email, message } };
}

/** Used by both the connect form and POST /api/stripe/connect. */
export function validateConnect(
  input: Record<string, unknown>,
): Result<{ email: string }, ConnectField> {
  const email = normalizeEmail(text(input.email));
  const error = emailError(email);
  return error
    ? { ok: false, errors: { email: error } }
    : { ok: true, data: { email } };
}

export function imageFileError(file: {
  type: string;
  size: number;
}): string | undefined {
  if (!IMAGE_TYPES.includes(file.type)) {
    return "Use a JPEG, PNG, WebP or GIF image.";
  }
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_IMAGE_BYTES) {
    return `Use an image smaller than ${MAX_IMAGE_BYTES / 1024 / 1024} MB.`;
  }
}
