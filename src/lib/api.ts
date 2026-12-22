import { NextResponse } from "next/server";

import { SupabaseConfigError } from "@/lib/supabase";
import { isRecord } from "@/lib/validation";

export type ApiErrorBody = {
  error: string;
  fields?: Record<string, string | undefined>;
};

export function apiError(
  error: string,
  status: number,
  fields?: ApiErrorBody["fields"],
) {
  return NextResponse.json<ApiErrorBody>({ error, fields }, { status });
}

/** Logs the cause on the server and returns a message that is safe to show. */
export function handleApiError(cause: unknown, message: string) {
  if (cause instanceof SupabaseConfigError) return apiError(cause.message, 503);
  console.error(message, cause);
  return apiError(message, 500);
}

export async function readJsonObject(request: Request) {
  const body: unknown = await request.json().catch(() => null);
  return isRecord(body) ? body : null;
}
