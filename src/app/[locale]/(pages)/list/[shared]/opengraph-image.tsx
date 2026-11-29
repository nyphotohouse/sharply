import { createSharedListOgImage } from "./og-image-response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const alt = "Shared gear list on Sharply";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function SharedListOgImage({
  params,
}: {
  params: Promise<{ locale: string; shared: string }>;
}) {
  const { locale, shared } = await params;
  return createSharedListOgImage(locale, shared);
}
