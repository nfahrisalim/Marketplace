"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LayoutGrid, List, Loader2, Plus, Search, X } from "lucide-react";

import {
  ListingResults,
  ListingResultsSkeleton,
  type View,
} from "@/components/listing-results";
import { Notice } from "@/components/notice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { CATEGORIES, categoryName } from "@/lib/categories";
import { errorMessage, requestJson } from "@/lib/client-api";
import type { ListingsPage } from "@/lib/listings";
import type { Listing } from "@/lib/supabase";
import { cn } from "@/lib/utils";

const SEARCH_DELAY_MS = 300;

type Results = {
  key: string;
  listings: Listing[];
  hasMore: boolean;
  error?: string;
};

function browseUrl(category: string | undefined, query: string, view: View) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (view === "list") params.set("view", view);
  const search = params.toString();
  const path = category ? `/category/${category}` : "/";
  return search ? `${path}?${search}` : path;
}

function fetchPage(
  category: string | undefined,
  query: string,
  offset: number,
  signal?: AbortSignal,
) {
  const params = new URLSearchParams({ offset: String(offset) });
  if (category) params.set("category", category);
  if (query) params.set("q", query);
  return requestJson<ListingsPage>(`/api/listings?${params}`, { signal });
}

function useListings(category: string | undefined, query: string) {
  const [attempt, setAttempt] = useState(0);
  const [results, setResults] = useState<Results | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string>();
  const key = JSON.stringify([category, query, attempt]);
  const current = results?.key === key ? results : null;

  useEffect(() => {
    const controller = new AbortController();
    fetchPage(category, query, 0, controller.signal)
      .then((page) => {
        setMoreError(undefined);
        setResults({ key, ...page });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setResults({
          key,
          listings: [],
          hasMore: false,
          error: errorMessage(error),
        });
      });
    return () => controller.abort();
  }, [category, query, key]);

  async function loadMore() {
    if (!current) return;
    setLoadingMore(true);
    setMoreError(undefined);
    try {
      const page = await fetchPage(category, query, current.listings.length);
      setResults((latest) => {
        // Drop the page if the filters changed while it was loading.
        if (latest?.key !== key) return latest;
        const seen = new Set(latest.listings.map((listing) => listing.id));
        return {
          key,
          listings: [
            ...latest.listings,
            ...page.listings.filter((listing) => !seen.has(listing.id)),
          ],
          hasMore: page.hasMore,
        };
      });
    } catch (error) {
      setMoreError(errorMessage(error));
    } finally {
      setLoadingMore(false);
    }
  }

  return {
    results: current,
    loadMore,
    loadingMore,
    moreError,
    retry: () => setAttempt((value) => value + 1),
  };
}

function SearchBox({
  query,
  onSearch,
}: {
  query: string;
  onSearch: (query: string) => void;
}) {
  const [input, setInput] = useState(query);
  const [previousQuery, setPreviousQuery] = useState(query);
  const [submitted, setSubmitted] = useState(query);
  const timer = useRef<number>(undefined);

  // Follow the URL when it changes for a reason other than typing here.
  if (query !== previousQuery) {
    setPreviousQuery(query);
    if (query !== submitted) setInput(query);
  }

  useEffect(() => () => window.clearTimeout(timer.current), []);

  function submit(value: string) {
    window.clearTimeout(timer.current);
    setSubmitted(value.trim());
    onSearch(value.trim());
  }

  function change(value: string) {
    setInput(value);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => submit(value), SEARCH_DELAY_MS);
  }

  return (
    <form
      role="search"
      className="relative"
      onSubmit={(event) => {
        event.preventDefault();
        submit(input);
      }}
    >
      <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
      <Input
        value={input}
        onChange={(event) => change(event.target.value)}
        maxLength={100}
        placeholder="Search"
        aria-label="Search Marketplace"
        className="h-12 rounded-2xl border-2 bg-white px-11 md:text-base"
      />
      {input && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Clear search"
          className="absolute top-1/2 right-2 -translate-y-1/2 active:not-aria-[haspopup]:-translate-y-1/2"
          onClick={() => {
            setInput("");
            submit("");
          }}
        >
          <X />
        </Button>
      )}
    </form>
  );
}

