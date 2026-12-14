import "server-only";

import { track } from "@vercel/analytics/server";
import { headers } from "next/headers";
import { cache } from "react";
import { z } from "zod";
import { auth } from "~/auth";
import { requireRole } from "~/lib/auth/auth-helpers";
import {
  isHiddenGear,
  isPublishedGear,
  isRumoredGear,
} from "~/lib/gear/publication-state";
import { allowsAutoApprovalOverwrite } from "~/lib/gear/change-request-field-policy";
import { MAX_OWNED_COPIES_PER_GEAR } from "~/lib/collection/owned-copies";
import {
  getVariableApertureProfileEndpoints,
  normalizeApertureProfile,
} from "~/lib/lens-aperture-profile";
import {
  getCompletedSpecLocks,
  isCompletedSpecFieldLocked,
  type ProposalSpecSection,
} from "~/lib/gear/completed-spec-edit-policy";
import type {
  AutoApprovalDecisionMetadata,
  AutoApprovalPath,
} from "~/lib/gear/auto-approval-reasons";
import { getConstructionState } from "~/lib/utils";
import { toConstructionGearItem } from "~/server/gear/construction-service";
import {
  applyTrustedContributorProposalApproval,
  approveProposal,
} from "~/server/admin/proposals/service";
import {
  notifyAutoApprovedChangeRequest,
  notifyChangeRequestModerators,
} from "~/server/admin/proposals/webhook";
import { getSessionOrThrow } from "~/server/auth";
import { evaluateForEvent } from "~/server/badges/service";
import { normalizeProposalPayloadForDb } from "~/server/db/normalizers";
import {
  testReviewSafety,
  type ReviewModerationCode,
} from "~/server/reviews/moderation/service";
import { maybeGenerateReviewSummary } from "~/server/reviews/summary/service";
import type { GearItem, GearSummary, RawSample } from "~/types/gear";
import {
  addImageRequest as addImageRequestData,
  addOwnership as addOwnershipData,
  addToWishlist as addToWishlistData,
  countApprovedGearEditsByUser,
  countOwnershipCopies,
  countPendingEditsForGear,
  createGearEditProposal,
  createReview as createReviewData,
  deleteOwnershipCopy,
  deleteRawSample,
  deleteReviewById as deleteReviewByIdData,
  fetchAllGearExportRowsData,
  fetchAllGearForConstructionData,
  fetchAllGearSlugsData,
  fetchGearSitemapEntriesData,
  fetchAllImageRequests as fetchAllImageRequestsData,
  fetchAlternativesByGearId,
  fetchGearLineageByGearId,
  fetchGearLineageValidationRows,
  fetchBrandGearData,
  fetchContributorsByGearIdData,
  fetchGearBySlug as fetchGearBySlugData,
  fetchGearColorwaysByGearId,
  fetchGearEditByIdData,
  fetchGearMetadataById as fetchGearMetadataByIdData,
  fetchGearSummariesBySlugs as fetchGearSummariesBySlugsData,
  fetchLatestGearCardsData,
  fetchNewestGearSlugsData,
  fetchPendingEditForGear,
  fetchRawSamplesByGearId,
  fetchRecentGearActivityRows,
  fetchStaffVerdictByGearIdData,
  fetchUseCaseRatingsByGearIdData,
  getApprovedReviewsByGearId as getApprovedReviewsByGearIdData,
  getGearIdBySlug as getGearIdBySlugData,
  getGearRedirectTargetBySlug as getGearRedirectTargetBySlugData,
  getGearLinkMpb as getGearLinkMpbData,
  getGearStatsById as getGearStatsByIdData,
  getMyReviewStatus as getMyReviewStatusData,
  getPendingEditIdData,
  getReviewById as getReviewByIdData,
  hasImageRequest as hasImageRequestData,
  hasOpenReviewFlag as hasOpenReviewFlagData,
  hasPendingEditsForGear,
  insertAuditLog as insertAuditLogData,
  insertOwnershipCopy,
  insertRawSample,
  insertReviewFlag as insertReviewFlagData,
  isInWishlist as isInWishlistData,
  isOwned as isOwnedData,
  promoteOldestOwnershipCopy,
  removeFromWishlist as removeFromWishlistData,
  removeImageRequest as removeImageRequestData,
  removeOwnership as removeOwnershipData,
  resolveOpenReviewFlags as resolveOpenReviewFlagsData,
  setGearAlternatives as setGearAlternativesData,
  setGearLineage as setGearLineageData,
  updateGearRelationshipsData,
  updateGearInstructionManualLink as updateGearInstructionManualLinkData,
  updateGearEditMetadata as updateGearEditMetadataData,
  updateOwnershipColorway as updateOwnershipColorwayData,
  updateOwnershipCopyColorway,
  upsertStaffVerdictByGearIdData,
  type ContributorRow,
  type GearAlternativeRow,
  type GearCardRow,
  type GearEditView,
  type GearExportRow,
  type GearLineageRelationships,
} from "./data";
import {
  mapGearRowsToHomeActivityItems,
  type HomeActivityItem,
} from "./home-activity";
import {
  fetchOwnedGearCopiesForUser,
  fetchOwnedGearItemForUser,
} from "../users/service";

// Internal low-level reads moved to data.ts

async function isInWishlist(gearId: string, userId: string): Promise<boolean> {
  return isInWishlistData(gearId, userId);
}

async function isOwned(gearId: string, userId: string): Promise<boolean> {
  return isOwnedData(gearId, userId);
}

async function getApprovedReviewsByGearId(gearId: string) {
  return getApprovedReviewsByGearIdData(gearId);
}

async function getMyReviewStatus(gearId: string, userId: string) {
  return getMyReviewStatusData(gearId, userId);
}

async function getGearStatsById(gearId: string) {
  return getGearStatsByIdData(gearId);
}

// Internal low-level writes (delegate to data layer)
async function addToWishlist(gearId: string, userId: string) {
  return addToWishlistData(gearId, userId);
}

async function removeFromWishlist(gearId: string, userId: string) {
  return removeFromWishlistData(gearId, userId);
}

async function addOwnership(gearId: string, userId: string) {
  return addOwnershipData(gearId, userId);
}

async function removeOwnership(gearId: string, userId: string) {
  return removeOwnershipData(gearId, userId);
}

async function updateOwnershipColorway(params: {
  gearId: string;
  userId: string;
  colorwayId: string | null;
}) {
  return updateOwnershipColorwayData(params);
}

async function createReview(params: {
  gearId: string;
  userId: string;
  content: string;
  genres: string[];
  recommend: boolean;
  status?: "PENDING" | "APPROVED" | "REJECTED";
}) {
  return createReviewData(params);
}

async function getReviewById(reviewId: string) {
  return getReviewByIdData(reviewId);
}

async function hasOpenReviewFlag(params: {
  reviewId: string;
  reporterUserId: string;
}) {
  return hasOpenReviewFlagData(params);
}

async function insertReviewFlag(params: {
  reviewId: string;
  reporterUserId: string;
}) {
  return insertReviewFlagData(params);
}

async function resolveOpenReviewFlags(params: {
  reviewId: string;
  status: "RESOLVED_KEEP" | "RESOLVED_REJECTED" | "RESOLVED_DELETED";
  resolvedByUserId: string;
}) {
  return resolveOpenReviewFlagsData(params);
}

