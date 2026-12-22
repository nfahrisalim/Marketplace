import Link from "next/link";
import { X } from "lucide-react";

import { HeaderActions } from "@/components/header-actions";
import { Button } from "@/components/ui/button";

function LogoMark() {
  return (
    <span
      aria-hidden
      className="flex size-11 items-center justify-center rounded-full border-2 border-ink bg-primary font-heading text-3xl leading-none text-primary-foreground"
    >
      F
    </span>
  );
}

export function SiteHeader() {
  return (
    <header className="flex items-start justify-between gap-4 px-4 pt-4 sm:px-8">
      <Link
        href="/"
        className="flex flex-col gap-1.5 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <LogoMark />
        <span className="font-heading text-xl leading-none">Marketplace</span>
      </Link>
      <HeaderActions />
    </header>
  );
}

export function CloseAndLogo() {
  return (
    <div className="flex items-center gap-4">
      <Button
        asChild
        className="size-11 rounded-full border-2 border-ink bg-[#868e96] text-white hover:bg-[#495057]"
      >
        <Link href="/" aria-label="Close and return to Marketplace">
          <X className="size-6" />
        </Link>
      </Button>
      <Link
        href="/"
        aria-label="Marketplace home"
        className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        <LogoMark />
      </Link>
    </div>
  );
}
