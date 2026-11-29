import { getTranslations } from "next-intl/server";
import { defaultLocale, isLocale } from "~/i18n/config";
import { renderOgImage } from "../render";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const requestedLocale = new URL(request.url).searchParams.get("locale");
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  const t = await getTranslations({ locale, namespace: "nav" });

  return renderOgImage({
    title: t("gearContributeTitle"),
    subtitle: t("gearContributeDescription"),
  });
}
