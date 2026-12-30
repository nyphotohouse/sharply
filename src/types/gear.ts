import { type ENUMS } from "~/lib/constants";
import type { VideoModeNormalized } from "~/lib/video/mode-schema";
import type {
  afAreaModes,
  analogCameraSpecs,
  brands,
  cameraCardSlots,
  cameraSpecs,
  cameraVideoModes,
  fixedLensSpecs,
  gear,
  gearAliases,
  gearColorways,
  gearEdits,
  gearRawSamples,
  gearTags,
  gearPublicationStateEnum,
  gearRegionEnum,
  lensSpecs,
  mounts,
  tags,
  popularityEventTypeEnum,
  rawSamples,
  sensorFormats,
} from "~/server/db/schema";

// Base types from schema
export type Gear = typeof gear.$inferSelect;
export type CameraSpecs = typeof cameraSpecs.$inferSelect;
export type AnalogCameraSpecs = typeof analogCameraSpecs.$inferSelect;
export type LensSpecs = typeof lensSpecs.$inferSelect;
export type FixedLensSpecs = typeof fixedLensSpecs.$inferSelect;
export type Brand = typeof brands.$inferSelect;
export type Mount = typeof mounts.$inferSelect;
export type SensorFormat = typeof sensorFormats.$inferSelect;
export type GearEditProposal = typeof gearEdits.$inferSelect;
export type AfAreaMode = typeof afAreaModes.$inferSelect;

export type EnrichedCameraSpecs = CameraSpecs & {
  afAreaModes?: AfAreaMode[] | null;
};

export type CameraCardSlot = typeof cameraCardSlots.$inferSelect;
export type CameraVideoMode = typeof cameraVideoModes.$inferSelect;
export type RawSample = typeof rawSamples.$inferSelect;
export type GearRawSample = typeof gearRawSamples.$inferSelect;
export type GearAlias = typeof gearAliases.$inferSelect;
export type GearColorway = typeof gearColorways.$inferSelect;
export type Tag = typeof tags.$inferSelect;
export type GearTagDisplay = Pick<
  Tag,
  "id" | "name" | "slug" | "description" | "icon" | "createdAt" | "updatedAt"
>;
export type GearTag = typeof gearTags.$inferSelect;
export type GearRegion = (typeof gearRegionEnum.enumValues)[number];
export type GearPublicationState =
  (typeof gearPublicationStateEnum.enumValues)[number];

export type GearSummary = Pick<
  Gear,
  | "id"
  | "slug"
  | "name"
  | "thumbnailUrl"
  | "releaseDate"
  | "releaseDatePrecision"
  | "announcedDate"
  | "announceDatePrecision"
  | "publicationState"
> & {
  brandName: string | null;
};

// Unified gear item types
export type GearItem = Gear & {
  brands?: Brand | null;
  mounts?: Mount | null;
  mountIds?: string[] | null; // Canonical multi-mount list
  regionalAliases?: GearAlias[] | null;
  cameraSpecs?: EnrichedCameraSpecs | null;
  analogCameraSpecs?: AnalogCameraSpecs | null;
  lensSpecs?: LensSpecs | null;
  fixedLensSpecs?: FixedLensSpecs | null;
  afAreaModes?: AfAreaMode[] | null;
  cameraCardSlots?: CameraCardSlot[] | null;
  videoModes?: (CameraVideoMode | VideoModeNormalized)[] | null;
  rawSamples?: RawSample[] | null;
  colorways?: GearColorway[] | null;
  tags?: GearTagDisplay[] | null;
  selectedColorwayId?: string | null;
  /** Owned-collection reads only: null = primary ownership row, otherwise an extra copy id. */
  ownershipCopyId?: string | null;
};

export type PopularityEventType =
  (typeof popularityEventTypeEnum.enumValues)[number];

export type { AdminGearTableRow } from "~/server/admin/gear/service";

export type GearType = (typeof ENUMS.gear_type)[number];
