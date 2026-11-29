import { getTranslations } from "next-intl/server";
import { renderOgImage } from "~/app/api/og/render";

export const runtime = "nodejs";
export const revalidate = 86400;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "home" });
  const title = [
    t("heroTitleLine1"),
    t("heroTitleLine2LeadIn"),
    t("heroTitleRotatingWords.easy"),
  ]
    .filter(Boolean)
    .join(" ")
    .replace(/[\p{P}\s]+$/u, "");

  return renderOgImage({
    title,
    subtitle: "sharplyphoto.com",
    titleAlignment: "center",
  });
}