async function deleteReviewById(reviewId: string) {
  return deleteReviewByIdData(reviewId);
}

/**
 * Exported service (business rules + auth)
 */

export async function resolveGearIdOrThrow(slug: string) {
  const id = await getGearIdBySlugData(slug);
  if (!id) throw Object.assign(new Error("Gear not found"), { status: 404 });
  return id;
}

// Service-level helper: fetch core gear by slug via data layer
export async function fetchGearBySlug(
  slug: string,
  options?: { includeRumored?: boolean; includeHidden?: boolean },
): Promise<GearItem> {
  const gearItem = await fetchGearBySlugData(slug);
  if (!options?.includeHidden && isHiddenGear(gearItem)) {
    throw Object.assign(new Error("Gear not found"), { status: 404 });
  }
  if (!options?.includeRumored && isRumoredGear(gearItem)) {
    throw Object.assign(new Error("Gear not found"), { status: 404 });
  }
  return gearItem;
}

export async function fetchGearRedirectTargetBySlug(
  slug: string,
): Promise<string | null> {
  return getGearRedirectTargetBySlugData(slug);
}

export async function fetchGearSummariesBySlugs(
  slugs: string[],
  options?: { includeRumored?: boolean; includeHidden?: boolean },
): Promise<GearSummary[]> {
  const rows = await fetchGearSummariesBySlugsData(slugs);

  return rows.filter((row) => {
    if (!options?.includeHidden && isHiddenGear(row)) {
      return false;
    }
    if (!options?.includeRumored && isRumoredGear(row)) {
      return false;
    }
    return true;
  });
}

const instructionManualInput = z.object({
  linkInstructionManual: z.string().nullish(),
});

function normalizeInstructionManualLink(
  value: string | null | undefined,
): string | null {
  if (typeof value !== "string") {
    return null;
  }

  const trimmed = value.trim();
  if (!trimmed.length) {
    return null;
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw Object.assign(new Error("INVALID_INSTRUCTION_MANUAL_URL"), {
      status: 400,
    });
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw Object.assign(new Error("INVALID_INSTRUCTION_MANUAL_URL"), {
      status: 400,
    });
  }

  return parsed.toString();
}

