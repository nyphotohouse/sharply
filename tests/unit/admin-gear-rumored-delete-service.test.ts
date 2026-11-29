import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  rows: [] as Array<{ id: string; publicationState: string }>,
  lockMode: undefined as string | undefined,
}));

const authMocks = vi.hoisted(() => ({
  getSessionOrThrow: vi.fn(),
}));

const adminGearDataMocks = vi.hoisted(() => ({
  checkGearCreationData: vi.fn(),
  createGearData: vi.fn(),
  deleteGearData: vi.fn(),
  fetchAdminGearItemsData: vi.fn(),
  fetchGearOgBackfillCandidatesData: vi.fn(),
  performFuzzySearch: vi.fn(),
  renameGearData: vi.fn(),
  updateGearOgImageData: vi.fn(),
  updateGearLeftViewData: vi.fn(),
  updateGearPublicationStateData: vi.fn(),
  updateGearRearViewData: vi.fn(),
  updateGearRightViewData: vi.fn(),
  updateGearThumbnailData: vi.fn(),
  updateGearTopViewData: vi.fn(),
  updateLensOpticsBackfillData: vi.fn(),
}));

const dbMocks = vi.hoisted(() => ({
  transaction: vi.fn(),
  insert: vi.fn(),
}));

const cacheMocks = vi.hoisted(() => ({
  invalidateCatalog: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("drizzle-orm", () => ({
  and: vi.fn((...values: unknown[]) => values),
  eq: vi.fn((...values: unknown[]) => values),
  inArray: vi.fn(),
}));
vi.mock("~/lib/auth/auth-helpers", () => ({ requireRole: () => true }));
vi.mock("~/server/auth", () => authMocks);
vi.mock("~/server/db", () => ({ db: dbMocks }));
vi.mock("~/server/db/schema", () => ({
  auditLogs: { table: "audit_logs" },
  brands: {},
  gear: { id: "gear.id", publicationState: "gear.publicationState" },
  gearAliases: {},
  gearEdits: {},
}));
vi.mock("~/server/admin/gear/data", () => adminGearDataMocks);
vi.mock("~/server/gear/data", () => ({
  clearImageRequestsForGear: vi.fn(),
  getGearIdBySlug: vi.fn(),
}));
vi.mock("~/server/developer-api/cache", () => ({
  invalidateDeveloperApiCatalogCache: cacheMocks.invalidateCatalog,
}));
vi.mock("~/server/gear-image-review/service", () => ({
  reviewGearImageUpload: vi.fn(),
}));

import { deleteRumoredGearService } from "~/server/admin/gear/service";

describe("deleteRumoredGearService", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.rows = [];
    state.lockMode = undefined;
    authMocks.getSessionOrThrow.mockResolvedValue({
      user: { id: "admin-1", role: "ADMIN" },
    });

    const query = {
      from: vi.fn(() => query),
      where: vi.fn(() => query),
      limit: vi.fn(() => query),
      for: vi.fn(async (mode: string) => {
        state.lockMode = mode;
        return state.rows;
      }),
    };
    const auditTx = {
      insert: vi.fn(() => ({ values: vi.fn(async () => undefined) })),
    };
    const tx = {
      select: vi.fn(() => query),
      transaction: vi.fn(async (callback: unknown) =>
        (callback as (transaction: unknown) => unknown)(auditTx),
      ),
    };
    dbMocks.transaction.mockImplementation(async (callback: unknown) =>
      (callback as (transaction: unknown) => unknown)(tx),
    );
    adminGearDataMocks.deleteGearData.mockResolvedValue({
      id: "rumor-id",
      slug: "old-camera",
    });
  });

  it("locks and checks rumor state before deleting and auditing", async () => {
    state.rows = [{ id: "rumor-id", publicationState: "RUMORED" }];

    await expect(deleteRumoredGearService("rumor-id")).resolves.toEqual({
      id: "rumor-id",
      slug: "old-camera",
    });

    expect(state.lockMode).toBe("update");
    expect(adminGearDataMocks.deleteGearData).toHaveBeenCalledWith(
      "rumor-id",
      expect.any(Object),
    );
    expect(cacheMocks.invalidateCatalog).toHaveBeenCalledOnce();
  });

  it("does not delete or invalidate a gear item that is no longer rumored", async () => {
    state.rows = [{ id: "rumor-id", publicationState: "PUBLISHED" }];

    await expect(deleteRumoredGearService("rumor-id")).rejects.toMatchObject({
      status: 404,
    });

    expect(state.lockMode).toBe("update");
    expect(adminGearDataMocks.deleteGearData).not.toHaveBeenCalled();
    expect(cacheMocks.invalidateCatalog).not.toHaveBeenCalled();
  });
});
