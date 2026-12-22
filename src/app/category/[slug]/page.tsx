import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Browse } from "@/components/browse";
import { SiteHeader } from "@/components/site-header";
import { CATEGORIES, getCategory } from "@/lib/categories";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return CATEGORIES.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: getCategory(slug)?.name ?? "Category not found" };
}

async function CategoryBrowse({ params }: Props) {
  const { slug } = await params;
  if (!getCategory(slug)) notFound();
  return <Browse category={slug} />;
}

export default function CategoryPage({ params }: Props) {
  return (
    <>
      <SiteHeader />
      <Suspense>
        <CategoryBrowse params={params} />
      </Suspense>
    </>
  );
}