export async function updateGearInstructionManualLink(
  slug: string,
  body: unknown,
) {
  const session = await getSessionOrThrow();
  if (!requireRole(session?.user, ["EDITOR", "ADMIN", "SUPERADMIN"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }

  const gearId = await resolveGearIdOrThrow(slug);
  const data = instructionManualInput.parse(body ?? {});
  const linkInstructionManual = normalizeInstructionManualLink(
    data.linkInstructionManual,
  );

  return updateGearInstructionManualLinkData({
    gearId,
    linkInstructionManual,
  });
}

export type RawSamplePayload = {
  fileUrl: string;
  originalFilename?: string | null;
  contentType?: string | null;
  sizeBytes?: number | null;
};

export async function fetchRawSamples(slug: string): Promise<RawSample[]> {
  const gearId = await resolveGearIdOrThrow(slug);
  return fetchRawSamplesByGearId(gearId);
}

export async function addRawSampleToGear(
  slug: string,
  payload: RawSamplePayload,
): Promise<RawSample> {
  const { user } = await getSessionOrThrow();
  if (!requireRole(user, ["ADMIN", "SUPERADMIN"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
  const gearId = await resolveGearIdOrThrow(slug);

  // Check if gear type supports raw samples (only CAMERA)
  const gearMeta = await fetchGearMetadataById(gearId);
  if (gearMeta.gearType !== "CAMERA") {
    throw Object.assign(
      new Error("Raw samples are only supported for cameras"),
      { status: 400 },
    );
  }

  const currentSamples = await fetchRawSamplesByGearId(gearId);
  if (currentSamples.length >= 3) {
    throw Object.assign(
      new Error("Maximum of 3 samples allowed per gear item"),
      { status: 400 },
    );
  }
  return insertRawSample({
    gearId,
    fileUrl: payload.fileUrl,
    originalFilename: payload.originalFilename ?? null,
    contentType: payload.contentType ?? null,
    sizeBytes: payload.sizeBytes ?? null,
    uploadedByUserId: user.id,
  });
}

export async function removeRawSampleFromGear(
  slug: string,
  sampleId: string,
): Promise<{ ok: true }> {
  const { user } = await getSessionOrThrow();
  if (!requireRole(user, ["EDITOR"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
  const gearId = await resolveGearIdOrThrow(slug);

  // Check if gear type supports raw samples (only CAMERA)
  const gearMeta = await fetchGearMetadataById(gearId);
  if (gearMeta.gearType !== "CAMERA") {
    throw Object.assign(
      new Error("Raw samples are only supported for cameras"),
      { status: 400 },
    );
  }

  await deleteRawSample(sampleId, gearId);
  return { ok: true };
}

// Fetch minimal gear metadata by id via data layer
export async function fetchGearMetadataById(id: string) {
  return fetchGearMetadataByIdData(id);
}

export async function resolveGearLinkMpb(options: {
  slug?: string | null;
  gearId?: string | null;
}) {
  return getGearLinkMpbData(options);
}

export async function toggleWishlist(slug: string, action: "add" | "remove") {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const gearId = await resolveGearIdOrThrow(slug);
  if (action === "add") {
    const res = await addToWishlist(gearId, userId);
    if (res.alreadyExists)
      return { ok: false, reason: "already_in_wishlist" } as const;
    try {
      await track("wishlist_toggle", { slug, action: "add" });
    } catch (eventErr) {
      console.error("Failed to record wishlist analytics", eventErr);
    }
    const evalRes = await evaluateForEvent(
      { type: "wishlist.added", context: { gearId } },
      userId,
    );
    return { ok: true, action: "added" as const, awarded: evalRes.awarded };
  }
  await removeFromWishlist(gearId, userId);
  try {
    await track("wishlist_toggle", { slug, action: "remove" });
  } catch (eventErr) {
    console.error("Failed to record wishlist analytics", eventErr);
  }
  return { ok: true, action: "removed" as const };
}

export async function toggleOwnership(slug: string, action: "add" | "remove") {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const gearId = await resolveGearIdOrThrow(slug);
  if (action === "add") {
    const res = await addOwnership(gearId, userId);
    if (res.alreadyExists)
      return { ok: false, reason: "already_owned" } as const;
    try {
      await track("ownership_toggle", { slug, action: "add" });
    } catch (eventErr) {
      console.error("Failed to record ownership analytics", eventErr);
    }
    const evalRes = await evaluateForEvent(
      { type: "ownership.added", context: { gearId } },
      userId,
    );
    return { ok: true, action: "added" as const, awarded: evalRes.awarded };
  }
  await removeOwnership(gearId, userId);
  try {
    await track("ownership_toggle", { slug, action: "remove" });
  } catch (eventErr) {
    console.error("Failed to record ownership analytics", eventErr);
  }
  return { ok: true, action: "removed" as const };
}

const ownedGearColorwayInput = z.object({
  gearId: z.string().trim().min(1, "Gear is required"),
  colorwayId: z.string().trim().min(1).nullable(),
  // null/omitted = primary ownership row; otherwise an extra copy id.
  copyId: z.string().trim().min(1).nullable().optional(),
});

const addOwnedGearCopyInput = z.object({
  gearId: z.string().trim().min(1, "Gear is required"),
  colorwayId: z.string().trim().min(1).nullable().optional(),
});

const removeOwnedGearCopyInput = z.object({
  gearId: z.string().trim().min(1, "Gear is required"),
  copyId: z.string().trim().min(1).nullable(),
});

function ownershipNotFoundError() {
  return Object.assign(new Error("OWNERSHIP_NOT_FOUND"), { status: 404 });
}

async function assertOwnedOrThrow(gearId: string, userId: string) {
  const owned = await isOwned(gearId, userId);
  if (!owned) throw ownershipNotFoundError();
}

/** Collection colorways must belong to the gear and have a front view image. */
async function assertCollectionColorwayOrThrow(
  gearId: string,
  colorwayId: string | null,
) {
  if (colorwayId === null) return;

  const colorways = await fetchGearColorwaysByGearId(gearId);
  const selectedColorway =
    colorways.find((colorway) => colorway.id === colorwayId) ?? null;

  if (!selectedColorway) {
    throw Object.assign(new Error("INVALID_OWNERSHIP_COLORWAY"), {
      status: 400,
    });
  }

  if (!selectedColorway.frontImageUrl) {
    throw Object.assign(new Error("OWNERSHIP_COLORWAY_FRONT_IMAGE_REQUIRED"), {
      status: 400,
    });
  }
}

export async function updateOwnedGearColorway(body: unknown) {
  const { user } = await getSessionOrThrow();
  const input = ownedGearColorwayInput.parse(body ?? {});
  const copyId = input.copyId ?? null;

  await assertOwnedOrThrow(input.gearId, user.id);
  await assertCollectionColorwayOrThrow(input.gearId, input.colorwayId);

  const updated =
    copyId === null
      ? await updateOwnershipColorway({
          gearId: input.gearId,
          userId: user.id,
          colorwayId: input.colorwayId,
        })
      : await updateOwnershipCopyColorway({
          gearId: input.gearId,
          userId: user.id,
          copyId,
          colorwayId: input.colorwayId,
        });
  if (!updated) throw ownershipNotFoundError();

  const item = await fetchOwnedGearItemForUser(user.id, input.gearId, copyId);
  if (!item) throw ownershipNotFoundError();

  return { item };
}

/** Adds another physical copy of an already-owned gear item. */
export async function addOwnedGearCopy(body: unknown) {
  const { user } = await getSessionOrThrow();
  const input = addOwnedGearCopyInput.parse(body ?? {});
  const colorwayId = input.colorwayId ?? null;

  await assertOwnedOrThrow(input.gearId, user.id);

  // +1 for the primary ownership row.
  const totalCopies = (await countOwnershipCopies(user.id, input.gearId)) + 1;
  if (totalCopies >= MAX_OWNED_COPIES_PER_GEAR) {
    throw Object.assign(new Error("OWNED_COPY_LIMIT_REACHED"), {
      status: 400,
    });
  }

  await assertCollectionColorwayOrThrow(input.gearId, colorwayId);

  const inserted = await insertOwnershipCopy({
    userId: user.id,
    gearId: input.gearId,
    colorwayId,
  });
  if (!inserted) throw ownershipNotFoundError();

  const item = await fetchOwnedGearItemForUser(
    user.id,
    input.gearId,
    inserted.id,
  );
  if (!item) throw ownershipNotFoundError();

  return { item };
}

/**
 * Removes one copy while the user still owns at least one other copy. Removing
 * the primary copy promotes the oldest extra copy in its place. Removing the
 * last remaining copy is ownership removal and goes through `toggleOwnership`.
 * Returns every remaining copy so clients can resync copy identities.
 */
export async function removeOwnedGearCopy(body: unknown) {
  const { user } = await getSessionOrThrow();
  const input = removeOwnedGearCopyInput.parse(body ?? {});

  await assertOwnedOrThrow(input.gearId, user.id);

  if (input.copyId === null) {
    const promoted = await promoteOldestOwnershipCopy({
      userId: user.id,
      gearId: input.gearId,
    });
    if (!promoted) {
      throw Object.assign(new Error("LAST_OWNED_COPY"), { status: 400 });
    }
  } else {
    const deleted = await deleteOwnershipCopy({
      userId: user.id,
      gearId: input.gearId,
      copyId: input.copyId,
    });
    if (!deleted) throw ownershipNotFoundError();
  }

  const items = await fetchOwnedGearCopiesForUser(user.id, input.gearId);
  return { items };
}

export async function toggleImageRequest(
  slug: string,
  action: "add" | "remove",
) {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const gearId = await resolveGearIdOrThrow(slug);
  if (action === "add") {
    const res = await addImageRequest(gearId, userId);
    if (res.alreadyExists)
      return { ok: false, reason: "already_requested" } as const;
    try {
      await track("image_request_toggle", { slug, action: "add" });
    } catch (eventErr) {
      console.error("Failed to record image request analytics", eventErr);
    }
    return { ok: true, action: "added" as const };
  }
  await removeImageRequest(gearId, userId);
  try {
    await track("image_request_toggle", { slug, action: "remove" });
  } catch (eventErr) {
    console.error("Failed to record image request analytics", eventErr);
  }
  return { ok: true, action: "removed" as const };
}

export async function fetchImageRequestStatus(slug: string) {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const gearId = await resolveGearIdOrThrow(slug);
  const hasRequested = await hasImageRequest(gearId, userId);
  return { hasRequested };
}

async function hasImageRequest(
  gearId: string,
  userId: string,
): Promise<boolean> {
  return hasImageRequestData(gearId, userId);
}

async function addImageRequest(gearId: string, userId: string) {
  return addImageRequestData(gearId, userId);
}

async function removeImageRequest(gearId: string, userId: string) {
  return removeImageRequestData(gearId, userId);
}

export async function fetchAllImageRequests() {
  // This is an admin-only function, but we don't enforce auth here
  // because the admin analytics page is already protected by layout/proxy
  return fetchAllImageRequestsData();
}

const reviewInput = z.object({
  content: z.string().min(1),
  genres: z.array(z.string()).min(1).max(3),
  recommend: z.boolean(),
  clientUserAgent: z.string().optional(),
});

type SubmitReviewResult =
  | {
      ok: true;
      review: {
        id: string;
        gearId: string;
        createdById: string;
        status: "PENDING" | "APPROVED" | "REJECTED";
        genres: unknown;
        recommend: boolean | null;
        content: string;
        createdAt: Date;
        updatedAt: Date;
      };
      moderation: { decision: "APPROVED" };
    }
  | {
      ok: false;
      type: "ALREADY_REVIEWED";
      message: string;
    }
  | {
      ok: false;
      type: "MODERATION_BLOCKED";
      code: ReviewModerationCode;
      message: string;
      retryAfterMs?: number;
    };

export async function submitReview(
  slug: string,
  body: unknown,
): Promise<SubmitReviewResult> {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const gearId = await resolveGearIdOrThrow(slug);
  const data = reviewInput.parse(body);
  const moderation = await testReviewSafety({
    userId,
    body: data.content,
    userAgent: data.clientUserAgent,
  });

  if (!moderation.ok) {
    return {
      ok: false,
      type: "MODERATION_BLOCKED",
      code: moderation.code,
      message: moderation.message,
      retryAfterMs: moderation.retryAfterMs,
    };
  }

  const res = await createReview({
    gearId,
    userId,
    content: moderation.normalizedBody,
    genres: data.genres,
    recommend: data.recommend,
    status: "APPROVED",
  });
  if (res.alreadyExists) {
    try {
      await track("review_submit_duplicate", {
        userId,
        gearId,
      });
    } catch (eventErr) {
      console.error("Failed to record duplicate review analytics", eventErr);
    }
    return {
      ok: false,
      type: "ALREADY_REVIEWED",
      message: "You have already reviewed this gear item.",
    };
  }
  try {
    await track("review_submit_complete", {
      userId,
      gearId,
    });
  } catch (eventErr) {
    console.error("Failed to record review completion analytics", eventErr);
  }

  await evaluateForEvent(
    { type: "review.approved", context: { gearId } },
    userId,
  );
  void (async () => {
    try {
      const gearMeta = await fetchGearMetadataByIdData(gearId);
      await maybeGenerateReviewSummary({
        gearId,
        gearName: gearMeta.name ?? "this gear",
      });
    } catch (summaryError) {
      console.error("[submitReview] failed to refresh summary", summaryError);
    }
  })();

  return {
    ok: true,
    review: res.review,
    moderation: { decision: "APPROVED" },
  };
}

type FlagReviewResult =
  | { ok: true; type: "FLAG_CREATED" }
  | { ok: false; type: "NOT_FOUND"; message: string }
  | { ok: false; type: "OWN_REVIEW"; message: string }
  | { ok: false; type: "NOT_FLAGGABLE"; message: string }
  | { ok: false; type: "FLAG_ALREADY_OPEN"; message: string };

export async function flagReview(reviewId: string): Promise<FlagReviewResult> {
  const { user } = await getSessionOrThrow();
  const review = await getReviewById(reviewId);
  if (!review) {
    return { ok: false, type: "NOT_FOUND", message: "Review not found." };
  }
  if (review.createdById === user.id) {
    return {
      ok: false,
      type: "OWN_REVIEW",
      message: "You cannot flag your own review.",
    };
  }
  if (review.status !== "APPROVED") {
    return {
      ok: false,
      type: "NOT_FLAGGABLE",
      message: "Only approved reviews can be flagged.",
    };
  }

  const alreadyOpen = await hasOpenReviewFlag({
    reviewId,
    reporterUserId: user.id,
  });
  if (alreadyOpen) {
    return {
      ok: false,
      type: "FLAG_ALREADY_OPEN",
      message: "You already have an open report for this review.",
    };
  }

  await insertReviewFlag({
    reviewId,
    reporterUserId: user.id,
  });
  return { ok: true, type: "FLAG_CREATED" };
}

type DeleteOwnReviewResult =
  | { ok: true; type: "DELETED" }
  | { ok: false; type: "NOT_FOUND"; message: string }
  | { ok: false; type: "FORBIDDEN"; message: string };

export async function deleteOwnReview(
  reviewId: string,
): Promise<DeleteOwnReviewResult> {
  const { user } = await getSessionOrThrow();
  const review = await getReviewById(reviewId);

  if (!review) {
    return { ok: false, type: "NOT_FOUND", message: "Review not found." };
  }
  if (review.createdById !== user.id) {
    return {
      ok: false,
      type: "FORBIDDEN",
      message: "You can only delete your own review.",
    };
  }

  await resolveOpenReviewFlags({
    reviewId,
    status: "RESOLVED_DELETED",
    resolvedByUserId: user.id,
  });
  await deleteReviewById(reviewId);

  void (async () => {
    try {
      const gearMeta = await fetchGearMetadataByIdData(review.gearId);
      await maybeGenerateReviewSummary({
        gearId: review.gearId,
        gearName: gearMeta.name ?? "this gear",
      });
    } catch (summaryError) {
      console.error(
        "[deleteOwnReview] failed to refresh summary",
        summaryError,
      );
    }
  })();

  return { ok: true, type: "DELETED" };
}

export async function fetchApprovedReviews(slug: string) {
  const gearId = await resolveGearIdOrThrow(slug);
  const list = await getApprovedReviewsByGearId(gearId);
  return list;
}

export async function fetchMyReviewStatus(slug: string) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  if (!session) {
    return { hasReview: false, status: null as unknown as string | null };
  }
  const user = session?.user;
  if (!user) {
    return { hasReview: false, status: null as unknown as string | null };
  }
  const gearId = await resolveGearIdOrThrow(slug);
  const my = await getMyReviewStatus(gearId, user.id);
  return { hasReview: Boolean(my), status: my?.status ?? null };
}

export async function fetchWishlistStatus(slug: string) {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const gearId = await resolveGearIdOrThrow(slug);
  const inWl = await isInWishlist(gearId, userId);
  return { inWishlist: inWl };
}

export async function fetchOwnershipStatus(slug: string) {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const gearId = await resolveGearIdOrThrow(slug);
  const owned = await isOwned(gearId, userId);
  return { isOwned: owned };
}

export async function fetchGearStats(slug: string) {
  const gearId = await resolveGearIdOrThrow(slug);
  const stats = await fetchGearStatsByGearId(gearId);
  return { gearId, ...stats };
}

export async function fetchGearStatsByGearId(gearId: string) {
  return getGearStatsById(gearId);
}

export async function fetchLatestGearCards(
  limit: number,
): Promise<GearCardRow[]> {
  return fetchLatestGearCardsData(limit);
}

export async function fetchHomeActivity(
  limit = 5,
): Promise<HomeActivityItem[]> {
  const rows = await fetchRecentGearActivityRows(limit);
  return mapGearRowsToHomeActivityItems(rows, limit);
}

export async function fetchContributorsByGearIdService(
  gearId: string,
): Promise<ContributorRow[]> {
  return fetchContributorsByGearIdData(gearId);
}

export async function fetchUseCaseRatings(slug: string) {
  const gearId = await resolveGearIdOrThrow(slug);
  return fetchUseCaseRatingsByGearId(gearId);
}

export async function fetchStaffVerdict(slug: string) {
  const gearId = await resolveGearIdOrThrow(slug);
  return fetchStaffVerdictByGearId(gearId);
}

/** Public gear-page composition helpers for callers that already have a gear ID. */
export async function fetchUseCaseRatingsByGearId(gearId: string) {
  return fetchUseCaseRatingsByGearIdData(gearId);
}

export async function fetchStaffVerdictByGearId(gearId: string) {
  return fetchStaffVerdictByGearIdData(gearId);
}

const verdictInput = z.object({
  content: z.string().max(5000).nullable().optional(),
  pros: z.array(z.string().min(1)).max(50).nullable().optional(),
  cons: z.array(z.string().min(1)).max(50).nullable().optional(),
  whoFor: z.string().max(1000).nullable().optional(),
  notFor: z.string().max(1000).nullable().optional(),
  alternatives: z.array(z.string().min(1)).max(50).nullable().optional(),
});

export async function upsertStaffVerdict(slug: string, body: unknown) {
  const session = await getSessionOrThrow();
  if (!requireRole(session?.user, ["ADMIN"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
  const gearId = await resolveGearIdOrThrow(slug);
  const data = verdictInput.parse(body ?? {});
  const row = await upsertStaffVerdictByGearIdData({
    gearId,
    content: data.content ?? null,
    pros: data.pros ?? null,
    cons: data.cons ?? null,
    whoFor: data.whoFor ?? null,
    notFor: data.notFor ?? null,
    alternatives: data.alternatives ?? null,
    authorUserId: session.user.id,
  });
  return { ok: true as const, verdict: row };
}

export async function fetchAllGearSlugs() {
  return fetchAllGearSlugsData();
}

export async function fetchGearSitemapEntries() {
  return fetchGearSitemapEntriesData();
}

export async function fetchNewestGearSlugs(limit: number) {
  return fetchNewestGearSlugsData(limit);
}

export async function fetchGearEditById(
  id: string,
): Promise<GearEditView | null> {
  return fetchGearEditByIdData(id);
}

export async function fetchGearForBrand(brandId: string) {
  return fetchBrandGearData(brandId);
}

export async function fetchAllGearExportRows(): Promise<GearExportRow[]> {
  return fetchAllGearExportRowsData();
}

const proposalInput = z
  .object({
    gearId: z.string().uuid().optional(),
    slug: z.string().min(1).optional(),
    payload: z.record(z.unknown()),
    note: z.string().max(500).nullish(),
    autoSubmit: z.boolean().optional(),
  })
  .refine((v) => Boolean(v.gearId || v.slug), {
    message: "Either gearId or slug must be provided",
    path: ["gearId"],
  });

function summarizeProposalPayload(payload: Record<string, unknown>) {
  let changedFieldCount = 0;
  let changedSectionCount = 0;

  for (const key of [
    "core",
    "camera",
    "analogCamera",
    "lens",
    "fixedLens",
  ] as const) {
    const value = payload[key];
    if (!value || typeof value !== "object" || Array.isArray(value)) continue;

    const fieldCount = Object.keys(value as Record<string, unknown>).length;
    if (fieldCount <= 0) continue;

    changedFieldCount += fieldCount;
    changedSectionCount += 1;
  }

  for (const key of ["cameraCardSlots", "videoModes"] as const) {
    if (!Object.prototype.hasOwnProperty.call(payload, key)) continue;
    changedFieldCount += 1;
    changedSectionCount += 1;
  }

  return { changedFieldCount, changedSectionCount };
}

function formatProposalSubmitterLabel(user: {
  name?: string | null;
  email?: string | null;
}) {
  return user.name?.trim() || null;
}

type NormalizedProposalPayload = Record<string, unknown> & {
  core?: Record<string, unknown>;
  camera?: Record<string, unknown>;
  analogCamera?: Record<string, unknown>;
  lens?: Record<string, unknown>;
  fixedLens?: Record<string, unknown>;
  cameraCardSlots?: unknown;
  videoModes?: unknown;
};

function isEmptyProposalValue(value: unknown): boolean {
  if (value == null) return true;
  if (typeof value === "string") return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (value instanceof Date) return false;
  if (typeof value === "object") return Object.keys(value).length === 0;
  return false;
}

function normalizeCurrentProposalValue(
  currentValue: unknown,
  fieldKey?: string,
): unknown {
  if (fieldKey === "afAreaModes" && Array.isArray(currentValue)) {
    return currentValue
      .map((entry) => {
        if (typeof entry === "string") return entry;
        if (
          entry &&
          typeof entry === "object" &&
          "id" in entry &&
          typeof (entry as { id?: unknown }).id === "string"
        ) {
          return (entry as { id: string }).id;
        }
        return null;
      })
      .filter((entry): entry is string => Boolean(entry));
  }

  return currentValue;
}

function getCurrentProposalFieldValue(
  gearItem: GearItem,
  sectionKey: keyof Pick<
    NormalizedProposalPayload,
    "core" | "camera" | "analogCamera" | "lens" | "fixedLens"
  >,
  fieldKey: string,
): unknown {
  switch (sectionKey) {
    case "core":
      return normalizeCurrentProposalValue(
        (gearItem as Record<string, unknown>)[fieldKey],
        fieldKey,
      );
    case "camera":
      return normalizeCurrentProposalValue(
        (gearItem.cameraSpecs as Record<string, unknown> | null)?.[fieldKey],
        fieldKey,
      );
    case "analogCamera":
      return normalizeCurrentProposalValue(
        (gearItem.analogCameraSpecs as Record<string, unknown> | null)?.[
          fieldKey
        ],
        fieldKey,
      );
    case "lens":
      return normalizeCurrentProposalValue(
        (gearItem.lensSpecs as Record<string, unknown> | null)?.[fieldKey],
        fieldKey,
      );
    case "fixedLens":
      return normalizeCurrentProposalValue(
        (gearItem.fixedLensSpecs as Record<string, unknown> | null)?.[fieldKey],
        fieldKey,
      );
    default:
      return undefined;
  }
}

function isAddOnlyProposal(
  gearItem: GearItem,
  payload: NormalizedProposalPayload,
): boolean {
  const sectionKeys = [
    "core",
    "camera",
    "analogCamera",
    "lens",
    "fixedLens",
  ] as const;

  for (const sectionKey of sectionKeys) {
    const section = payload[sectionKey];
    if (!section || typeof section !== "object" || Array.isArray(section)) {
      continue;
    }

    for (const [fieldKey, proposedValue] of Object.entries(section)) {
      const currentValue = getCurrentProposalFieldValue(
        gearItem,
        sectionKey,
        fieldKey,
      );
      if (isEmptyProposalValue(proposedValue)) {
        return false;
      }

      if (
        !isEmptyProposalValue(currentValue) &&
        !allowsAutoApprovalOverwrite(sectionKey, fieldKey)
      ) {
        return false;
      }
    }
  }

  for (const fieldKey of ["cameraCardSlots", "videoModes"] as const) {
    if (!Object.prototype.hasOwnProperty.call(payload, fieldKey)) continue;
    const currentValue = normalizeCurrentProposalValue(
      (gearItem as Record<string, unknown>)[fieldKey],
      fieldKey,
    );
    const proposedValue = payload[fieldKey];
    if (
      !isEmptyProposalValue(currentValue) ||
      isEmptyProposalValue(proposedValue)
    ) {
      return false;
    }
  }

  return true;
}

function findCompletedSpecLockViolation(
  payload: NormalizedProposalPayload,
  gearItem: GearItem,
) {
  const locks = getCompletedSpecLocks(gearItem);
  const sections: ProposalSpecSection[] = [
    "core",
    "camera",
    "analogCamera",
    "lens",
    "fixedLens",
  ];

  for (const section of sections) {
    const values = payload[section];
    if (!values || typeof values !== "object" || Array.isArray(values)) {
      continue;
    }
    for (const field of Object.keys(values)) {
      if (isCompletedSpecFieldLocked(locks, section, field)) {
        return `${section}.${field}`;
      }
    }
  }
  return null;
}

async function getTrustedAddOnlyAutoApprovalEligibility(params: {
  userId: string;
  gearSlug: string | null | undefined;
  payload: NormalizedProposalPayload;
  autoSubmit: boolean | null;
  hasPendingEdits: boolean;
  gearItem?: GearItem;
}): Promise<AutoApprovalDecisionMetadata> {
  if (!params.gearSlug) {
    return {
      eligible: false,
      path: "trusted_candidate",
      reasonCode: "missing_slug",
      approvedEdits: null,
      autoSubmit: params.autoSubmit,
      hasPendingEdits: params.hasPendingEdits,
    };
  }

  const approvedEdits = await countApprovedGearEditsByUser(params.userId);
  if (approvedEdits < 1) {
    return {
      eligible: false,
      path: "trusted_candidate",
      reasonCode: "no_prior_approved_edits",
      approvedEdits,
      autoSubmit: params.autoSubmit,
      hasPendingEdits: params.hasPendingEdits,
    };
  }

  const gearItem =
    params.gearItem ?? (await fetchGearBySlugData(params.gearSlug));
  const eligible = isAddOnlyProposal(gearItem, params.payload);
  return {
    eligible,
    path: eligible ? "trusted_add_only" : "trusted_candidate",
    reasonCode: eligible
      ? "auto_approved_trusted_add_only"
      : "proposal_not_add_only",
    approvedEdits,
    autoSubmit: params.autoSubmit,
    hasPendingEdits: params.hasPendingEdits,
  };
}

async function evaluateAutoApprovalDecision(params: {
  user: Parameters<typeof requireRole>[0];
  userId: string;
  hasPendingEdits: boolean;
  autoSubmit: boolean | null;
  gearSlug: string | null | undefined;
  payload: NormalizedProposalPayload;
  gearItem?: GearItem;
}): Promise<AutoApprovalDecisionMetadata> {
  const canAutoApproveStaff = requireRole(params.user, ["EDITOR"]);
  const nonStaffPath: AutoApprovalPath = "trusted_candidate";

  if (params.hasPendingEdits) {
    return {
      eligible: false,
      path: "none",
      reasonCode: "has_pending_request",
      approvedEdits: null,
      autoSubmit: params.autoSubmit,
      hasPendingEdits: true,
    };
  }

  if (params.autoSubmit === false) {
    return {
      eligible: false,
      path: canAutoApproveStaff ? "staff" : nonStaffPath,
      reasonCode: "auto_submit_disabled",
      approvedEdits: null,
      autoSubmit: false,
      hasPendingEdits: false,
    };
  }

  if (canAutoApproveStaff) {
    return {
      eligible: true,
      path: "staff",
      reasonCode: "auto_approved_staff",
      approvedEdits: null,
      autoSubmit: params.autoSubmit,
      hasPendingEdits: false,
    };
  }

  return getTrustedAddOnlyAutoApprovalEligibility({
    userId: params.userId,
    gearSlug: params.gearSlug,
    payload: params.payload,
    autoSubmit: params.autoSubmit,
    hasPendingEdits: false,
    gearItem: params.gearItem,
  });
}

export async function submitGearEditProposal(body: unknown) {
  const { user } = await getSessionOrThrow();
  const userId = user.id;
  const data = proposalInput.parse(body);
  const normalizedPayload = normalizeProposalPayloadForDb(data.payload);
  const proposalStats = summarizeProposalPayload(normalizedPayload);
  const gearId =
    data.gearId ??
    (data.slug ? await resolveGearIdOrThrow(data.slug) : undefined);
  if (!gearId)
    throw Object.assign(new Error("Missing gear reference"), { status: 400 });
  const hasPending = await hasPendingEditsForGear(gearId);
  const gearMeta = await fetchGearMetadataById(gearId);
  const gearContext = {
    gearName: gearMeta?.name ?? "Gear",
    gearSlug: gearMeta?.slug ?? data.slug ?? gearId,
  };
  let currentGearItem: GearItem | undefined;
  const lensChanges = normalizedPayload.lens as
    | Record<string, unknown>
    | undefined;
  const submittedProfile = lensChanges?.apertureProfileJson;
  if (lensChanges && submittedProfile !== null) {
    currentGearItem = await fetchGearBySlugData(gearContext.gearSlug);
    const currentLens = currentGearItem?.lensSpecs as
      | Record<string, unknown>
      | null
      | undefined;
    const effectiveLensValue = (key: string) =>
      Object.hasOwn(lensChanges, key) ? lensChanges[key] : currentLens?.[key];
    const apertureEndpointValue = (key: string) => {
      const value = effectiveLensValue(key);
      return typeof value === "string" ||
        typeof value === "number" ||
        value == null
        ? value
        : undefined;
    };
    const endpoints = getVariableApertureProfileEndpoints({
      isPrime: effectiveLensValue("isPrime") as boolean | null | undefined,
      focalLengthMinMm: effectiveLensValue("focalLengthMinMm") as
        | number
        | null
        | undefined,
      focalLengthMaxMm: effectiveLensValue("focalLengthMaxMm") as
        | number
        | null
        | undefined,
      maxApertureWide: apertureEndpointValue("maxApertureWide"),
      maxApertureTele: apertureEndpointValue("maxApertureTele"),
    });
    const profileToValidate =
      submittedProfile ?? currentLens?.apertureProfileJson;
    if (profileToValidate != null) {
      const profile = normalizeApertureProfile(profileToValidate, endpoints);
      if (!profile || profile.length < 3) {
        throw Object.assign(new Error("Invalid aperture profile"), {
          status: 400,
        });
      }
    }
  }
  if (!requireRole(user, ["EDITOR"])) {
    currentGearItem ??= await fetchGearBySlugData(gearContext.gearSlug);
    const lockedField = findCompletedSpecLockViolation(
      normalizedPayload,
      currentGearItem,
    );
    if (lockedField) {
      throw Object.assign(
        new Error(
          "This completed specification can only be changed by an editor",
        ),
        {
          status: 403,
          code: "completed_spec_editor_only",
          field: lockedField,
        },
      );
    }
  }
  const submitterLabel = formatProposalSubmitterLabel(user);
  let autoApprovalDecision = await evaluateAutoApprovalDecision({
    user,
    userId,
    hasPendingEdits: hasPending,
    autoSubmit: typeof data.autoSubmit === "boolean" ? data.autoSubmit : null,
    gearSlug: gearMeta?.slug,
    payload: normalizedPayload,
    gearItem: currentGearItem,
  });
  let proposalMetadata = {
    autoApprovalDecision,
  };
  const proposal = await createGearEditProposal({
    gearId,
    userId,
    payload: normalizedPayload,
    metadata: proposalMetadata,
    note: data.note ?? null,
  });
  let autoApproved = false;

  if (autoApprovalDecision.eligible) {
    let autoApprovedWebhookPayload:
      | Parameters<typeof notifyAutoApprovedChangeRequest>[0]
      | null = null;
    try {
      if (autoApprovalDecision.path === "staff") {
        await approveProposal(proposal.id, normalizedPayload, gearContext);
        autoApprovedWebhookPayload = {
          proposalId: proposal.id,
          gearId,
          gearType: gearMeta?.gearType ?? null,
          gearName: gearContext.gearName,
          gearSlug: gearContext.gearSlug,
          createdByLabel: submitterLabel,
          changedFieldCount: proposalStats.changedFieldCount,
          changedSectionCount: proposalStats.changedSectionCount,
          hasNote: Boolean(data.note?.trim()),
          approvalPath: "staff",
          trustedApprovedEditCount: null,
        };
      } else {
        await applyTrustedContributorProposalApproval(
          proposal.id,
          normalizedPayload,
          gearContext,
        );
        autoApprovedWebhookPayload = {
          proposalId: proposal.id,
          gearId,
          gearType: gearMeta?.gearType ?? null,
          gearName: gearContext.gearName,
          gearSlug: gearContext.gearSlug,
          createdByLabel: submitterLabel,
          changedFieldCount: proposalStats.changedFieldCount,
          changedSectionCount: proposalStats.changedSectionCount,
          hasNote: Boolean(data.note?.trim()),
          approvalPath: "trusted_add_only",
          trustedApprovedEditCount: autoApprovalDecision.approvedEdits,
        };
      }
      autoApproved = true;
    } catch (error) {
      console.error("[submitGearEditProposal] auto-approve failed", {
        proposalId: proposal.id,
        gearId,
        error,
      });
      autoApprovalDecision = {
        ...autoApprovalDecision,
        eligible: false,
        reasonCode: "auto_approval_apply_failed",
      };
      proposalMetadata = {
        autoApprovalDecision,
      };
      try {
        await updateGearEditMetadataData({
          gearEditId: proposal.id,
          metadata: proposalMetadata,
        });
      } catch (metadataError) {
        console.error(
          "[submitGearEditProposal] failed to persist auto-approval failure metadata",
          {
            proposalId: proposal.id,
            gearId,
            error: metadataError,
          },
        );
        throw Object.assign(
          new Error("Failed to persist auto-approval failure metadata"),
          {
            cause: metadataError,
            proposalId: proposal.id,
            gearId,
          },
        );
      }
    }

    if (autoApproved && autoApprovedWebhookPayload) {
      try {
        await notifyAutoApprovedChangeRequest(autoApprovedWebhookPayload);
      } catch (error) {
        console.error(
          "[submitGearEditProposal] auto-approved webhook notify failed",
          {
            proposalId: proposal.id,
            gearId,
            error,
          },
        );
      }
    }
  }
  if (!autoApproved) {
    console.info("[submitGearEditProposal] auto-approval skipped", {
      proposalId: proposal.id,
      gearId,
      userId,
      reasonCode: autoApprovalDecision.reasonCode,
      path: autoApprovalDecision.path,
      approvedEdits: autoApprovalDecision.approvedEdits,
      autoSubmit: autoApprovalDecision.autoSubmit,
      hasPendingEdits: autoApprovalDecision.hasPendingEdits,
    });
  }
  // Audit log
  try {
    await insertAuditLogData({
      action: "GEAR_EDIT_PROPOSE",
      actorUserId: userId,
      gearId,
      gearEditId: proposal.id,
      metadata: proposalMetadata,
    });
  } catch {}
  try {
    await track("gear_edit_submit_complete", {
      gearId,
      autoApproved,
    });
  } catch (eventErr) {
    console.error("Failed to record gear edit analytics", eventErr);
  }
  const resultProposal = autoApproved
    ? { ...proposal, status: "APPROVED" as const, metadata: proposalMetadata }
    : { ...proposal, metadata: proposalMetadata };

  if (resultProposal.status === "PENDING") {
    try {
      await notifyChangeRequestModerators({
        proposalId: resultProposal.id,
        gearId,
        gearType: gearMeta?.gearType ?? null,
        gearName: gearContext.gearName,
        gearSlug: gearContext.gearSlug,
        createdByLabel: submitterLabel,
        changedFieldCount: proposalStats.changedFieldCount,
        changedSectionCount: proposalStats.changedSectionCount,
        hasNote: Boolean(data.note?.trim()),
      });
    } catch (error) {
      console.error(
        "[submitGearEditProposal] moderator webhook notify failed",
        {
          proposalId: resultProposal.id,
          gearId,
          error,
        },
      );
    }
  }

  return { ok: true as const, proposal: resultProposal, autoApproved };
}

export async function fetchPendingEditId(slug: string) {
  const { user } = await getSessionOrThrow();
  const gearId = await resolveGearIdOrThrow(slug);
  return getPendingEditIdData(gearId, user.id);
}

export async function fetchPendingEdit(slug: string) {
  const { user } = await getSessionOrThrow();
  const gearId = await resolveGearIdOrThrow(slug);
  const pending = await fetchPendingEditForGear(gearId);
  if (!pending) return null;
  if (pending.createdById !== user.id) return null;
  return pending;
}

// counts moved to metrics service

export async function fetchPendingEditCountForGear(gearId: string) {
  return countPendingEditsForGear(gearId);
}

export type UnderConstructionRow = {
  id: string;
  slug: string;
  name: string;
  brandName: string | null;
  thumbnailUrl: string | null;
  hasImage: boolean;
  imageCount: number;
  imageCapacity: number;
  gearType: string;
  missingCount: number;
  missing: string[];
  completionPercent: number; // 0..100
  createdAt: Date;
  underConstruction: boolean;
  brandId?: string | null;
};

const UNDER_CONSTRUCTION_MIN_MISSING = 1;
const UNDER_CONSTRUCTION_MAX_COMPLETION = 40;
const LOW_COMPLETION_FALLBACK_LIMIT = 20;

function isUnderConstructionListCandidate(row: UnderConstructionRow) {
  return (
    row.missingCount >= UNDER_CONSTRUCTION_MIN_MISSING ||
    row.completionPercent < UNDER_CONSTRUCTION_MAX_COMPLETION
  );
}

function compareUnderConstructionRows(
  a: UnderConstructionRow,
  b: UnderConstructionRow,
) {
  // Most missing first, then lowest completion, then newest.
  if (b.missingCount !== a.missingCount) {
    return b.missingCount - a.missingCount;
  }
  if (a.completionPercent !== b.completionPercent) {
    return a.completionPercent - b.completionPercent;
  }
  return b.createdAt.getTime() - a.createdAt.getTime();
}

function compareCompletionRows(
  a: UnderConstructionRow,
  b: UnderConstructionRow,
) {
  if (a.completionPercent !== b.completionPercent) {
    return a.completionPercent - b.completionPercent;
  }
  return b.createdAt.getTime() - a.createdAt.getTime();
}

async function buildGearCompletenessRows(): Promise<UnderConstructionRow[]> {
  const rows = (await fetchAllGearForConstructionData()).filter((row) =>
    isPublishedGear(row),
  );

  const items = rows.map(toConstructionGearItem);

  const enriched = items.map((it, idx) => {
    const construction = getConstructionState(it);
    const missing = construction.missing;
    // True completion based on presence of fields in spec objects + core fields
    const src = rows[idx]!;
    let totalFields = 0;
    let filledFields = 0;
    const countObject = (obj: Record<string, unknown> | null | undefined) => {
      if (!obj) return;
      for (const [, v] of Object.entries(obj)) {
        totalFields++;
        if (v != null && !(typeof v === "string" && v.trim() === "")) {
          filledFields++;
        }
      }
    };
    if (src.cameraAll && it.gearType === "CAMERA") countObject(src.cameraAll);
    if (src.analogAll && it.gearType === "ANALOG_CAMERA")
      countObject(src.analogAll);
    if (src.lensAll && it.gearType === "LENS") countObject(src.lensAll);
    if (src.fixedAll && it.gearType !== "LENS") countObject(src.fixedAll);
    // include brand/mount core
    const coreValues = [it.brandId, it.mountId];
    totalFields += coreValues.length;
    for (const v of coreValues) if (v) filledFields++;

    const completionPercent =
      totalFields > 0 ? Math.round((filledFields / totalFields) * 100) : 0;

    const base = rows[idx]!;
    const supportsSideViews =
      base.gearType === "CAMERA" || base.gearType === "ANALOG_CAMERA";
    const supportedImageUrls = supportsSideViews
      ? [
          base.thumbnailUrl,
          base.topViewUrl,
          base.rearViewUrl,
          base.leftViewUrl,
          base.rightViewUrl,
        ]
      : [base.thumbnailUrl, base.topViewUrl];
    const imageCount = supportedImageUrls.filter(Boolean).length;

    return {
      id: base.id,
      slug: base.slug,
      name: base.name,
      brandName: base.brandName,
      thumbnailUrl: base.thumbnailUrl ?? null,
      hasImage: imageCount > 0,
      imageCount,
      imageCapacity: supportedImageUrls.length,
      gearType: base.gearType,
      missingCount: missing.length,
      missing,
      completionPercent,
      createdAt: base.createdAt,
      underConstruction: construction.underConstruction,
      brandId: rows[idx]!.brandId ?? null,
    } satisfies UnderConstructionRow;
  });

  return enriched;
}

/**
 * Compute under-construction items with a threshold.
 * thresholdMissing: minimum number of missing key specs to include (default 1)
 */
export async function listUnderConstruction(
  thresholdMissing = 1,
  minCompletionPercent?: number,
): Promise<UnderConstructionRow[]> {
  return (await buildGearCompletenessRows())
    .filter((r) => {
      const meetsMissing = r.missingCount >= thresholdMissing;
      const meetsLowCompletion =
        typeof minCompletionPercent === "number"
          ? r.completionPercent < minCompletionPercent
          : false;
      return meetsMissing || meetsLowCompletion;
    })
    .sort(compareUnderConstructionRows);
}

/** Return a random published gear path that would benefit from more data. */
export async function fetchRandomLowCompletionGearUrl(): Promise<
  string | null
> {
  const rows = await buildGearCompletenessRows();
  if (rows.length === 0) return null;

  const underConstructionRows = rows.filter(isUnderConstructionListCandidate);
  const candidates =
    underConstructionRows.length > 0
      ? underConstructionRows
      : [...rows]
          .sort(compareCompletionRows)
          .slice(0, LOW_COMPLETION_FALLBACK_LIMIT);
  const selected = candidates[Math.floor(Math.random() * candidates.length)];

  return selected ? `/gear/${selected.slug}` : null;
}

// --- Gear Alternatives ---

/**
 * Fetch alternatives for a gear item by slug (no auth required).
 * Returns the list of alternative gear items with metadata.
 */
export async function fetchGearAlternatives(
  slug: string,
): Promise<GearAlternativeRow[]> {
  const gearId = await resolveGearIdOrThrow(slug);
  return fetchGearAlternativesByGearId(gearId);
}

export const fetchGearAlternativesByGearId = cache(
  async function fetchGearAlternativesByGearId(
    gearId: string,
  ): Promise<GearAlternativeRow[]> {
    return fetchAlternativesByGearId(gearId);
  },
);

// Re-export type for convenience
export type { GearAlternativeRow };

export type { GearLineageRelationships };

/** Fetch the editor-only lineage selections for a gear item. */
export async function fetchGearLineage(
  slug: string,
): Promise<GearLineageRelationships> {
  const gearId = await resolveGearIdOrThrow(slug);
  return fetchGearLineageByGearIdService(gearId);
}

export const fetchGearLineageByGearIdService = cache(
  async function fetchGearLineageByGearIdService(
    gearId: string,
  ): Promise<GearLineageRelationships> {
    return fetchGearLineageByGearId(gearId);
  },
);

/** Editor-only relationship data for the gear tools dock. */
export async function fetchGearEditorRelationships(slug: string) {
  const session = await getSessionOrThrow();
  if (!requireRole(session.user, ["EDITOR"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }

  const gearId = await resolveGearIdOrThrow(slug);
  const [alternatives, lineage] = await Promise.all([
    fetchGearAlternativesByGearId(gearId),
    fetchGearLineageByGearIdService(gearId),
  ]);

  return { alternatives, lineage };
}

const alternativesInput = z.object({
  alternatives: z.array(
    z.object({
      gearId: z.string().min(1),
      isCompetitor: z.boolean(),
    }),
  ),
});

/**
 * Update alternatives for a gear item (requires EDITOR+ role).
 * Replaces all existing alternatives with the provided list.
 */
export async function updateGearAlternatives(
  slug: string,
  body: unknown,
): Promise<{ ok: true }> {
  const session = await getSessionOrThrow();
  if (!requireRole(session?.user, ["EDITOR", "ADMIN", "SUPERADMIN"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }

  const gearId = await resolveGearIdOrThrow(slug);
  const data = alternativesInput.parse(body);

  await setGearAlternativesData(
    gearId,
    data.alternatives.map((alt) => ({
      alternativeGearId: alt.gearId,
      isCompetitor: alt.isCompetitor,
    })),
  );

  return { ok: true };
}

const lineageInput = z.object({
  predecessorGearId: z.string().min(1).nullable(),
  successorGearId: z.string().min(1).nullable(),
});

/** Update reciprocal predecessor/successor relationships (requires EDITOR+). */
export async function updateGearLineage(
  slug: string,
  body: unknown,
): Promise<{ ok: true; affectedSlugs: string[] }> {
  const session = await getSessionOrThrow();
  if (!requireRole(session?.user, ["EDITOR", "ADMIN", "SUPERADMIN"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }

  const gearId = await resolveGearIdOrThrow(slug);
  const data = lineageInput.parse(body);
  const affectedIds = await setGearLineageData({ gearId, ...data });
  const affectedRows = await fetchGearLineageValidationRows(affectedIds);
  return { ok: true, affectedSlugs: affectedRows.map((row) => row.slug) };
}

const relationshipsInput = z.object({
  alternatives: z.array(
    z.object({ gearId: z.string().min(1), isCompetitor: z.boolean() }),
  ),
  predecessorGearId: z.string().min(1).nullable(),
  successorGearId: z.string().min(1).nullable(),
});

/** Atomically update alternatives and reciprocal lineage (requires EDITOR+). */
export async function updateGearRelationships(
  slug: string,
  body: unknown,
): Promise<{ ok: true; affectedSlugs: string[] }> {
  const session = await getSessionOrThrow();
  if (!requireRole(session?.user, ["EDITOR", "ADMIN", "SUPERADMIN"])) {
    throw Object.assign(new Error("Unauthorized"), { status: 401 });
  }
  const gearId = await resolveGearIdOrThrow(slug);
  const data = relationshipsInput.parse(body);
  const affectedSlugs = await updateGearRelationshipsData({
    gearId,
    predecessorGearId: data.predecessorGearId,
    successorGearId: data.successorGearId,
    alternatives: data.alternatives.map((alternative) => ({
      alternativeGearId: alternative.gearId,
      isCompetitor: alternative.isCompetitor,
    })),
  });
  return { ok: true, affectedSlugs };
}
