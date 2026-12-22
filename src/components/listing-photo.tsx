import Image from "next/image";

import { cn } from "@/lib/utils";
import { isListingImageUrl } from "@/lib/supabase";

/**
 * Fills its container with the listing photo over the hatched placeholder.
 * `contain` shows the whole photo on a blurred copy of itself.
 */
export function ListingPhoto({
  src,
  alt,
  sizes,
  contain = false,
  preload = false,
  eager = false,
  className,
}: {
  src: string | null;
  alt: string;
  sizes: string;
  contain?: boolean;
  preload?: boolean;
  eager?: boolean;
  className?: string;
}) {
  // next/image throws on unknown hosts, so anything unexpected is skipped.
  const url =
    src && (src.startsWith("blob:") || isListingImageUrl(src)) ? src : null;

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-3xl border-2 border-ink hatch",
        className,
      )}
    >
      {url && contain && (
        <Image
          src={url}
          alt=""
          fill
          sizes="128px"
          className="scale-110 object-cover blur-2xl"
        />
      )}
      {url && (
        <Image
          src={url}
          alt={alt}
          fill
          sizes={sizes}
          preload={preload}
          loading={eager ? "eager" : undefined}
          className={contain ? "object-contain" : "object-cover"}
        />
      )}
    </div>
  );
}
