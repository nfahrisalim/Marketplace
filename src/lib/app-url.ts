import type { NextRequest } from "next/server";

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** Accepts `example.com` as well as `https://example.com/`. */
function parseOrigin(value: string | null | undefined): URL | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    return new URL(/^https?:\/\//.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
}

function requestOrigin(request: NextRequest): URL | null {
  const { headers, nextUrl } = request;
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  if (!host) return null;
  const protocol =
    headers.get("x-forwarded-proto")?.split(",")[0].trim() ??
    nextUrl.protocol.replace(":", "");
  return parseOrigin(`${protocol}://${host}`);
}

/**
 * The address Stripe sends people back to. A request to localhost always
 * returns to localhost, and a leftover localhost setting is ignored on Vercel,
 * so one NEXT_PUBLIC_APP_URL value cannot break the other environment.
 */
export function getAppUrl(request: NextRequest): string {
  const origin = requestOrigin(request);
  if (origin && LOCAL_HOSTS.has(origin.hostname)) return origin.origin;

  const configured = parseOrigin(process.env.NEXT_PUBLIC_APP_URL);
  if (configured && !LOCAL_HOSTS.has(configured.hostname)) {
    return configured.origin;
  }
  const fallback = origin ?? parseOrigin(process.env.VERCEL_URL);
  return (fallback ?? request.nextUrl).origin;
}
