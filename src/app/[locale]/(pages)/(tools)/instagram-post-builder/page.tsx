import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { buildLocalizedMetadata } from "~/lib/seo/metadata";
import InstagramPostBuilderPage from "./client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  const title = t("toolInstagramPostBuilderTitle");
  const description = t("toolInstagramPostBuilderDescription");
  const imageUrl = `/api/og/instagram-post-builder?${new URLSearchParams({ locale })}`;
  return buildLocalizedMetadata(
    "/instagram-post-builder",
    {
      title,
      description,
      openGraph: {
        title,
        description,
        images: [imageUrl],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [imageUrl],
      },
    },
    locale,
  );
}

export default function Page() {
  return <InstagramPostBuilderPage />;
}
