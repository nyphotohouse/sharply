import { getTranslations } from "next-intl/server";
import { defaultLocale, isLocale } from "~/i18n/config";
import { renderOgImage } from "../render";
import { createNewsOgImage } from "./response";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get("slug");

  const requestedLocale = searchParams.get("locale");
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  if (slug !== null) {
    if (!slug) return new Response(null, { status: 404 });
    return createNewsOgImage(locale, slug);
  }

  const t = await getTranslations({ locale, namespace: "newsPage" });
  return renderOgImage({
    title: t("metaTitle"),
    subtitle: t("metaDescription"),
  });
}
