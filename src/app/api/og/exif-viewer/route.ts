import { defaultLocale, isLocale } from "~/i18n/config";
import { createExifViewerOgImage } from "./response";

export const runtime = "nodejs";
export const revalidate = 3600;

export async function GET(request: Request) {
  const requestedLocale = new URL(request.url).searchParams.get("locale");
  const locale = isLocale(requestedLocale) ? requestedLocale : defaultLocale;
  return createExifViewerOgImage(locale);
}
