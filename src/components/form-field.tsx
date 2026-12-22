import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

/** Strips the input's own box; FormField draws the outlined one around it. */
export const bareControl =
  "h-auto rounded-none border-0 bg-transparent p-0 text-lg shadow-none focus-visible:ring-0 aria-invalid:ring-0 disabled:bg-transparent disabled:opacity-100 md:text-lg";

/** The outlined box from the wireframes, with the label inside it. */
export function FormField({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <div
        className={cn(
          "rounded-2xl border-2 border-input bg-white px-4 py-3 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30",
          error && "border-destructive",
        )}
      >
        <Label
          htmlFor={id}
          className="mb-1 text-base font-normal text-muted-foreground"
        >
          {label}
        </Label>
        {children}
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 px-1 text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

/** Links an input to its label and error message for assistive technology. */
export function fieldProps(id: string, error?: string) {
  return {
    id,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? `${id}-error` : undefined,
  };
}