function CategoryNav({
  category,
  query,
  view,
}: {
  category?: string;
  query: string;
  view: View;
}) {
  const items = [{ slug: undefined, name: "All" }, ...CATEGORIES];

  return (
    <nav aria-labelledby="categories-heading">
      <h2
        id="categories-heading"
        className="mb-4 hidden font-heading text-xl lg:block"
      >
        Categories
      </h2>
      <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-2 sm:-mx-8 sm:px-8 lg:mx-0 lg:block lg:overflow-visible lg:p-0">
        {items.map((item) => {
          const selected = item.slug === category;
          return (
            <li key={item.name} className="shrink-0">
              <Link
                href={browseUrl(item.slug, query, view)}
                aria-current={selected ? "page" : undefined}
                className={cn(
                  "block rounded-lg border-2 border-ink/30 px-3 py-1.5 whitespace-nowrap outline-none hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/50 lg:-mx-3 lg:border-transparent lg:py-0.5",
                  selected && "border-ink hatch-selected lg:border-white",
                )}
              >
                {item.name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function EmptyState({
  category,
  query,
  view,
}: {
  category?: string;
  query: string;
  view: View;
}) {
  if (query) {
    return (
      <Notice
        role="status"
        title="No matches"
        description={`Nothing ${category ? `in ${categoryName(category)} ` : ""}matches “${query}”. Try another word${category ? " or search every category" : ""}.`}
        action={
          category && (
            <Button asChild variant="outline" size="lg">
              <Link href={browseUrl(undefined, query, view)}>
                Search all categories
              </Link>
            </Button>
          )
        }
      />
    );
  }
  return (
    <Notice
      role="status"
      title="Nothing for sale here yet"
      description="Be the first to list something."
      action={
        <Button asChild size="xl">
          <Link href="/create">Create new listing</Link>
        </Button>
      }
    />
  );
}

export function Browse({ category }: { category?: string }) {
  const searchParams = useSearchParams();
  const query = searchParams.get("q")?.trim() ?? "";
  const view: View = searchParams.get("view") === "list" ? "list" : "grid";
  const { results, loadMore, loadingMore, moreError, retry } = useListings(
    category,
    query,
  );

  function updateUrl(nextQuery: string, nextView: View) {
    window.history.replaceState(
      null,
      "",
      browseUrl(category, nextQuery, nextView),
    );
  }

  const heading = category
    ? categoryName(category)
    : query
      ? "Search results"
      : "Today's picks";

  return (
    <div className="grid flex-1 grid-cols-1 content-start gap-6 px-4 pt-6 pb-16 sm:px-8 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <aside className="space-y-4 lg:space-y-6">
        <SearchBox query={query} onSearch={(value) => updateUrl(value, view)} />
        <Button asChild size="xl" className="h-12 w-full px-4 text-lg">
          <Link href="/create">
            <Plus />
            Create new listing
          </Link>
        </Button>
        <CategoryNav category={category} query={query} view={view} />
      </aside>

      <main className="min-w-0">
        <div className="mb-5 flex items-center justify-between gap-4">
          <h1 className="font-heading text-2xl">{heading}</h1>
          <ToggleGroup
            type="single"
            value={view}
            onValueChange={(value) => {
              if (value === "grid" || value === "list") updateUrl(query, value);
            }}
            aria-label="Layout"
          >
            <ToggleGroupItem
              value="grid"
              aria-label="Grid view"
              className="size-10 data-[state=on]:bg-white"
            >
              <LayoutGrid className="size-5" />
            </ToggleGroupItem>
            <ToggleGroupItem
              value="list"
              aria-label="List view"
              className="size-10 data-[state=on]:bg-white"
            >
              <List className="size-5" />
            </ToggleGroupItem>
          </ToggleGroup>
        </div>

        {!results ? (
          <ListingResultsSkeleton view={view} />
        ) : results.error ? (
          <Notice
            role="alert"
            title="Listings did not load"
            description={results.error}
            action={
              <Button size="xl" onClick={retry}>
                Try again
              </Button>
            }
          />
        ) : results.listings.length === 0 ? (
          <EmptyState category={category} query={query} view={view} />
        ) : (
          <>
            <ListingResults listings={results.listings} view={view} />
            {results.hasMore && (
              <div className="mt-10 flex flex-col items-center gap-3">
                {moreError && (
                  <p role="alert" className="text-destructive">
                    {moreError}
                  </p>
                )}
                <Button size="xl" onClick={loadMore} disabled={loadingMore}>
                  {loadingMore && <Loader2 className="animate-spin" />}
                  {loadingMore ? "Loading" : "Show more"}
                </Button>
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
