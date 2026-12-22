"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { CircleAlert, CircleCheck, Loader2 } from "lucide-react";

import { bareControl, fieldProps, FormField } from "@/components/form-field";
import { ListingPhoto } from "@/components/listing-photo";
import { PhotoPicker } from "@/components/photo-picker";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CATEGORIES, categoryName, getCategory } from "@/lib/categories";
import {
  ApiRequestError,
  errorMessage,
  postJson,
  requestJson,
} from "@/lib/client-api";
import { formatPrice } from "@/lib/format";
import { rememberMyListing } from "@/lib/my-listings";
import type { Listing } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import {
  DEFAULT_LOCATION,
  imageFileError,
  LIMITS,
  validateListing,
  type FieldErrors,
  type ListingField,
} from "@/lib/validation";

type Values = Record<ListingField, string>;
type Photo = { file: File; previewUrl: string; uploadedUrl?: string };
type Step = "edit" | "review" | "publishing";

const FIELD_ORDER: ListingField[] = [
  "title",
  "price",
  "category",
  "location",
  "seller_email",
  "description",
];

function emptyValues(category: string): Values {
  return {
    title: "",
    price: "",
    category,
    location: DEFAULT_LOCATION,
    seller_email: "",
    description: "",
  };
}

function previewPrice(price: string): string {
  const value = Number(price.replace(/[$,]/g, ""));
  return price.trim() && Number.isFinite(value) && value >= 0
    ? formatPrice(value)
    : "Price";
}

async function uploadPhoto(file: File): Promise<string> {
  const body = new FormData();
  body.set("file", file);
  const { url } = await requestJson<{ url: string }>("/api/upload", {
    method: "POST",
    body,
  });
  return url;
}

function Preview({ values, photo }: { values: Values; photo: Photo | null }) {
  return (
    <>
      <section aria-labelledby="preview-heading">
        <h2 id="preview-heading" className="mb-4 text-xl">
          Preview
        </h2>
        <ListingPhoto
          src={photo?.previewUrl ?? null}
          alt="Preview of your photo"
          sizes="(min-width: 1024px) 40vw, 100vw"
          contain
          className="aspect-square lg:aspect-auto lg:h-[calc(100dvh-12rem)] lg:min-h-[36rem]"
        />
      </section>

      <section
        aria-label="Listing details preview"
        className="space-y-8 break-words lg:pt-11"
      >
        <div className="font-heading text-3xl leading-tight">
          <p>{values.title.trim() || "Title"}</p>
          <p>{previewPrice(values.price)}</p>
        </div>
        <div className="text-lg">
          <p>Listed just now</p>
          <p>in {values.location.trim() || DEFAULT_LOCATION}</p>
          {values.category && (
            <p className="text-muted-foreground">
              {categoryName(values.category)}
            </p>
          )}
        </div>
        <p className="whitespace-pre-wrap">
          {values.description.trim() || "Your description will appear here."}
        </p>
        <div className="text-lg">
          <h3>Seller information</h3>
          <p className="text-muted-foreground">
            {values.seller_email.trim() || "Your email"}
          </p>
        </div>
      </section>
    </>
  );
}

