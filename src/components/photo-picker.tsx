"use client";

import { useRef, useState } from "react";
import { ImagePlus, Trash2 } from "lucide-react";

import { ListingPhoto } from "@/components/listing-photo";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/validation";

export function PhotoPicker({
  previewUrl,
  error,
  onSelect,
  onRemove,
}: {
  previewUrl: string | null;
  error?: string;
  onSelect: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  return (
    <div>
      <div
        className="relative"
        onDragOver={(event) => {
          event.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragging(false);
          const file = event.dataTransfer.files[0];
          if (file) onSelect(file);
        }}
      >
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          aria-label={previewUrl ? "Change photo" : "Add photos"}
          aria-describedby={error ? "photo-error" : undefined}
          className={cn(
            "block h-52 w-full overflow-hidden rounded-3xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
            !previewUrl &&
              "border-2 border-ink bg-[#f1f3f5] hatch-muted hover:bg-white",
            error && "border-destructive",
            dragging && "ring-3 ring-ring",
          )}
        >
          {previewUrl ? (
            <ListingPhoto
              src={previewUrl}
              alt="Selected photo"
              sizes="400px"
              className="size-full"
            />
          ) : (
            <span className="flex flex-col items-center gap-1">
              <ImagePlus className="size-8" />
              <span className="text-2xl">Add photos</span>
              <span className="text-sm text-muted-foreground">
                Drag and drop, or click to choose. Up to{" "}
                {MAX_IMAGE_BYTES / 1024 / 1024} MB.
              </span>
            </span>
          )}
        </button>
        {previewUrl && (
          <Button
            type="button"
            variant="outline"
            aria-label="Remove photo"
            className="absolute top-3 right-3 size-10 rounded-full bg-white"
            onClick={onRemove}
          >
            <Trash2 />
          </Button>
        )}
      </div>
      <input
        ref={inputRef}
        type="file"
        accept={IMAGE_TYPES.join(",")}
        aria-label="Photo file"
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
          // Lets the same file be chosen again after it is removed.
          event.target.value = "";
        }}
      />
      {error && (
        <p
          id="photo-error"
          role="alert"
          className="mt-1.5 px-1 text-sm text-destructive"
        >
          {error}
        </p>
      )}
    </div>
  );
}
