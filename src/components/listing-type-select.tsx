"use client";

import { useRouter } from "next/navigation";
import { Tag } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { LISTING_TYPES } from "@/lib/listing-types";

export function ListingTypeSelect() {
  const router = useRouter();

  return (
    // The value stays empty because choosing an option leaves this page.
    <Select value="" onValueChange={(href) => router.push(href)}>
      <SelectTrigger
        aria-label="Choose listing type"
        className="w-full rounded-lg border-transparent bg-[#f1f3f5] px-3 text-base data-[size=default]:h-11"
      >
        <span className="flex items-center gap-3">
          <Tag className="size-5 text-[#868e96]" />
          <SelectValue placeholder="Choose listing type" />
        </span>
      </SelectTrigger>
      <SelectContent position="popper">
        {LISTING_TYPES.map((type) => (
          <SelectItem
            key={type.id}
            value={type.href}
            className="py-2 text-base"
          >
            {type.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
