import { getTranslations } from "next-intl/server";
import { renderOgImage } from "~/app/api/og/render";

export async function createInstagramPostBuilderOgImage(locale: string) {
  const t = await getTranslations({ locale, namespace: "nav" });
  return renderOgImage({
    title: t("toolInstagramPostBuilderTitle"),
    subtitle: t("toolInstagramPostBuilderDescription"),
  });
}
