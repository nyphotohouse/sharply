import { describe, expect, it } from "vitest";
import { buildDefaultOgImageUrl } from "~/lib/seo/default-og-image";
import { buildLocalizedMetadata } from "~/lib/seo/metadata";

const BASE = "https://www.sharplyphoto.com";

describe("buildLocalizedMetadata", () => {
  it("emits a self-referential canonical for the default locale", () => {
    const metadata = buildLocalizedMetadata("/about", {});
    expect(metadata.alternates?.canonical).toBe(`${BASE}/about`);
  });

  it("emits a self-referential canonical for non-default locales", () => {
    const metadata = buildLocalizedMetadata("/about", {}, "ja");
    expect(metadata.alternates?.canonical).toBe(`${BASE}/ja/about`);
  });

  it("keeps hreflang alternates for every locale with x-default on en", () => {
    const metadata = buildLocalizedMetadata("/about", {}, "de");
    const languages = metadata.alternates?.languages as Record<string, string>;
    expect(languages.en).toBe(`${BASE}/about`);
    expect(languages.de).toBe(`${BASE}/de/about`);
    expect(languages.ja).toBe(`${BASE}/ja/about`);
    expect(languages["x-default"]).toBe(`${BASE}/about`);
  });

  it("falls back to the default locale for unknown locale strings", () => {
    const metadata = buildLocalizedMetadata("/about", {}, "xx");
    expect(metadata.alternates?.canonical).toBe(`${BASE}/about`);
  });

  it("localizes the open graph url and locale when openGraph is provided", () => {
    const metadata = buildLocalizedMetadata(
      "/about",
      { openGraph: { title: "About" } },
      "fr",
    );
    expect(metadata.openGraph?.url).toBe(`${BASE}/fr/about`);
    expect(metadata.openGraph?.images).toEqual([
      buildDefaultOgImageUrl(BASE, "fr"),
    ]);
    expect(
      (metadata.openGraph as Record<string, unknown> | undefined)?.locale,
    ).toBe("fr_FR");
  });

  it("preserves an explicitly provided open graph url", () => {
    const metadata = buildLocalizedMetadata(
      "/about",
      { openGraph: { url: "https://example.com/custom" } },
      "fr",
    );
    expect(metadata.openGraph?.url).toBe("https://example.com/custom");
  });

  it("adds fallback images to page metadata overrides for both platforms", () => {
    const metadata = buildLocalizedMetadata(
      "/about",
      {
        title: "About",
        description: "About Sharply",
        openGraph: { title: "About" },
        twitter: { card: "summary_large_image", title: "About" },
      },
      "ja",
    );

    expect(metadata.openGraph?.images).toEqual([
      buildDefaultOgImageUrl(BASE, "ja"),
    ]);
    expect(metadata.twitter?.images).toEqual([
      buildDefaultOgImageUrl(BASE, "ja"),
    ]);
  });

  it("preserves explicit page images and intentionally empty image lists", () => {
    const productImage = "https://cdn.example.com/product.png";
    const productMetadata = buildLocalizedMetadata(
      "/gear/camera",
      {
        openGraph: { images: [{ url: productImage }] },
        twitter: { card: "summary_large_image", images: [productImage] },
      },
      "en",
    );
    const imageFreeMetadata = buildLocalizedMetadata(
      "/gear/rumored-camera",
      {
        openGraph: { images: [] },
        twitter: { card: "summary_large_image", images: [] },
      },
      "en",
    );

    expect(productMetadata.openGraph?.images).toEqual([{ url: productImage }]);
    expect(productMetadata.twitter?.images).toEqual([productImage]);
    expect(imageFreeMetadata.openGraph?.images).toEqual([]);
    expect(imageFreeMetadata.twitter?.images).toEqual([]);
  });

  it("omits social metadata keys so the homepage inherits the layout defaults", () => {
    const metadata = buildLocalizedMetadata("/", {}, "fr");
    expect(metadata).not.toHaveProperty("openGraph");
    expect(metadata).not.toHaveProperty("twitter");
  });
});
