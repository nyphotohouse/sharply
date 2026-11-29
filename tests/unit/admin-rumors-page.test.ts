import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getSession: vi.fn(),
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT:${path}`);
  }),
}));

vi.mock("~/auth", () => ({ auth: { api: { getSession: mocks.getSession } } }));
vi.mock("next/headers", () => ({ headers: vi.fn(async () => new Headers()) }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("~/app/[locale]/(admin)/admin/rumors/rumors-table", () => ({
  RumorsTable: () => null,
}));

import AdminRumorsPage from "~/app/[locale]/(admin)/admin/rumors/page";

describe("admin rumors page authorization", () => {
  beforeEach(() => mocks.getSession.mockReset());

  it("renders for admins and superadmins", async () => {
    for (const role of ["ADMIN", "SUPERADMIN"]) {
      mocks.getSession.mockResolvedValueOnce({ user: { id: "admin", role } });
      const html = renderToStaticMarkup(await AdminRumorsPage());
      expect(html).toContain("Rumors");
    }
  });

  it("redirects unauthenticated users to sign in", async () => {
    mocks.getSession.mockResolvedValueOnce(null);
    await expect(AdminRumorsPage()).rejects.toThrow(
      "REDIRECT:/auth/signin?callbackUrl=/admin/rumors",
    );
  });

  it("denies editors", async () => {
    mocks.getSession.mockResolvedValueOnce({
      user: { id: "editor", role: "EDITOR" },
    });
    await expect(AdminRumorsPage()).rejects.toThrow("REDIRECT:/admin");
  });
});
