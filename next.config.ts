import type { NextConfig } from "next";

type RemotePattern = NonNullable<
  NonNullable<NextConfig["images"]>["remotePatterns"]
>[number];

const PUBLIC_STORAGE_PATH = "/storage/v1/object/public/**";

function parseUrl(value: string | undefined): URL | null {
  try {
    return value ? new URL(value) : null;
  } catch {
    return null;
  }
}

const supabaseUrl = parseUrl(process.env.NEXT_PUBLIC_SUPABASE_URL);

const remotePatterns: RemotePattern[] = [
  {
    protocol: "https",
    hostname: "*.supabase.co",
    pathname: PUBLIC_STORAGE_PATH,
  },
];

// Also allow the configured project when it uses a custom domain or a local stack.
if (supabaseUrl) {
  remotePatterns.push({
    protocol: supabaseUrl.protocol === "http:" ? "http" : "https",
    hostname: supabaseUrl.hostname,
    port: supabaseUrl.port,
    pathname: PUBLIC_STORAGE_PATH,
  });
}

const isLocalSupabase =
  supabaseUrl?.hostname === "localhost" ||
  supabaseUrl?.hostname === "127.0.0.1";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    remotePatterns,
    // Only relevant when developing against `supabase start`.
    dangerouslyAllowLocalIP: isLocalSupabase,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
