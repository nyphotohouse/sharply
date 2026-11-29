export type SearchOgCardCopy = {
  defaultTitle: string;
  defaultSubtitle: string;
  querySubtitle: (query: string) => string;
};

export function buildSearchOgCard(
  query: string | undefined,
  copy: SearchOgCardCopy,
) {
  return query
    ? {
        title: `“${query}”`,
        subtitle: copy.querySubtitle(query),
      }
    : {
        title: copy.defaultTitle,
        subtitle: copy.defaultSubtitle,
      };
}

export function buildSearchOgImagePath(locale: string, query?: string) {
  const params = new URLSearchParams({ locale });
  if (query) params.set("q", query);
  return `/api/og/search?${params.toString()}`;
}
