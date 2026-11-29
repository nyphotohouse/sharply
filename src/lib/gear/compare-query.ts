export function getGearSlugsFromCompareParams(searchParams: URLSearchParams) {
  const seen = new Set<string>();
  const slugs: string[] = [];

  for (const raw of searchParams.getAll("i")) {
    const slug = raw.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    slugs.push(slug);
    if (slugs.length === 2) break;
  }

  return slugs;
}
