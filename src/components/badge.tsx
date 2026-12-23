import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

const TONES = {
  primary: "border-ink bg-primary text-primary-foreground",
  dark: "border-ink bg-ink text-white",
  light: "border-ink bg-white text-ink",
} as const;

export function Badge({
  tone = "light",
  className,
  children,
}: {
  tone?: keyof typeof TONES;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 font-heading text-base leading-none whitespace-nowrap [&_svg]:size-4",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