function CreateListingForm({
  initialCategory,
  multiple,
}: {
  initialCategory: string;
  multiple: boolean;
}) {
  const router = useRouter();
  const [values, setValues] = useState(() => emptyValues(initialCategory));
  const [errors, setErrors] = useState<FieldErrors<ListingField>>({});
  const [photo, setPhoto] = useState<Photo | null>(null);
  const [photoError, setPhotoError] = useState<string>();
  const [formError, setFormError] = useState<string>();
  const [published, setPublished] = useState<Listing | null>(null);
  const [step, setStep] = useState<Step>("edit");

  const editing = step === "edit";
  const publishing = step === "publishing";

  function setValue(field: ListingField, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function replacePhoto(next: Photo | null) {
    if (photo) URL.revokeObjectURL(photo.previewUrl);
    setPhoto(next);
  }

  function selectPhoto(file: File) {
    const error = imageFileError(file);
    setPhotoError(error);
    if (!error) {
      replacePhoto({ file, previewUrl: URL.createObjectURL(file) });
    }
  }

  function showErrors(nextErrors: FieldErrors<ListingField>) {
    setErrors(nextErrors);
    setStep("edit");
    const first = FIELD_ORDER.find((field) => nextErrors[field]);
    if (first) {
      // Wait for the fields to be enabled again before moving focus.
      requestAnimationFrame(() => document.getElementById(first)?.focus());
    }
  }

  async function publish() {
    setStep("publishing");
    setFormError(undefined);
    try {
      let imageUrl = photo?.uploadedUrl ?? null;
      if (photo && !imageUrl) {
        imageUrl = await uploadPhoto(photo.file);
        // Kept so a retry after a failed save does not upload it twice.
        setPhoto({ ...photo, uploadedUrl: imageUrl });
      }
      const { listing } = await postJson<{ listing: Listing }>(
        "/api/listings",
        { ...values, image_url: imageUrl },
      );

      rememberMyListing(listing);
      replacePhoto(null);
      setStep("edit");
      setValues({
        ...emptyValues(initialCategory),
        location: values.location,
        seller_email: values.seller_email,
      });
      if (multiple) {
        setPublished(listing);
        window.scrollTo({ top: 0 });
      } else {
        router.push(`/item/${listing.id}?created=1`);
      }
    } catch (error) {
      setFormError(errorMessage(error));
      const fields = error instanceof ApiRequestError ? error.fields : {};
      if (fields && Object.keys(fields).length > 0) showErrors(fields);
      else setStep("review");
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (publishing) return;
    if (!editing) {
      void publish();
      return;
    }
    const result = validateListing(values);
    if (!result.ok) {
      showErrors(result.errors);
      return;
    }
    setErrors({});
    setPhotoError(undefined);
    setFormError(undefined);
    setPublished(null);
    setStep("review");
  }

  return (
    <main className="grid flex-1 grid-cols-1 content-start gap-8 px-4 pt-6 pb-16 sm:px-8 lg:grid-cols-[minmax(0,30fr)_minmax(0,40fr)_minmax(0,22fr)] lg:gap-10">
      <form onSubmit={submit} noValidate className="space-y-5">
        <h1 className="font-heading text-2xl">
          {editing ? "Create new listing" : "Ready to publish?"}
        </h1>

        {published && (
          <Alert role="status" className="rounded-2xl p-4 text-base">
            <CircleCheck className="text-primary" />
            <AlertTitle>Published “{published.title}”</AlertTitle>
            <AlertDescription className="text-base">
              <Link href={`/item/${published.id}`}>View it</Link>, or add the
              next listing below.
            </AlertDescription>
          </Alert>
        )}

        {/* On small screens the review step shows only the preview. */}
        <fieldset
          disabled={!editing}
          className={cn(
            "min-w-0 space-y-5",
            !editing && "hidden opacity-60 lg:block",
          )}
        >
          <PhotoPicker
            previewUrl={photo?.previewUrl ?? null}
            error={photoError}
            onSelect={(file) => {
              if (editing) selectPhoto(file);
            }}
            onRemove={() => {
              replacePhoto(null);
              setPhotoError(undefined);
            }}
          />
          <FormField id="title" label="Title" error={errors.title}>
            <Input
              {...fieldProps("title", errors.title)}
              value={values.title}
              onChange={(event) => setValue("title", event.target.value)}
              maxLength={LIMITS.title}
              className={bareControl}
            />
          </FormField>
          <FormField id="price" label="Price" error={errors.price}>
            <Input
              {...fieldProps("price", errors.price)}
              value={values.price}
              onChange={(event) => setValue("price", event.target.value)}
              inputMode="decimal"
              className={bareControl}
            />
          </FormField>
          <FormField id="category" label="Category" error={errors.category}>
            <Select
              value={values.category}
              onValueChange={(value) => {
                if (value) setValue("category", value);
              }}
              disabled={!editing}
            >
              <SelectTrigger
                {...fieldProps("category", errors.category)}
                className={cn(bareControl, "w-full data-[size=default]:h-7")}
              >
                <SelectValue placeholder="Choose a category" />
              </SelectTrigger>
              <SelectContent position="popper" className="max-h-80">
                {CATEGORIES.map((category) => (
                  <SelectItem
                    key={category.slug}
                    value={category.slug}
                    className="py-1.5 text-base"
                  >
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </FormField>
          <FormField
            id="location"
            label="Location (optional)"
            error={errors.location}
          >
            <Input
              {...fieldProps("location", errors.location)}
              value={values.location}
              onChange={(event) => setValue("location", event.target.value)}
              maxLength={LIMITS.location}
              placeholder={DEFAULT_LOCATION}
              className={bareControl}
            />
          </FormField>
          <FormField
            id="seller_email"
            label="Email (shown to buyers)"
            error={errors.seller_email}
          >
            <Input
              {...fieldProps("seller_email", errors.seller_email)}
              type="email"
              autoComplete="email"
              value={values.seller_email}
              onChange={(event) => setValue("seller_email", event.target.value)}
              maxLength={LIMITS.email}
              className={bareControl}
            />
          </FormField>
          <FormField
            id="description"
            label="Description"
            error={errors.description}
          >
            <Textarea
              {...fieldProps("description", errors.description)}
              value={values.description}
              onChange={(event) => setValue("description", event.target.value)}
              maxLength={LIMITS.description}
              className={cn(bareControl, "min-h-28 resize-none")}
            />
          </FormField>
        </fieldset>

        {formError && (
          <Alert variant="destructive" className="rounded-2xl p-4 text-base">
            <CircleAlert />
            <AlertTitle>Your listing was not published</AlertTitle>
            <AlertDescription className="text-base">
              {formError}
            </AlertDescription>
          </Alert>
        )}

        <div className="flex gap-3">
          {!editing && (
            <Button
              type="button"
              variant="outline"
              size="xl"
              className="border-2 border-ink bg-white"
              disabled={publishing}
              onClick={() => setStep("edit")}
            >
              Back
            </Button>
          )}
          <Button
            type="submit"
            size="xl"
            className="min-w-44"
            disabled={publishing}
          >
            {publishing && <Loader2 className="animate-spin" />}
            {editing ? "Next" : publishing ? "Publishing" : "Publish"}
          </Button>
        </div>
      </form>

      <Preview values={values} photo={photo} />
    </main>
  );
}

export function CreateListing() {
  const searchParams = useSearchParams();
  const category = getCategory(searchParams.get("category") ?? "")?.slug ?? "";
  const multiple = searchParams.get("multiple") === "1";

  // The key starts a fresh form when a different listing type is chosen.
  return (
    <CreateListingForm
      key={`${category}:${multiple}`}
      initialCategory={category}
      multiple={multiple}
    />
  );
}
