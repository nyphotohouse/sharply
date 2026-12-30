import type { GearItem } from "~/types/gear";

/** Max physical copies (primary ownership + extras) a user can track per gear item. */
export const MAX_OWNED_COPIES_PER_GEAR = 10;

const PRIMARY_COPY_KEY = "primary";

/**
 * Stable identity for one owned copy in collection views. The primary copy is
 * the `ownerships` row itself (`ownershipCopyId` null); extras use their row id.
 */
export function getOwnedCopyKey(
  item: Pick<GearItem, "id" | "ownershipCopyId">,
) {
  return `${item.id}:${item.ownershipCopyId ?? PRIMARY_COPY_KEY}`;
}
