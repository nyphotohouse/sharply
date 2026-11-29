import { getTranslations } from "next-intl/server";
import { buildLocalizedMetadata } from "./metadata";

export const legalPages = {
  "privacy-policy": "privacyPolicy",
  "terms-of-service": "termsOfService",
} as const;

export type LegalPage = keyof typeof legalPages;

export async function getLegalOgTitle(page: LegalPage, locale: string) {
  const t = await getTranslations({ locale, namespace: "nav" });
  return t(legalPages[page]);
}

export async function buildLegalMetadata(page: LegalPage, locale: string) {
  const title = await getLegalOgTitle(page, locale);
  const imageUrl = `/api/og/legal?${new URLSearchParams({ page, locale })}`;

  return buildLocalizedMetadata(
    `/${page}`,
    {
      title,
      openGraph: { title, images: [imageUrl] },
      twitter: { card: "summary_large_image", title, images: [imageUrl] },
    },
    locale,
  );
}
