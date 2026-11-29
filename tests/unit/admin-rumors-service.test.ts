import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  fetchRumoredGearData: vi.fn(),
  redirectRumoredGearData: vi.fn(),
  deleteRumoredGearService: vi.fn(),
  session: { user: { role: "ADMIN" as string } },
}));

vi.mock("server-only", () => ({}));
vi.mock("~/server/auth", () => ({
  getSessionOrThrow: vi.fn(async () => mocks.session),
}));
vi.mock("~/server/admin/rumors/data", () => ({
  fetchRumoredGearData: mocks.fetchRumoredGearData,
  redirectRumoredGearData: mocks.redirectRumoredGearData,
}));
vi.mock("~/server/admin/gear/service", () => ({
  deleteRumoredGearService: mocks.deleteRumoredGearService,
}));

import {
  fetchRumoredGearAdmin,
  deleteRumoredGearAdmin,
  redirectRumoredGearAdmin,
} from "~/server/admin/rumors/service";

describe("admin rumors service", () => {
  beforeEach(() => {
    mocks.session.user.role = "ADMIN";
    mocks.fetchRumoredGearData.mockReset();
    mocks.redirectRumoredGearData.mockReset();
    mocks.deleteRumoredGearService.mockReset();
  });

  it("allows admins and bounds the rumor list query", async () => {
    mocks.fetchRumoredGearData.mockResolvedValue({ items: [], totalCount: 0 });

    await fetchRumoredGearAdmin({ limit: 20, offset: 40, q: " Nikon " });

    expect(mocks.fetchRumoredGearData).toHaveBeenCalledWith({
      limit: 20,
      offset: 40,
      q: "Nikon",
    });
  });

  it("allows superadmins to redirect rumors", async () => {
    mocks.session.user.role = "SUPERADMIN";
    mocks.redirectRumoredGearData.mockResolvedValue({
      sourceSlug: "rumored-camera",
      targetSlug: "camera-x",
    });

    await expect(
      redirectRumoredGearAdmin({
        rumorId: "rumor-id",
        targetGearId: "target-id",
      }),
    ).resolves.toEqual({
      sourceSlug: "rumored-camera",
      targetSlug: "camera-x",
    });
  });

  it("uses the atomic rumored-gear delete path", async () => {
    mocks.deleteRumoredGearService.mockResolvedValue({ slug: "old-camera" });

    await deleteRumoredGearAdmin("rumor-id");

    expect(mocks.deleteRumoredGearService).toHaveBeenCalledWith("rumor-id");
  });

  it("rejects non-admin access before reading or mutating data", async () => {
    mocks.session.user.role = "EDITOR";

    await expect(
      fetchRumoredGearAdmin({ limit: 20, offset: 0 }),
    ).rejects.toMatchObject({
      status: 401,
    });
    await expect(
      redirectRumoredGearAdmin({
        rumorId: "rumor-id",
        targetGearId: "target-id",
      }),
    ).rejects.toMatchObject({ status: 401 });
    expect(mocks.fetchRumoredGearData).not.toHaveBeenCalled();
    expect(mocks.redirectRumoredGearData).not.toHaveBeenCalled();
    expect(mocks.deleteRumoredGearService).not.toHaveBeenCalled();
  });

  it("rejects invalid pagination and redirect input", async () => {
    await expect(
      fetchRumoredGearAdmin({ limit: 1000, offset: -1 }),
    ).rejects.toThrow();
    await expect(
      redirectRumoredGearAdmin({ rumorId: "", targetGearId: "target-id" }),
    ).rejects.toThrow();
    expect(mocks.fetchRumoredGearData).not.toHaveBeenCalled();
    expect(mocks.redirectRumoredGearData).not.toHaveBeenCalled();
  });
});
