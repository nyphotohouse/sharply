import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { withDefaultOgImages } from "~/lib/seo/default-og-image";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return withDefaultOgImages(
    {
      title: "Bulk Create",
      openGraph: { title: "Bulk Create" },
    },
    locale,
  );
}

export default function Page() {
  redirect("/admin/gear");
}
