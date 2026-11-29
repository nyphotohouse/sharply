import { expect, test } from "@playwright/test";

import { expectPageRenders } from "../utils/expect-page-renders";
import { STORAGE_STATE_PATH } from "../utils/auth";
import { routesForSpec } from "../utils/route-manifest";

test.use({ storageState: STORAGE_STATE_PATH });

for (const route of routesForSpec("admin")) {
  test(`renders ${route.path}`, async ({ page }) => {
    await expectPageRenders(page, route);
  });
}

const rumorsRoute = routesForSpec("admin").find(
  (route) => route.path === "/admin/rumors",
);
if (!rumorsRoute) throw new Error("Missing /admin/rumors route manifest entry");

test("admins can open Rumors from the admin sidebar", async ({ page }) => {
  await page.goto(rumorsRoute.path);
  await page.getByRole("link", { name: "Rumors", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`${rumorsRoute.pattern}$`));

  if (!("role" in rumorsRoute.marker)) {
    throw new Error("Rumors manifest entry must use a role marker");
  }
  await expect(
    page.getByRole(rumorsRoute.marker.role, {
      name: rumorsRoute.marker.name,
    }),
  ).toBeVisible();
});
