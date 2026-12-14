"use server";
import "server-only";

import { classifyBotTraffic } from "~/server/security/botid";
import { revalidateGearPages } from "~/server/revalidation";
import {
  addOwnedGearCopy,
  addRawSampleToGear,
  removeOwnedGearCopy,
  removeRawSampleFromGear,
  submitGearEditProposal,
  submitReview,
  toggleImageRequest,
  toggleOwnership,
  toggleWishlist,
  updateOwnedGearColorway,
  updateGearAlternatives,
  updateGearLineage,
  updateGearRelationships,
  updateGearInstructionManualLink,
  upsertStaffVerdict,
  type RawSamplePayload,
} from "./service";

/** Server actions for UI components */

export async function actionToggleWishlist(
  slug: string,
  action: "add" | "remove",
) {
  const res = await toggleWishlist(slug, action);
  return res;
}

export async function actionToggleOwnership(
  slug: string,
  action: "add" | "remove",
) {
  const res = await toggleOwnership(slug, action);
  return res;
}

export async function actionUpdateOwnedGearColorway(body: unknown) {
  return updateOwnedGearColorway(body);
}

export async function actionAddOwnedGearCopy(body: unknown) {
  return addOwnedGearCopy(body);
}

export async function actionRemoveOwnedGearCopy(body: unknown) {
  return removeOwnedGearCopy(body);
}

export async function actionToggleImageRequest(
  slug: string,
  action: "add" | "remove",
) {
  const res = await toggleImageRequest(slug, action);
  return res;
}

export async function actionSubmitReview(slug: string, body: unknown) {
  const res = await submitReview(slug, body);
  revalidateGearPages([slug]);
  return res;
}

export async function actionSubmitGearProposal(body: unknown) {
  const { isBot } = await classifyBotTraffic();
  if (isBot) {
    throw Object.assign(new Error("Access denied."), {
      code: "REVIEW_BOT_BLOCKED",
      status: 403,
    });
  }

  const res = await submitGearEditProposal(body);
  if (res?.autoApproved) {
    const slug =
      body && typeof body === "object" && body !== null && "slug" in body
        ? (body as { slug?: string }).slug
        : undefined;
    if (slug) {
      revalidateGearPages([slug]);
    }
  }
  // Revalidate pages that surface proposal counts if any in the future
  return res;
}

export async function actionUpsertStaffVerdict(slug: string, body: unknown) {
  const res = await upsertStaffVerdict(slug, body);
  revalidateGearPages([slug]);
  return res;
}

export async function actionUpdateGearAlternatives(
  slug: string,
  alternatives: Array<{ gearId: string; isCompetitor: boolean }>,
) {
  const res = await updateGearAlternatives(slug, { alternatives });
  revalidateGearPages([slug]);
  return res;
}

export async function actionUpdateGearLineage(
  slug: string,
  lineage: { predecessorGearId: string | null; successorGearId: string | null },
) {
  const res = await updateGearLineage(slug, lineage);
  revalidateGearPages([slug, ...res.affectedSlugs]);
  return res;
}

export async function actionUpdateGearRelationships(
  slug: string,
  relationships: {
    alternatives: Array<{ gearId: string; isCompetitor: boolean }>;
    predecessorGearId: string | null;
    successorGearId: string | null;
  },
) {
  const res = await updateGearRelationships(slug, relationships);
  revalidateGearPages([slug, ...res.affectedSlugs]);
  return res;
}

export async function actionUpdateGearInstructionManualLink(
  slug: string,
  body: unknown,
) {
  const result = await updateGearInstructionManualLink(slug, body);
  revalidateGearPages([slug]);
  return result;
}

export async function actionAddGearRawSample(
  slug: string,
  payload: RawSamplePayload,
) {
  const result = await addRawSampleToGear(slug, payload);
  revalidateGearPages([slug]);
  return result;
}

export async function actionRemoveGearRawSample(
  slug: string,
  sampleId: string,
) {
  const result = await removeRawSampleFromGear(slug, sampleId);
  revalidateGearPages([slug]);
  return result;
}
