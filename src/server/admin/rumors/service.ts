import "server-only";

import { z } from "zod";
import { requireRole } from "~/lib/auth/auth-helpers";
import { getSessionOrThrow } from "~/server/auth";
import { deleteGearService } from "~/server/admin/gear/service";
import {
  assertRumoredGearDeletableData,
  fetchRumoredGearData,
  redirectRumoredGearData,
  type FetchRumoredGearParams,
} from "./data";

export type { RumoredGearRow } from "./data";

const fetchParamsSchema = z.object({
  limit: z.number().int().min(1).max(100),
  offset: z.number().int().min(0),
  q: z.string().trim().max(100).optional(),
});

const redirectParamsSchema = z.object({
  rumorId: z.string().min(1),
  targetGearId: z.string().min(1),
});

async function requireRumorsAdmin() {
  const session = await getSessionOrThrow();
  if (!requireRole(session.user, ["ADMIN"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
}

export async function fetchRumoredGearAdmin(params: FetchRumoredGearParams) {
  await requireRumorsAdmin();
  return fetchRumoredGearData(fetchParamsSchema.parse(params));
}

export async function redirectRumoredGearAdmin(input: {
  rumorId: string;
  targetGearId: string;
}) {
  await requireRumorsAdmin();
  return redirectRumoredGearData(redirectParamsSchema.parse(input));
}

export async function deleteRumoredGearAdmin(gearId: string) {
  await requireRumorsAdmin();
  const parsedId = z.string().min(1).parse(gearId);
  await assertRumoredGearDeletableData(parsedId);
  return deleteGearService(parsedId);
}
