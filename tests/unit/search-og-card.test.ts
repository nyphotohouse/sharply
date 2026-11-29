import { expect, it, vi } from "vitest";
import { GET } from "~/app/api/og/search/route";

const { renderOgImage, getTranslations } = vi.hoisted(() => ({
  renderOgImage: vi.fn(),
  getTranslations: vi.fn(async () => (key: string) => key),
}));

vi.mock("~/app/api/og/render", () => ({ renderOgImage }));
vi.mock("next-intl/server", () => ({ getTranslations }));

it("ignores queries on old search image URLs and keeps the requested locale", async () => {
  await GET(new Request("https://example.com/api/og/search?locale=fr&q=user+text"));
  expect(getTranslations).toHaveBeenCalledWith({ locale: "fr", namespace: "search" });
  expect(renderOgImage).toHaveBeenCalledWith({
    title: "dialogTitle",
    subtitle: "dialogDescription",
  });
});
