import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { getGearDisplayImageUrl } from "~/lib/gear/display-image";
import { isRumoredGear } from "~/lib/gear/publication-state";
import { GetGearDisplayName } from "~/lib/gear/naming";
import { resolveRegionFromCountryCode } from "~/lib/gear/region";
import { buildGearMetaDescription } from "~/lib/seo/build-gear-meta-description";
import { buildLocalizedMetadata } from "~/lib/seo/metadata";
import {
  fetchGearBySlug,
  fetchGearRedirectTargetBySlug,
  fetchStaffVerdict,
} from "~/server/gear/service";
import type { GearItem } from "~/types/gear";

export async function generateGearPageMetadata(params: {
  locale: string;
  slug: string;
}): Promise<Metadata> {
  const { locale, slug } = params;
  const viewerRegion = resolveRegionFromCountryCode(null);
  const t = await getTranslations({ locale, namespace: "gearDetail" });

  try {
    const item: GearItem = await fetchGearBySlug(slug, {
      includeRumored: true,
    });
    const verdict = await fetchStaffVerdict(slug).catch(() => null);

    const displayName = GetGearDisplayName(
      {
        name: item.name,
        regionalAliases: item.regionalAliases ?? [],
      },
      { region: viewerRegion },
    );
    if (isRumoredGear(item)) {
      const title = `${displayName} | ${t("rumoredItemLabel")}`;
      const description = `${t("rumoredItemDescriptionPrimary")} ${t("rumoredItemDescriptionSecondary")}`;

      return buildLocalizedMetadata(
        `/gear/${slug}`,
        {
          title,
          description,
          robots: { index: false, follow: false },
          openGraph: {
            type: "website",
            title,
            description,
            images: [],
          },
          twitter: {
            card: "summary",
            title,
            description,
            images: [],
          },
        },
        locale,
      );
    }

    const description = buildGearMetaDescription({
      gear: item,
      displayName,
      staffVerdictContent: verdict?.content ?? null,
    });
    const socialImageUrl =
      item.ogImageUrl ?? getGearDisplayImageUrl(item) ?? null;
    const images = socialImageUrl ? [{ url: socialImageUrl }] : [];

    return buildLocalizedMetadata(
      `/gear/${slug}`,
      {
        title: `${displayName} | ${t("metaTitleSuffix")}`,
        description,
        openGraph: {
          type: "website",
          title: `${displayName} | ${t("metaTitleSuffix")}`,
          description,
          images,
        },
        twitter: {
          card: "summary_large_image",
          title: `${displayName} | ${t("metaTitleSuffix")}`,
          description,
          images,
        },
      },
      locale,
    );
  } catch (err: unknown) {
    if ((err as { status?: number })?.status === 404) {
      const redirectTargetSlug = await fetchGearRedirectTargetBySlug(slug);
      if (redirectTargetSlug) {
        return generateGearPageMetadata({ locale, slug: redirectTargetSlug });
      }
      return {
        title: t("itemNotFoundTitle"),
        description: t("itemNotFoundDescription"),
        robots: { index: false, follow: false },
        openGraph: {
          title: t("itemNotFoundTitle"),
          images: [],
          description: t("itemNotFoundDescription"),
        },
      };
    }

    throw err;
  }
}
