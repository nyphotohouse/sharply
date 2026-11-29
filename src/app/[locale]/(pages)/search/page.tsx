import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { buildLocalizedMetadata } from "~/lib/seo/metadata";
import {
  buildSearchOgCard,
  buildSearchOgImagePath,
} from "~/lib/search/search-og-card";
import { hasActiveSearchState } from "~/lib/search/has-active-search-state";
import { getPriceViewForLocale } from "~/lib/pricing/display-price";
import { searchGear } from "~/server/search/service";
import { getExchangeRates } from "~/server/pricing/exchange-rates";
import { fetchPublicTagOptions } from "~/server/tags/service";
import { NaturalLanguageSearchToast } from "./natural-language-search-toast";
import { SearchClient } from "./search-client";
import { SearchPageSkeleton } from "./search-page-skeleton";

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const queryParam = (await searchParams).q;
  const query = (Array.isArray(queryParam) ? queryParam[0] : queryParam)?.trim();
  const t = await getTranslations({ locale, namespace: "search" });
  const { title, subtitle: description } = buildSearchOgCard(query, {
    defaultTitle: t("dialogTitle"),
    defaultSubtitle: t("dialogDescription"),
    querySubtitle: (value) => t("ogSearchSubtitle", { query: value }),
  });
  const imagePath = buildSearchOgImagePath(locale, query);

  return buildLocalizedMetadata(
    "/search",
    {
      title,
      description,
      openGraph: {
        title,
        description,
        images: [{ url: imagePath, width: 1200, height: 630 }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imagePath],
      },
    },
    locale,
  );
}

type SearchPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
};

export default async function SearchPage({
  params: routeParams,
  searchParams,
}: SearchPageProps) {
  const { locale } = await routeParams;
  const params = await searchParams;
  const hasSearchState = hasActiveSearchState(params);

  // SSR first page (newest) when no query is present
  const initialPagePromise = hasSearchState
    ? Promise.resolve(null)
    : searchGear({
        query: undefined,
        sort: "newest",
        page: 1,
        pageSize: 24,
        includeTotal: true,
        includeConstructionState: true,
        filters: undefined,
      });
  const [initialPage, tagOptions, exchangeRates] = await Promise.all([
    initialPagePromise,
    fetchPublicTagOptions(),
    getExchangeRates(),
  ]);
  const priceView = getPriceViewForLocale(locale, exchangeRates);

  return (
    <main className="min-h-screen space-y-10 pt-24">
      <NaturalLanguageSearchToast />
      <Suspense fallback={<SearchPageSkeleton />}>
        <SearchClient
          initialPage={initialPage}
          tagOptions={tagOptions}
          market={priceView.market}
          initialExchangeRates={priceView.exchangeRates}
        />
      </Suspense>
    </main>
  );
}
