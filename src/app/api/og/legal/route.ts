import { defaultLocale, isLocale } from "~/i18n/config";
import { getLegalOgTitle } from "~/lib/seo/legal-og";
import { renderOgImage } from "../render";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const page = searchParams.get("page");
  if (page !== "privacy-policy" && page !== "terms-of-service") {
    return new Response(null, { status: 404 });
  }

  const requestedLocale = searchParams.get("locale");
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;

  return renderOgImage({
    title: await getLegalOgTitle(page, locale),
    subtitle: "sharplyphoto.com",
  });
}
