import { getTranslations } from "next-intl/server";
import { renderOgImage } from "~/app/api/og/render";
import { fetchGearBySlug } from "~/server/gear/service";
import { getReviewBySlug } from "~/server/payload/service";

export async function createReviewOgImage(locale: string, slug: string) {
  const t = await getTranslations({ locale, namespace: "reviewPage" });
  const review = await getReviewBySlug(slug).catch(() => null);

  if (!review) {
    return renderOgImage({
      title: t("reviewNotFoundTitle"),
      subtitle: t("reviewNotFoundDescription"),
    });
  }

  const gearItem = await fetchGearBySlug(review.review_gear_item);

  return renderOgImage({
    title: t("reviewTitle", { name: gearItem.name }),
    subtitle: review.review_summary || review.title,
  });
}
