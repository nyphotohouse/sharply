# Owned Copies

Users can own more than one physical copy of the same gear item (for example
two bodies of one camera, possibly in different colors). The collection shows
one card per copy, and each copy has its own collection colorway.

## Data model

- `ownerships` (one row per user + gear) is still the source of truth for
  "does this user own this item". That row **is the first copy** and keeps its
  own `colorwayId`.
- `ownership_copies` holds every **additional** copy: `id`, `userId`, `gearId`,
  nullable `colorwayId` (`ON DELETE SET NULL`), `createdAt`. A composite foreign
  key to `ownerships (user_id, gear_id)` cascades, so removing ownership removes
  every extra copy.
- Existing ownerships need no backfill; they are simply single-copy items.
- A user can track at most `MAX_OWNED_COPIES_PER_GEAR` copies (primary +
  extras) per item, defined in `src/lib/collection/owned-copies.ts`.

Because `ownerships` stays one row per user, owner counts used by popularity
and badges (`count(*)` on `ownerships`) still mean "users who own this item"
and ignore extra copies.

## Read model

`fetchUserOwnedItems` (`src/server/users/service.ts`) returns one `GearItem`
per copy: the primary copy first (`ownershipCopyId: null`), then extras oldest
first (`ownershipCopyId` = the copy row id). Each entry carries its own
`selectedColorwayId` and colorway-aware `thumbnailUrl`. Collection UIs key
copies with `getOwnedCopyKey(item)` rather than `item.id`. The profile item
count therefore counts physical copies.

## Mutations (`src/server/gear/service.ts`)

- `addOwnedGearCopy({ gearId, colorwayId? })` requires existing ownership and
  enforces the copy limit.
- `updateOwnedGearColorway({ gearId, copyId?, colorwayId })` updates the
  primary row when `copyId` is null/omitted, otherwise the extra copy.
- `removeOwnedGearCopy({ gearId, copyId })` only runs while another copy
  remains. Removing the primary copy (`copyId: null`) **promotes** the oldest
  extra copy: its colorway moves onto the `ownerships` row and the extra row is
  deleted. It returns all remaining copies so clients can resync copy ids.
- Removing the last copy is ownership removal and still goes through
  `toggleOwnership` (analytics and existing undo behavior unchanged). The gear
  page "owned" toggle removes the item and all of its copies.

## Manage collection UI

The manage collection modal lists one row per copy. Each row has a colorway
picker, an "add another copy" button (new copies start on the default image),
and a remove button that removes just that copy (with undo) or, for the last
copy, the item itself.
