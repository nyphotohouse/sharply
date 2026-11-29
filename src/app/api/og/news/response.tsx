import { getTranslations } from "next-intl/server";
import { renderOgImage } from "~/app/api/og/render";
import { getNewsPostBySlug } from "~/server/payload/service";

export async function createNewsOgImage(locale: string, slug: string) {
  const [page, t] = await Promise.all([
    getNewsPostBySlug(slug),
    getTranslations({ locale, namespace: "newsPage" }),
  ]);

  if (!page) return new Response(null, { status: 404 });

  return renderOgImage({
    title: page.title,
    subtitle: page.excerpt || t("metaDescription"),
  });
}
