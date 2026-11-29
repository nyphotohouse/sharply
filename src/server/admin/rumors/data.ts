import "server-only";

import { and, count, desc, eq, ilike, isNull, or } from "drizzle-orm";
import { GEAR_PUBLICATION_STATES } from "~/lib/gear/publication-state";
import { normalizeFuzzyTokens } from "~/lib/utils/fuzzy";
import { db } from "~/server/db";
import { brands, gear } from "~/server/db/schema";

export interface FetchRumoredGearParams {
  limit: number;
  offset: number;
  q?: string;
}

const rumorSelect = {
  id: gear.id,
  name: gear.name,
  slug: gear.slug,
  gearType: gear.gearType,
  createdAt: gear.createdAt,
  brandName: brands.name,
};

export async function fetchRumoredGearData(params: FetchRumoredGearParams) {
  const tokens = normalizeFuzzyTokens((params.q ?? "").trim());
  const filters = [
    eq(gear.publicationState, GEAR_PUBLICATION_STATES.RUMORED),
    isNull(gear.redirectGearId),
    ...tokens.map((token) =>
      or(
        ilike(gear.name, `%${token}%`),
        ilike(gear.slug, `%${token}%`),
        ilike(brands.name, `%${token}%`),
      ),
    ),
  ];
  const where = and(...filters);
  const itemsQuery = db
    .select(rumorSelect)
    .from(gear)
    .innerJoin(brands, eq(brands.id, gear.brandId));
  const countQuery = db
    .select({ count: count() })
    .from(gear)
    .innerJoin(brands, eq(brands.id, gear.brandId));

  const [items, countRows] = await Promise.all([
    itemsQuery
      .where(where)
      .orderBy(desc(gear.createdAt))
      .limit(params.limit)
      .offset(params.offset),
    countQuery.where(where),
  ]);

  return { items, totalCount: Number(countRows[0]?.count ?? 0) };
}

export async function redirectRumoredGearData(params: {
  rumorId: string;
  targetGearId: string;
}) {
  return db.transaction(async (tx) => {
    const [rumor] = await tx
      .select({
        id: gear.id,
        slug: gear.slug,
        publicationState: gear.publicationState,
      })
      .from(gear)
      .where(eq(gear.id, params.rumorId))
      .limit(1);

    if (rumor?.publicationState !== GEAR_PUBLICATION_STATES.RUMORED) {
      throw Object.assign(new Error("Rumored gear item not found"), {
        status: 404,
      });
    }
    if (rumor.id === params.targetGearId) {
      throw Object.assign(new Error("A rumor cannot redirect to itself"), {
        status: 400,
      });
    }

    const [target] = await tx
      .select({ id: gear.id, slug: gear.slug })
      .from(gear)
      .where(
        and(
          eq(gear.id, params.targetGearId),
          eq(gear.publicationState, GEAR_PUBLICATION_STATES.PUBLISHED),
        ),
      )
      .limit(1);
    if (!target) {
      throw Object.assign(new Error("Published redirect target not found"), {
        status: 400,
      });
    }

    await tx
      .update(gear)
      .set({
        redirectGearId: target.id,
        publicationState: GEAR_PUBLICATION_STATES.HIDDEN,
        updatedAt: new Date(),
      })
      .where(eq(gear.id, rumor.id));

    return { sourceSlug: rumor.slug, targetSlug: target.slug };
  });
}

export async function assertRumoredGearDeletableData(gearId: string) {
  const [row] = await db
    .select({ publicationState: gear.publicationState })
    .from(gear)
    .where(eq(gear.id, gearId))
    .limit(1);
  if (row?.publicationState !== GEAR_PUBLICATION_STATES.RUMORED) {
    throw Object.assign(new Error("Rumored gear item not found"), {
      status: 404,
    });
  }
}

export type RumoredGearRow = Awaited<
  ReturnType<typeof fetchRumoredGearData>
>["items"][number];
