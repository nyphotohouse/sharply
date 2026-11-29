import { createReviewOgImage } from "./og-image-response";

export const runtime = "nodejs";
export const revalidate = 3600;
export const alt = "Editorial gear review on Sharply";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpenGraphImage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  return createReviewOgImage(locale, slug);
}
