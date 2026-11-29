import type { Metadata } from "next";
import { defaultLocale, isLocale, type Locale } from "~/i18n/config";
import { localizePathname } from "~/i18n/routing";

export const DEFAULT_OG_IMAGE_PATH = "/opengraph-image";

export function buildDefaultOgImageUrl(
  baseUrl: string,
  locale: Locale = defaultLocale,
) {
  return new URL(localizePathname(DEFAULT_OG_IMAGE_PATH, locale), baseUrl).toString();
}

export function withDefaultOgImages(
  metadata: Metadata,
  locale: string = defaultLocale,
): Metadata {
  const resolvedLocale = isLocale(locale) ? locale : defaultLocale;
  const defaultImage = buildDefaultOgImageUrl(
    "https://www.sharplyphoto.com",
    resolvedLocale,
  );

  return {
    ...metadata,
    openGraph: metadata.openGraph
      ? {
          ...metadata.openGraph,
          images: metadata.openGraph.images ?? [defaultImage],
        }
      : undefined,
    twitter: metadata.twitter
      ? {
          ...metadata.twitter,
          images: metadata.twitter.images ?? [defaultImage],
        }
      : undefined,
  };
}
