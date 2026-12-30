import { beforeEach, describe, expect, it, vi } from "vitest";

process.env.DATABASE_URL ??=
  "postgres://postgres:postgres@localhost:5432/sharply";
process.env.PAYLOAD_SECRET ??= "test-payload-secret";
process.env.NEXT_PUBLIC_BASE_URL ??= "http://localhost:3000";

const authMocks = vi.hoisted(() => ({
  getSessionOrThrow: vi.fn(),
}));

const gearDataMocks = vi.hoisted(() => ({
  deleteOwnershipCopy: vi.fn(),
  fetchGearColorwaysByGearId: vi.fn(),
  insertOwnershipCopyWithinLimit: vi.fn(),
  isOwned: vi.fn(),
  promoteOldestOwnershipCopy: vi.fn(),
  updateOwnershipColorway: vi.fn(),
  updateOwnershipCopyColorway: vi.fn(),
}));

const ownedItemMocks = vi.hoisted(() => ({
  fetchOwnedGearCopiesForUser: vi.fn(),
  fetchOwnedGearItemForUser: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("~/server/db", () => ({
  db: {},
}));
vi.mock("~/auth", () => ({
  auth: {},
}));
vi.mock("~/server/admin/proposals/service", () => ({
  applyTrustedContributorProposalApproval: vi.fn(),
  approveProposal: vi.fn(),
}));
vi.mock("~/server/admin/proposals/webhook", () => ({
  notifyAutoApprovedChangeRequest: vi.fn(),
  notifyChangeRequestModerators: vi.fn(),
}));
vi.mock("~/server/reviews/moderation/service", () => ({
  testReviewSafety: vi.fn(),
}));
vi.mock("~/server/reviews/summary/service", () => ({
  maybeGenerateReviewSummary: vi.fn(),
}));
vi.mock("~/server/auth", () => authMocks);
vi.mock("~/server/gear/data", () => gearDataMocks);
vi.mock("~/server/users/service", () => ownedItemMocks);

import {
  addOwnedGearCopy,
  removeOwnedGearCopy,
  updateOwnedGearColorway,
} from "~/server/gear/service";
import { MAX_OWNED_COPIES_PER_GEAR } from "~/lib/collection/owned-copies";

describe("updateOwnedGearColorway", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMocks.getSessionOrThrow.mockResolvedValue({
      user: { id: "user-1" },
    });
    gearDataMocks.isOwned.mockResolvedValue(true);
    gearDataMocks.updateOwnershipColorway.mockResolvedValue({
      gearId: "gear-1",
      userId: "user-1",
      colorwayId: "cw-1",
    });
    ownedItemMocks.fetchOwnedGearItemForUser.mockResolvedValue({
      id: "gear-1",
      thumbnailUrl: "https://cdn.example.com/silver-front.webp",
      selectedColorwayId: "cw-1",
    });
  });

  it("accepts a valid front-view colorway for an owned gear item", async () => {
    gearDataMocks.fetchGearColorwaysByGearId.mockResolvedValue([
      {
        id: "cw-1",
        frontImageUrl: "https://cdn.example.com/silver-front.webp",
      },
    ]);

    const result = await updateOwnedGearColorway({
      gearId: "gear-1",
      colorwayId: "cw-1",
    });

    expect(gearDataMocks.fetchGearColorwaysByGearId).toHaveBeenCalledWith(
      "gear-1",
    );
    expect(gearDataMocks.updateOwnershipColorway).toHaveBeenCalledWith({
      gearId: "gear-1",
      userId: "user-1",
      colorwayId: "cw-1",
    });
    expect(result).toEqual({
      item: {
        id: "gear-1",
        thumbnailUrl: "https://cdn.example.com/silver-front.webp",
        selectedColorwayId: "cw-1",
      },
    });
  });

  it("rejects colorways that do not belong to the owned gear", async () => {
    gearDataMocks.fetchGearColorwaysByGearId.mockResolvedValue([
      {
        id: "cw-2",
        frontImageUrl: "https://cdn.example.com/black-front.webp",
      },
    ]);

    await expect(
      updateOwnedGearColorway({
        gearId: "gear-1",
        colorwayId: "cw-1",
      }),
    ).rejects.toMatchObject({
      message: "INVALID_OWNERSHIP_COLORWAY",
      status: 400,
    });

    expect(gearDataMocks.updateOwnershipColorway).not.toHaveBeenCalled();
  });

  it("rejects colorways without a front view image", async () => {
    gearDataMocks.fetchGearColorwaysByGearId.mockResolvedValue([
      {
        id: "cw-1",
        frontImageUrl: null,
      },
    ]);

    await expect(
      updateOwnedGearColorway({
        gearId: "gear-1",
        colorwayId: "cw-1",
      }),
    ).rejects.toMatchObject({
      message: "OWNERSHIP_COLORWAY_FRONT_IMAGE_REQUIRED",
      status: 400,
    });

    expect(gearDataMocks.updateOwnershipColorway).not.toHaveBeenCalled();
  });

  it("rejects updates when the ownership row no longer exists", async () => {
    gearDataMocks.isOwned.mockResolvedValue(true);
    gearDataMocks.updateOwnershipColorway.mockResolvedValue(null);

    await expect(
      updateOwnedGearColorway({
        gearId: "gear-1",
        colorwayId: null,
      }),
    ).rejects.toMatchObject({
      message: "OWNERSHIP_NOT_FOUND",
      status: 404,
    });

    expect(ownedItemMocks.fetchOwnedGearItemForUser).not.toHaveBeenCalled();
  });

  it("allows clearing the ownership colorway selection", async () => {
    ownedItemMocks.fetchOwnedGearItemForUser.mockResolvedValue({
      id: "gear-1",
      thumbnailUrl: "https://cdn.example.com/default-front.webp",
      selectedColorwayId: null,
    });

    const result = await updateOwnedGearColorway({
      gearId: "gear-1",
      colorwayId: null,
    });

    expect(gearDataMocks.fetchGearColorwaysByGearId).not.toHaveBeenCalled();
    expect(gearDataMocks.updateOwnershipColorway).toHaveBeenCalledWith({
      gearId: "gear-1",
      userId: "user-1",
      colorwayId: null,
    });
    expect(result).toEqual({
      item: {
        id: "gear-1",
        thumbnailUrl: "https://cdn.example.com/default-front.webp",
        selectedColorwayId: null,
      },
    });
  });

  it("updates an extra copy's colorway without touching the primary row", async () => {
    gearDataMocks.fetchGearColorwaysByGearId.mockResolvedValue([
      { id: "cw-1", frontImageUrl: "https://cdn.example.com/silver.webp" },
    ]);
    gearDataMocks.updateOwnershipCopyColorway.mockResolvedValue({
      id: "copy-1",
    });

    await updateOwnedGearColorway({
      gearId: "gear-1",
      copyId: "copy-1",
      colorwayId: "cw-1",
    });

    expect(gearDataMocks.updateOwnershipColorway).not.toHaveBeenCalled();
    expect(gearDataMocks.updateOwnershipCopyColorway).toHaveBeenCalledWith({
      gearId: "gear-1",
      userId: "user-1",
      copyId: "copy-1",
      colorwayId: "cw-1",
    });
    expect(ownedItemMocks.fetchOwnedGearItemForUser).toHaveBeenCalledWith(
      "user-1",
      "gear-1",
      "copy-1",
    );
  });
});

