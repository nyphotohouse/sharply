import { describe, expect, it } from "vitest";
import {
  buildSearchOgCard,
  buildSearchOgImagePath,
} from "~/lib/search/search-og-card";

describe("search OG card", () => {
  const copy = {
    defaultTitle: "Search gear",
    defaultSubtitle: "Find photography gear on Sharply.",
    querySubtitle: (query: string) =>
      `Search for “${query}” and other gear on sharplyphoto.com.`,
  };

  it("uses the query as the title and keeps the subtitle generic", () => {
    expect(buildSearchOgCard("compact full-frame", copy)).toEqual({
      title: "“compact full-frame”",
      subtitle:
        "Search for “compact full-frame” and other gear on sharplyphoto.com.",
    });
    expect(buildSearchOgImagePath("en", "compact full-frame")).toBe(
      "/api/og/search?locale=en&q=compact+full-frame",
    );
  });

  it("uses localized defaults when there is no query", () => {
    expect(buildSearchOgCard(undefined, copy)).toEqual({
      title: "Search gear",
      subtitle: "Find photography gear on Sharply.",
    });
    expect(buildSearchOgImagePath("ja")).toBe("/api/og/search?locale=ja");
  });
});
