import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { auth } from "~/auth";
import { requireRole } from "~/lib/auth/auth-helpers";
import { BRANDS } from "~/lib/generated";
import { buildLocalizedMetadata } from "~/lib/seo/metadata";
import { listUnderConstruction } from "~/server/gear/service";
import {
  fetchGearCount,
  fetchPublishedGearCountsByBrand,
} from "~/server/metrics/service";
import UnderConstructionClient from "./_components/under-construction-client";
// Avoid importing runtime schema in pages; use a local constant
const GEAR_TYPES = ["CAMERA", "ANALOG_CAMERA", "LENS"] as const;

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "underConstructionPage",
  });

  const nav = await getTranslations({ locale, namespace: "nav" });
  const title = nav("gearContributeTitle");
  const description = nav("gearContributeDescription");
  const imageUrl = `/api/og/under-construction?${new URLSearchParams({ locale })}`;

  return buildLocalizedMetadata(
    "/lists/under-construction",
    {
      title: t("metaTitle"),
      description: t("metaDescription"),
      openGraph: { title, description, images: [imageUrl] },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    },
    locale,
  );
}

export default async function Page({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({
    locale,
    namespace: "underConstructionPage",
  });
  // Include items with at least 1 missing key OR less than 40% completion overall
  // fetchGearCount is non-critical: fall back to 0 so a metrics failure never
  // breaks the whole route.
  const [items, session, totalCount, brandCounts] = await Promise.all([
    listUnderConstruction(1, 40),
    auth.api.getSession({ headers: await headers() }),
    fetchGearCount().catch(() => 0),
    fetchPublishedGearCountsByBrand().catch(() => []),
  ]);
  const underConstructionCount = items.length;
  const completedCount = Math.max(totalCount - underConstructionCount, 0);
  const completedPercent =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;
  const isEditor = requireRole(session?.user, ["EDITOR"]);
  const totalByBrandId = new Map(
    brandCounts.map(({ brandId, count }) => [brandId, count]),
  );
  const incompleteByBrandId = new Map<string, number>();
  for (const item of items) {
    if (!item.brandId) continue;
    incompleteByBrandId.set(
      item.brandId,
      (incompleteByBrandId.get(item.brandId) ?? 0) + 1,
    );
  }

  return (
    <div className="mx-auto mt-24 min-h-screen max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <header className="mb-4 space-y-4">
        <h1 className="text-2xl font-semibold sm:text-4xl">{t("pageTitle")}</h1>
        <div className="text-muted-foreground max-w-4xl space-y-2 text-sm">
          <p>{t("intro1")}</p>
          <p>{t("intro2")}</p>
        </div>
      </header>

      <UnderConstructionClient
        canManageImages={isEditor}
        canToggleAutoSubmit={isEditor}
        items={items}
        summary={{
          totalCount,
          underConstructionCount,
          completedCount,
          completedPercent,
        }}
        brands={BRANDS.map((b) => ({
          value: b.id,
          label: b.name,
          sortOrder: b.sort_order,
          totalCount: totalByBrandId.get(b.id) ?? 0,
          underConstructionCount: incompleteByBrandId.get(b.id) ?? 0,
        }))}
        types={GEAR_TYPES}
      />
    </div>
  );
}