describe("owned gear copies", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    authMocks.getSessionOrThrow.mockResolvedValue({
      user: { id: "user-1" },
    });
    gearDataMocks.isOwned.mockResolvedValue(true);
    gearDataMocks.insertOwnershipCopyWithinLimit.mockResolvedValue({
      status: "inserted",
      copy: { id: "copy-1" },
    });
    ownedItemMocks.fetchOwnedGearItemForUser.mockResolvedValue({
      id: "gear-1",
      ownershipCopyId: "copy-1",
    });
    ownedItemMocks.fetchOwnedGearCopiesForUser.mockResolvedValue([
      { id: "gear-1", ownershipCopyId: null },
    ]);
  });

  it("adds an extra copy of owned gear", async () => {
    const result = await addOwnedGearCopy({ gearId: "gear-1" });

    expect(gearDataMocks.insertOwnershipCopyWithinLimit).toHaveBeenCalledWith({
      userId: "user-1",
      gearId: "gear-1",
      colorwayId: null,
      maxTotalCopies: MAX_OWNED_COPIES_PER_GEAR,
    });
    expect(ownedItemMocks.fetchOwnedGearItemForUser).toHaveBeenCalledWith(
      "user-1",
      "gear-1",
      "copy-1",
    );
    expect(result).toEqual({
      item: { id: "gear-1", ownershipCopyId: "copy-1" },
    });
  });

  it("refuses to add copies of gear the user does not own", async () => {
    gearDataMocks.isOwned.mockResolvedValue(false);

    await expect(addOwnedGearCopy({ gearId: "gear-1" })).rejects.toMatchObject(
      { message: "OWNERSHIP_NOT_FOUND", status: 404 },
    );
    expect(gearDataMocks.insertOwnershipCopyWithinLimit).not.toHaveBeenCalled();
  });

  it("reports not found if ownership disappears before the transactional insert", async () => {
    gearDataMocks.insertOwnershipCopyWithinLimit.mockResolvedValue({
      status: "not_owned",
    });

    await expect(addOwnedGearCopy({ gearId: "gear-1" })).rejects.toMatchObject(
      { message: "OWNERSHIP_NOT_FOUND", status: 404 },
    );
  });

  it("enforces the per-item copy limit including the primary copy", async () => {
    gearDataMocks.insertOwnershipCopyWithinLimit.mockResolvedValue({
      status: "limit_reached",
    });

    await expect(addOwnedGearCopy({ gearId: "gear-1" })).rejects.toMatchObject(
      { message: "OWNED_COPY_LIMIT_REACHED", status: 400 },
    );
  });

  it("validates the colorway of a new copy", async () => {
    gearDataMocks.fetchGearColorwaysByGearId.mockResolvedValue([
      { id: "cw-1", frontImageUrl: null },
    ]);

    await expect(
      addOwnedGearCopy({ gearId: "gear-1", colorwayId: "cw-1" }),
    ).rejects.toMatchObject({
      message: "OWNERSHIP_COLORWAY_FRONT_IMAGE_REQUIRED",
    });
    expect(gearDataMocks.insertOwnershipCopyWithinLimit).not.toHaveBeenCalled();
  });

  it("removes an extra copy and returns the remaining copies", async () => {
    gearDataMocks.deleteOwnershipCopy.mockResolvedValue({ id: "copy-1" });

    const result = await removeOwnedGearCopy({
      gearId: "gear-1",
      copyId: "copy-1",
    });

    expect(gearDataMocks.deleteOwnershipCopy).toHaveBeenCalledWith({
      userId: "user-1",
      gearId: "gear-1",
      copyId: "copy-1",
    });
    expect(gearDataMocks.promoteOldestOwnershipCopy).not.toHaveBeenCalled();
    expect(result).toEqual({
      items: [{ id: "gear-1", ownershipCopyId: null }],
    });
  });

  it("promotes the oldest extra copy when the primary copy is removed", async () => {
    gearDataMocks.promoteOldestOwnershipCopy.mockResolvedValue({
      id: "copy-1",
    });

    await removeOwnedGearCopy({ gearId: "gear-1", copyId: null });

    expect(gearDataMocks.promoteOldestOwnershipCopy).toHaveBeenCalledWith({
      userId: "user-1",
      gearId: "gear-1",
    });
    expect(gearDataMocks.deleteOwnershipCopy).not.toHaveBeenCalled();
  });

  it("refuses to remove the last remaining copy", async () => {
    gearDataMocks.promoteOldestOwnershipCopy.mockResolvedValue(null);

    await expect(
      removeOwnedGearCopy({ gearId: "gear-1", copyId: null }),
    ).rejects.toMatchObject({ message: "LAST_OWNED_COPY", status: 400 });
    expect(ownedItemMocks.fetchOwnedGearCopiesForUser).not.toHaveBeenCalled();
  });

  it("reports missing extra copies as not found", async () => {
    gearDataMocks.deleteOwnershipCopy.mockResolvedValue(null);

    await expect(
      removeOwnedGearCopy({ gearId: "gear-1", copyId: "copy-x" }),
    ).rejects.toMatchObject({ message: "OWNERSHIP_NOT_FOUND", status: 404 });
  });
});
