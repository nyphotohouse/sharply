import { getTranslations } from "next-intl/server";
import { renderOgImage } from "~/app/api/og/render";

export async function createExifViewerOgImage(locale: string) {
  const t = await getTranslations({ locale, namespace: "nav" });
  return renderOgImage({
    title: t("toolExifViewerTitle"),
    subtitle: t("toolExifViewerDescription"),
  });
}
