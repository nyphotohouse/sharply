import { getTranslations } from "next-intl/server";
import { defaultLocale, isLocale } from "~/i18n/config";
import { renderOgImage } from "~/app/api/og/render";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedLocale = searchParams.get("locale");
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  const t = await getTranslations({ locale, namespace: "search" });
  return renderOgImage({
    title: t("dialogTitle"),
    subtitle: t("dialogDescription"),
  });
}
