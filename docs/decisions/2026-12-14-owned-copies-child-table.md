# Owned Copies as a Child Table of Ownerships

- **Date:** 2026-12-14
- **Status:** Accepted
- **Related:** `docs/features/owned-copies.md`, `docs/gear-images/color-variations.md`

## Context

Collections need to show the same gear item more than once when a user owns
several copies, and each copy can have a different colorway. `ownerships` has a
`(user_id, gear_id)` primary key with one `colorway_id`, and popularity/badge
queries treat each row as one owner.

## Decision

Keep `ownerships` as one row per user + gear (the first copy) and store
additional copies in a new `ownership_copies` table with a cascading composite
foreign key to `ownerships`. Removing the primary copy while extras exist
promotes the oldest extra into the `ownerships` row.

## Alternatives considered

- **`quantity` column on `ownerships`:** simplest, but every copy would share
  one colorway.
- **Surrogate id on `ownerships` / one row per copy everywhere:** cleanest
  model, but changes the primary key, needs a data backfill, and changes the
  meaning of every `count(*)` over ownerships (popularity, badges).

## Consequences

- No backfill: existing rows are single-copy ownerships.
- Owner counts stay "distinct users" without query changes.
- Readers that need copies must merge `ownerships` + `ownership_copies`
  (centralized in `fetchOwnedGearItems`), and copy identity for the primary is
  `ownershipCopyId: null`, which can shift on promotion.
- Per-copy metadata (serial number, shutter count, purchase date) can be added
  later, but would have to live on both the primary row and the copies table, or
  move to a one-row-per-copy model at that point.
