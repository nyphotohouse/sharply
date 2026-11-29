import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { renderOgImage } from "~/app/api/og/render";
import { resolveTagPageMetadata } from "~/lib/tags/tag-page-metadata";
import { fetchPublicTagBySlug } from "~/server/tags/service";

export async function createTagOgImage(locale: string, slug: string) {
  const [tag, t] = await Promise.all([
    fetchPublicTagBySlug(slug),
    getTranslations({ locale, namespace: "tags" }),
  ]);
  if (!tag) notFound();

  const { title, description } = resolveTagPageMetadata(
    tag,
    t("tagPageDescription", { tag: tag.name }),
  );

  return renderOgImage({ title, subtitle: description });
}
