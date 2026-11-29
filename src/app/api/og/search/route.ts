import { getTranslations } from "next-intl/server";
import { defaultLocale, isLocale } from "~/i18n/config";
import { buildSearchOgCard } from "~/lib/search/search-og-card";
import { renderOgImage } from "~/app/api/og/render";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedLocale = searchParams.get("locale");
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  const query = searchParams.get("q")?.trim() ?? "";
  const t = await getTranslations({ locale, namespace: "search" });
  const { title, subtitle } = buildSearchOgCard(query || undefined, {
    defaultTitle: t("dialogTitle"),
    defaultSubtitle: t("dialogDescription"),
    querySubtitle: (value) => t("ogSearchSubtitle", { query: value }),
  });

  return renderOgImage({ title, subtitle });
}
