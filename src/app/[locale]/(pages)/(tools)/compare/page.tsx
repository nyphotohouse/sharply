import { type Metadata } from "next";
import Link from "next/link";
import { CompareClient } from "~/components/compare/compare-client";
import { CompareEmptyState } from "~/components/compare/compare-empty-state";
import { CompareHeroScaledRow } from "~/components/compare/compare-hero-scaled";
import { CompareLoadingOverlayProvider } from "~/components/compare/compare-loading-overlay";
import { CompareReplaceButton } from "~/components/compare/compare-replace-button";
import { ScrollProgress } from "~/components/ui/skiper-ui/scroll-progress";
import { GetGearDisplayName } from "~/lib/gear/naming";
import { getGearSlugsFromCompareParams } from "~/lib/gear/compare-query";
import { getBrandNameById, stripLeadingBrand } from "~/lib/mapping/brand-map";
import { buildLocalizedMetadata } from "~/lib/seo/metadata";
import { fetchGearBySlug } from "~/server/gear/service";
import { getTranslations } from "next-intl/server";
import { ComparePairTracker } from "./_components/compare-pair-tracker";

export async function generateMetadata({
  params: routeParams,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}): Promise<Metadata> {
  const { locale } = await routeParams;
  const params = await searchParams;
  const query = new URLSearchParams();
  const raw = params.i;
  if (typeof raw === "string") query.append("i", raw);
  else if (Array.isArray(raw)) for (const v of raw) query.append("i", v);
  const pair = getGearSlugsFromCompareParams(query);
  const t = await getTranslations({ locale, namespace: "nav" });

  const [slugA, slugB] = pair;
  const [a, b] = await Promise.all([
    slugA ? fetchGearBySlug(slugA).catch(() => null) : null,
    slugB ? fetchGearBySlug(slugB).catch(() => null) : null,
  ]);

  const nameA = a
    ? GetGearDisplayName({
        name: a.name,
        regionalAliases: a.regionalAliases ?? [],
      })
    : (slugA ?? "");
  const nameB = b
    ? GetGearDisplayName({
        name: b.name,
        regionalAliases: b.regionalAliases ?? [],
      })
    : (slugB ?? "");

  const title =
    pair.length === 0
      ? "Compare Gear"
      : pair.length === 1
        ? `Compare ${nameA}`
        : `Compare ${nameA} vs ${nameB}`;
  const imageQuery = new URLSearchParams({ locale });
  pair.forEach((slug) => imageQuery.append("i", slug));
  const imagePath = `/api/og/compare?${imageQuery.toString()}`;

  return buildLocalizedMetadata(
    "/compare",
    {
      title: pair.length === 0 ? t("toolCompareTitle") : title,
      description: t("toolCompareDescription"),
      openGraph: {
        title: pair.length === 0 ? t("toolCompareTitle") : title,
        description: t("toolCompareDescription"),
        images: [{ url: imagePath, width: 1200, height: 630 }],
      },
      twitter: {
        card: "summary_large_image",
        title: pair.length === 0 ? t("toolCompareTitle") : title,
        description: t("toolCompareDescription"),
        images: [imagePath],
      },
    },
    locale,
  );
}

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const usp = new URLSearchParams();
  const raw = params.i; // string | string[] | undefined
  if (typeof raw === "string") usp.append("i", raw);
  else if (Array.isArray(raw)) for (const v of raw) usp.append("i", v);

  const pair = getGearSlugsFromCompareParams(usp);
  if (pair.length === 0) {
    return (
      <CompareLoadingOverlayProvider>
        <CompareEmptyState />
      </CompareLoadingOverlayProvider>
    );
  }

  const [slugA, slugB] = pair;
  const [a, b] = await Promise.all([
    slugA ? fetchGearBySlug(slugA).catch(() => null) : null,
    slugB ? fetchGearBySlug(slugB).catch(() => null) : null,
  ]);

  const aBrand = (getBrandNameById(a?.brandId ?? "") ?? "").trim();
  const bBrand = (getBrandNameById(b?.brandId ?? "") ?? "").trim();
  const aDisplayName = a
    ? GetGearDisplayName({
        name: a.name,
        regionalAliases: a.regionalAliases ?? [],
      })
    : (slugA ?? "");
  const bDisplayName = b
    ? GetGearDisplayName({
        name: b.name,
        regionalAliases: b.regionalAliases ?? [],
      })
    : (slugB ?? "");
  const aName = stripLeadingBrand(aDisplayName, aBrand);
  const bName = stripLeadingBrand(bDisplayName, bBrand);

  return (
    <CompareLoadingOverlayProvider>
      <div className="mx-auto mt-24 min-h-screen max-w-6xl space-y-0 px-4 py-8">
        <section className="space-y-6">
          <div className="grid grid-cols-2 gap-8 text-4xl font-semibold md:text-5xl">
            <div className="flex flex-col items-start text-left">
              <p className="text-muted-foreground text-sm tracking-wide uppercase">
                {aBrand || "Unknown brand"}
              </p>
              <div className="flex w-full items-center justify-between gap-5">
                {slugA ? (
                  <Link
                    href={`/gear/${slugA}`}
                    className="leading-tight transition-colors hover:underline"
                  >
                    {aName || slugA}
                  </Link>
                ) : (
                  <p className="leading-tight">{aName || slugA}</p>
                )}
                <CompareReplaceButton
                  currentSlug={slugA}
                  otherSlug={slugB}
                  currentGearType={a?.gearType}
                  currentName={aName}
                />
              </div>
            </div>
            <div className="flex flex-col items-start text-left">
              <p className="text-muted-foreground text-sm tracking-wide uppercase">
                {bBrand || "Unknown brand"}
              </p>
              <div className="flex w-full items-center justify-between gap-5">
                {slugB ? (
                  <Link
                    href={`/gear/${slugB}`}
                    className="leading-tight transition-colors hover:underline"
                  >
                    {bName || slugB}
                  </Link>
                ) : (
                  <p className="leading-tight">{bName || slugB}</p>
                )}
                <CompareReplaceButton
                  currentSlug={slugB}
                  otherSlug={slugA}
                  currentGearType={b?.gearType}
                  currentName={bName}
                />
              </div>
            </div>
          </div>
          <div className="space-y-0">
            <CompareHeroScaledRow leftItem={a} rightItem={b} />
          </div>
        </section>

        <section className="bg-background border-border border-t-2 py-8 shadow-sm">
          {/* Increment pair counter once per page load when both sides resolve */}
          {a && b ? <ComparePairTracker slugs={pair} /> : null}

          <CompareClient slugs={pair} a={a} b={b} />
        </section>
      </div>
      <ScrollProgress bottomOffset={300} />
    </CompareLoadingOverlayProvider>
  );
}
