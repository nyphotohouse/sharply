import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  selectRows: [] as unknown[][],
  updateValues: [] as Record<string, unknown>[],
  updateResults: [] as unknown[][],
  db: {
    transaction: vi.fn(),
    select: vi.fn(),
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("drizzle-orm", () => ({
  and: vi.fn((...values: unknown[]) => values),
  count: vi.fn(() => "count"),
  desc: vi.fn(),
  eq: vi.fn((...values: unknown[]) => values),
  ilike: vi.fn((...values: unknown[]) => values),
  isNull: vi.fn((value: unknown) => value),
  or: vi.fn((...values: unknown[]) => values),
}));
vi.mock("~/server/db", () => ({ db: mocks.db }));
vi.mock("~/server/db/schema", () => ({
  brands: { id: "brands.id", name: "brands.name" },
  gear: {
    id: "gear.id",
    name: "gear.name",
    slug: "gear.slug",
    gearType: "gear.gearType",
    createdAt: "gear.createdAt",
    brandId: "gear.brandId",
    publicationState: "gear.publicationState",
    redirectGearId: "gear.redirectGearId",
    updatedAt: "gear.updatedAt",
  },
}));

import { redirectRumoredGearData } from "~/server/admin/rumors/data";
import { fetchRumoredGearData } from "~/server/admin/rumors/data";

function makeTransaction() {
  const update = vi.fn((values: Record<string, unknown>) => {
    mocks.updateValues.push(values);
    return {
      where: vi.fn(() => ({
        returning: vi.fn(async () =>
          mocks.updateResults.length ? mocks.updateResults.shift() : [{ id: "rumor-id" }],
        ),
      })),
    };
  });
  const tx = {
    select: vi.fn(() => ({
      from: vi.fn(() => ({
        where: vi.fn(() => ({
          limit: vi.fn(async () => mocks.selectRows.shift() ?? []),
        })),
      })),
    })),
    update: vi.fn(() => ({ set: update })),
  };
  mocks.db.transaction.mockImplementation(async (callback: unknown) =>
    (callback as (transaction: unknown) => Promise<unknown>)(tx),
  );
  return { tx, update };
}

describe("redirectRumoredGearData", () => {
  beforeEach(() => {
    mocks.selectRows = [];
    mocks.updateValues = [];
    mocks.updateResults = [];
    mocks.db.transaction.mockReset();
    mocks.db.select.mockReset();
  });

  it("lists only active rumors with the requested search and page window", async () => {
    const whereCalls: unknown[] = [];
    const itemRows = [
      {
        id: "rumor-id",
        name: "Nikon Z camera",
        slug: "nikon-z-camera",
        gearType: "CAMERA",
        createdAt: new Date("2026-01-01T00:00:00Z"),
        brandName: "Nikon",
      },
    ];
    mocks.db.select.mockImplementation((selection) => {
      const isCount = Boolean(selection.count);
      const builder = {
        from: vi.fn(() => builder),
        innerJoin: vi.fn(() => builder),
        where: vi.fn((condition) => {
          whereCalls.push(condition);
          return isCount ? Promise.resolve([{ count: "21" }]) : builder;
        }),
        orderBy: vi.fn(() => builder),
        limit: vi.fn(() => builder),
        offset: vi.fn(async () => itemRows),
      };
      return builder;
    });

    const result = await fetchRumoredGearData({
      limit: 10,
      offset: 20,
      q: "Nikon",
    });

    expect(result).toEqual({ items: itemRows, totalCount: 21 });
    expect(mocks.db.select).toHaveBeenCalledTimes(2);
    expect(whereCalls).toHaveLength(2);
    expect(whereCalls[0]).toEqual(
      expect.arrayContaining([
        ["gear.publicationState", "RUMORED"],
        "gear.redirectGearId",
      ]),
    );
    expect(JSON.stringify(whereCalls[0])).toContain("nikon");
    expect(mocks.db.select.mock.results[0]?.value.limit).toHaveBeenCalledWith(
      10,
    );
    expect(mocks.db.select.mock.results[0]?.value.offset).toHaveBeenCalledWith(
      20,
    );
  });

  it("hides a rumor and stores the published redirect target", async () => {
    const { update } = makeTransaction();
    mocks.selectRows = [
      [{ id: "rumor-id", slug: "old-camera", publicationState: "RUMORED" }],
      [{ id: "target-id", slug: "new-camera" }],
    ];

    await expect(
      redirectRumoredGearData({
        rumorId: "rumor-id",
        targetGearId: "target-id",
      }),
    ).resolves.toEqual({ sourceSlug: "old-camera", targetSlug: "new-camera" });
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        redirectGearId: "target-id",
        publicationState: "HIDDEN",
        updatedAt: expect.any(Date),
      }),
    );
  });

  it("rejects non-rumors and unpublished redirect targets", async () => {
    const first = makeTransaction();
    mocks.selectRows = [
      [{ id: "source", slug: "source", publicationState: "PUBLISHED" }],
    ];
    await expect(
      redirectRumoredGearData({ rumorId: "source", targetGearId: "target" }),
    ).rejects.toMatchObject({ status: 404 });
    expect(first.update).not.toHaveBeenCalled();

    const second = makeTransaction();
    mocks.selectRows = [
      [{ id: "source", slug: "source", publicationState: "RUMORED" }],
      [],
    ];
    await expect(
      redirectRumoredGearData({ rumorId: "source", targetGearId: "target" }),
    ).rejects.toMatchObject({ status: 400 });
    expect(second.update).not.toHaveBeenCalled();
  });

  it("rejects self redirects", async () => {
    makeTransaction();
    mocks.selectRows = [
      [{ id: "same", slug: "same", publicationState: "RUMORED" }],
    ];
    await expect(
      redirectRumoredGearData({ rumorId: "same", targetGearId: "same" }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("rejects a concurrent redirect if the rumor is no longer rumored", async () => {
    const { update } = makeTransaction();
    mocks.selectRows = [
      [{ id: "rumor-id", slug: "old-camera", publicationState: "RUMORED" }],
      [{ id: "target-id", slug: "new-camera" }],
    ];
    mocks.updateResults = [[]];

    await expect(
      redirectRumoredGearData({
        rumorId: "rumor-id",
        targetGearId: "target-id",
      }),
    ).rejects.toMatchObject({ status: 404 });
    expect(update).toHaveBeenCalledTimes(1);
  });
});
