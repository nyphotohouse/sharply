import { getTranslations } from "next-intl/server";
import { defaultLocale, isLocale } from "~/i18n/config";
import { getGearSlugsFromCompareParams } from "~/lib/gear/compare-query";
import { GetGearDisplayName } from "~/lib/gear/naming";
import { renderOgImage } from "~/app/api/og/render";
import { fetchGearBySlug } from "~/server/gear/service";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedLocale = searchParams.get("locale");
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  const t = await getTranslations({ locale, namespace: "nav" });
  const slugs = getGearSlugsFromCompareParams(searchParams);
  const gearItems = await Promise.all(
    slugs.map((slug) => fetchGearBySlug(slug).catch(() => null)),
  );
  const names = gearItems.map((item, index) =>
    item
      ? GetGearDisplayName({
          name: item.name,
          regionalAliases: item.regionalAliases ?? [],
        })
      : (slugs[index] ?? ""),
  );
  const title =
    names.length === 2
      ? `${names[0]} vs\n${names[1]}`
      : (names[0] ?? t("toolCompareTitle"));

  return renderOgImage({
    title,
    subtitle: t("toolCompareDescription"),
  });
}
