"use server";
import "server-only";

import { revalidatePath } from "next/cache";
import { revalidateGearPages } from "~/server/revalidation";
import { deleteRumoredGearAdmin, redirectRumoredGearAdmin } from "./service";

export async function actionRedirectRumoredGear(params: {
  rumorId: string;
  targetGearId: string;
}) {
  const result = await redirectRumoredGearAdmin(params);
  revalidatePath("/admin/rumors");
  revalidateGearPages([result.sourceSlug, result.targetSlug]);
  return result;
}

export async function actionDeleteRumoredGear(gearId: string) {
  const result = await deleteRumoredGearAdmin(gearId);
  revalidatePath("/admin/rumors");
  revalidatePath("/admin/gear");
  revalidateGearPages([result.slug], { includeBrowse: true });
  return result;
}
