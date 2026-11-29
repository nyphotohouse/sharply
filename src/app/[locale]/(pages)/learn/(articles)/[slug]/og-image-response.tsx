import { getTranslations } from "next-intl/server";
import { renderOgImage } from "~/app/api/og/render";
import { getLearnPageBySlug } from "~/server/payload/service";

export async function createLearnOgImage(locale: string, slug: string) {
  const [page, t] = await Promise.all([
    getLearnPageBySlug(slug),
    getTranslations({ locale, namespace: "learnArticlePage" }),
  ]);

  return renderOgImage({
    title: page?.title ?? t("metaTitle"),
    subtitle: page?.excerpt || t("metaDescription"),
  });
}
