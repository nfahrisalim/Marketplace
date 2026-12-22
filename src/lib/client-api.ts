import type { ApiErrorBody } from "@/lib/api";

export class ApiRequestError extends Error {
  constructor(
    message: string,
    readonly fields: ApiErrorBody["fields"] = {},
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

/** Calls one of this app's API routes and throws a readable error on failure. */
export async function requestJson<T>(
  url: string,
  init?: RequestInit,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, init);
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }
    throw new ApiRequestError(
      "Could not reach the server. Check your connection and try again.",
    );
  }

  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const details = body as ApiErrorBody | null;
    throw new ApiRequestError(
      details?.error ?? "Something went wrong. Try again.",
      details?.fields,
    );
  }
  return body as T;
}

export function postJson<T>(url: string, data: unknown): Promise<T> {
  return requestJson<T>(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export function errorMessage(error: unknown): string {
  return error instanceof Error
    ? error.message
    : "Something went wrong. Try again.";
}
