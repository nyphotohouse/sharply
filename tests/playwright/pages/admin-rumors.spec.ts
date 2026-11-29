import { expect, test } from "@playwright/test";
import { STORAGE_STATE_PATH } from "../utils/auth";

test.use({ storageState: STORAGE_STATE_PATH });

test("admins can open Rumors from the admin sidebar", async ({ page }) => {
  await page.goto("/admin/rumors");
  await expect(page.getByRole("heading", { name: "Rumors" })).toBeVisible();

  await page.getByRole("link", { name: "Rumors" }).click();
  await expect(page).toHaveURL(/\/admin\/rumors$/);
  await expect(page.getByRole("heading", { name: "Rumors" })).toBeVisible();
});
