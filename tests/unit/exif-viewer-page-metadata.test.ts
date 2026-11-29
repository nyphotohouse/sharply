import { describe, expect, it, vi } from "vitest";
import { buildDefaultOgImageUrl } from "~/lib/seo/default-og-image";

vi.mock(
  "~/app/[locale]/(pages)/(tools)/exif-viewer/_components/exif-preview-trigger",
  () => ({
    default: () => null,
  }),
);

vi.mock("~/app/[locale]/(pages)/(tools)/exif-viewer/client", () => ({
  default: () => null,
}));

vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) =>
    key === "toolExifViewerTitle"
      ? "Shutter count and EXIF viewer"
      : "Inspect photo metadata.",
}));

import { generateMetadata } from "~/app/[locale]/(pages)/(tools)/exif-viewer/page";

describe("exif viewer page metadata", () => {
  it("uses localized tool metadata and inherits the default image", async () => {
    const baseUrl =
      process.env.NEXT_PUBLIC_BASE_URL ?? "https://www.sharplyphoto.com";
    const metadata = await generateMetadata({
      params: Promise.resolve({ locale: "en" }),
    });

    expect(metadata.openGraph?.images).toEqual([buildDefaultOgImageUrl(baseUrl)]);
    expect(metadata.twitter?.images).toEqual([buildDefaultOgImageUrl(baseUrl)]);
    expect(metadata.openGraph?.title).toBe("Shutter count and EXIF viewer");
    expect(metadata.openGraph?.description).toBe("Inspect photo metadata.");
  });
});
