import type { Metadata } from "next";
import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import Link from "next/link";
import { VideoSpecsSummary } from "~/app/[locale]/(pages)/gear/_components/video/video-summary";
import { auth } from "~/auth";
import { requireRole } from "~/lib/auth/auth-helpers";
import {
  formatDateWithPrecision,
  getPairedDatePrecision,
} from "~/lib/format/date";
import { formatPrecaptureSupport, formatPrice } from "~/lib/mapping";
import {
  formatAnalogCameraType,
  formatAnalogExposureMode,
  formatAnalogFilmTransport,
  formatAnalogFocusAid,
  formatAnalogIsoSettingMethod,
  formatAnalogMedium,
  formatAnalogMeteringDisplay,
  formatAnalogMeteringMode,
  formatAnalogShutterType,
  formatAnalogViewfinderType,
} from "~/lib/mapping/analog-types-map";
import { sensorNameFromSlug } from "~/lib/mapping/sensor-map";
import { humanizeKey } from "~/lib/utils";
import { withDefaultOgImages } from "~/lib/seo/default-og-image";
import {
  type VideoModeNormalized,
  normalizedToCameraVideoModes,
} from "~/lib/video/mode-schema";
import { buildVideoDisplayBundle } from "~/lib/video/transform";
import { fetchGearEditById } from "~/server/gear/service";

const describeUnknownValue = (value: unknown): string => {
  if (value == null) return "Empty";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.map(describeUnknownValue).join(", ");
  }
  try {
    return JSON.stringify(value);
  } catch {
    return "[unserializable value]";
  }
};

const formatProposalFieldLabel = (
  key: string,
  viewfinderEyePointLabel: string,
): string =>
  key === "viewfinderEyePointMm" ? viewfinderEyePointLabel : humanizeKey(key);

const formatEyePoint = (key: string, value: unknown): string | undefined => {
  if (key !== "viewfinderEyePointMm" || value == null) return undefined;
  const number = Number(value);
  return Number.isFinite(number) ? `${number.toFixed(2)} mm` : undefined;
};

const formatStorageForDisplay = (value: unknown): string | undefined => {
  const num = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(num)) return undefined;
  if (num >= 1000) {
    const tb = num / 1000;
    const formattedTb = Number.isInteger(tb) ? tb.toFixed(0) : tb.toFixed(1);
    return `${formattedTb} TB`;
  }
  const formattedGb = Number.isInteger(num) ? num.toFixed(0) : num.toFixed(1);
  return `${formattedGb} GB`;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return withDefaultOgImages(
    {
      title: "Edit Submitted",
      openGraph: { title: "Edit Submitted" },
    },
    locale,
  );
}

interface EditSuccessPageProps {
  searchParams: Promise<{ id?: string }>;
}

export default async function EditSuccessPage({
  searchParams,
}: EditSuccessPageProps) {
  const locale = await getLocale();
  const tGearDetail = await getTranslations({
    locale,
    namespace: "gearDetail",
  });
  const viewfinderEyePointLabel = tGearDetail(
    "specRegistry.sections.camera-hardware.fields.viewfinderEyePointMm.label",
  );
  const { id } = await searchParams;
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const user = session?.user;
  const isAdmin = requireRole(user, ["ADMIN"]);

  if (!id) {
    return (
      <div className="container mx-auto mt-24 min-h-screen max-w-3xl p-6">
        <h1 className="text-2xl font-semibold">Submission received</h1>
        <p className="text-muted-foreground mt-2">
          Your suggestion was submitted. We couldn't find an edit id in the URL,
          but you can go back to browsing.
        </p>
        <div className="mt-6">
          <Link href="/" className="text-primary text-sm">
            ← Back to home
          </Link>
          {isAdmin ? (
            <div className="mt-2">
              <Link href="/admin" className="text-primary text-sm">
                → Open admin
              </Link>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  const edit = await fetchGearEditById(id);
  const videoModesPayload = Array.isArray((edit?.payload as any)?.videoModes)
    ? ((edit?.payload as any).videoModes as VideoModeNormalized[])
    : [];
  const videoSummaryBundle =
    videoModesPayload.length > 0
      ? buildVideoDisplayBundle(normalizedToCameraVideoModes(videoModesPayload))
      : null;

  return (
    <div className="container mx-auto mt-24 min-h-screen max-w-3xl p-6">
      <div className="mb-6">
        {edit?.gearSlug ? (
          <Link
            href={`/gear/${edit.gearSlug}`}
            className="text-primary text-sm"
          >
            ← Back to {edit.gearName}
          </Link>
        ) : (
          <Link href="/" className="text-primary text-sm">
            ← Back to home
          </Link>
        )}
      </div>

      <div className="space-y-3">
        <h1 className="text-2xl font-semibold">
          {edit?.status === "APPROVED"
            ? "Your change request was automatically approved!"
            : "Thanks for your suggestion!"}
        </h1>
        <p className="text-muted-foreground">Submission ID: {id}</p>
        {edit?.status ? (
          <p className="text-muted-foreground">Current status: {edit.status}</p>
        ) : null}
        {edit?.status === "PENDING" && (
          <p className="text-muted-foreground">
            Your submission has been queued for review by our moderators. You’ll
            be notified if it’s approved or if we need more details.
          </p>
        )}
        {edit?.status === "APPROVED" && (
          <p className="text-muted-foreground">
            Your suggestion was approved and applied immediately, so the gear
            page is already updated. Thank you for contributing.
          </p>
        )}
        {edit?.status === "REJECTED" && (
          <p className="text-muted-foreground">
            Your suggestion was reviewed but not approved. You can submit
            another update from the gear page.
          </p>
        )}
        {edit?.status === "MERGED" && (
          <p className="text-muted-foreground">
            This submission was merged into another approved edit for the same
            gear.
          </p>
        )}

        {/* Payload preview */}
        {!!edit?.payload && (
          <div className="bg-muted/40 border-border space-y-4 rounded-md border p-3 text-sm">
            {Object.keys(edit.payload as any).length === 0 ? (
              <p className="text-muted-foreground">No changes detected.</p>
            ) : (
              <>
                {videoSummaryBundle && (
                  <div>
                    <div className="mb-1 font-medium">Video Summary</div>
                    <VideoSpecsSummary
                      summaryLines={videoSummaryBundle.summaryLines}
                      matrix={videoSummaryBundle.matrix}
                      codecLabels={videoSummaryBundle.codecLabels}
                      enableDetailHover
                    />
                  </div>
                )}
                {(edit.payload as any).core && (
                  <div>
                    <div className="mb-1 font-medium">Core</div>
                    <ul className="list-disc pl-5">
                      {Object.entries((edit.payload as any).core).map(
                        ([k, v]) => {
                          let display: string = String(v as any);
                          if (
                            k === "msrpUsdCents" ||
                            k === "msrpNowUsdCents" ||
                            k === "msrpAtLaunchUsdCents"
                          )
                            display = formatPrice(v as number);
                          if (
                            k === "releaseDate" ||
                            k === "announcedDate" ||
                            k === "discontinuedDate"
                          )
                            display = formatDateWithPrecision(v as any, {
                              locale,
                              precision: getPairedDatePrecision(
                                k,
                                (edit.payload as any).core,
                              ),
                            });
                          return (
                            <li key={String(k)}>
                              <span className="text-muted-foreground">
                                {formatProposalFieldLabel(
                                  String(k),
                                  viewfinderEyePointLabel,
                                )}
                                :
                              </span>{" "}
                              <span className="font-medium">{display}</span>
                            </li>
                          );
                        },
                      )}
                    </ul>
                  </div>
                )}
                {(edit.payload as any).analogCamera && (
                  <div>
                    <div className="mb-1 font-medium">Analog Camera</div>
                    <ul className="list-disc pl-5">
                      {Object.entries(
                        (edit.payload as any).analogCamera as Record<
                          string,
                          unknown
                        >,
                      ).map(([k, v]) => {
                        let display: string | undefined;
                        if (k === "cameraType")
                          display = formatAnalogCameraType(v as string);
                        else if (k === "captureMedium")
                          display = formatAnalogMedium(v as string);
                        else if (k === "filmTransportType")
                          display = formatAnalogFilmTransport(v as string);
                        else if (k === "viewfinderType")
                          display = formatAnalogViewfinderType(v as string);
                        else if (k === "viewfinderEyePointMm")
                          display = formatEyePoint(k, v);
                        else if (k === "shutterType")
                          display = formatAnalogShutterType(v as string);
                        else if (k === "isoSettingMethod")
                          display = formatAnalogIsoSettingMethod(v as string);
                        else if (k === "meteringModes" && Array.isArray(v))
                          display = (v as string[])
                            .map((m) => formatAnalogMeteringMode(m) ?? m)
                            .join(", ");
                        else if (
                          k === "meteringDisplayTypes" &&
                          Array.isArray(v)
                        )
                          display = (v as string[])
                            .map((m) => formatAnalogMeteringDisplay(m) ?? m)
                            .join(", ");
                        else if (k === "exposureModes" && Array.isArray(v))
                          display = (v as string[])
                            .map((m) => formatAnalogExposureMode(m) ?? m)
                            .join(", ");
                        else if (k === "focusAidTypes" && Array.isArray(v))
                          display = (v as string[])
                            .map((m) => formatAnalogFocusAid(m) ?? m)
                            .join(", ");
                        if (display === undefined)
                          display = describeUnknownValue(v);
                        return (
                          <li key={String(k)}>
                            <span className="text-muted-foreground">
                              {formatProposalFieldLabel(
                                String(k),
                                viewfinderEyePointLabel,
                              )}
                              :
                            </span>{" "}
                            <span className="font-medium">{display}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}
                {(edit.payload as any).camera && (
                  <div>
                    <div className="mb-1 font-medium">Camera</div>
                    <ul className="list-disc pl-5">
                      {Object.entries((edit.payload as any).camera).map(
                        ([k, v]) => {
                          let display: string = String(v as any);
                          if (k === "sensorFormatId")
                            display = sensorNameFromSlug(v as string);
                          if (k === "precaptureSupportLevel") {
                            display =
                              formatPrecaptureSupport(v) ??
                              describeUnknownValue(v);
                          }
                          if (k === "internalStorageGb") {
                            display =
                              formatStorageForDisplay(v) ??
                              describeUnknownValue(v);
                          }
                          if (k === "viewfinderEyePointMm") {
                            display =
                              formatEyePoint(k, v) ?? describeUnknownValue(v);
                          }
                          return (
                            <li key={String(k)}>
                              <span className="text-muted-foreground">
                                {formatProposalFieldLabel(
                                  String(k),
                                  viewfinderEyePointLabel,
                                )}
                                :
                              </span>{" "}
                              <span className="font-medium">{display}</span>
                            </li>
                          );
                        },
                      )}
                    </ul>
                  </div>
                )}
                {(edit.payload as any).lens && (
                  <div>
                    <div className="mb-1 font-medium">Lens</div>
                    <ul className="list-disc pl-5">
                      {Object.entries((edit.payload as any).lens).map(
                        ([k, v]) => (
                          <li key={String(k)}>
                            <span className="text-muted-foreground">
                              {String(k)}:
                            </span>{" "}
                            <span className="font-medium">{String(v)}</span>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
                {(edit.payload as any).fixedLens && (
                  <div>
                    <div className="mb-1 font-medium">Fixed Lens</div>
                    <ul className="list-disc pl-5">
                      {Object.entries((edit.payload as any).fixedLens).map(
                        ([k, v]) => (
                          <li key={String(k)}>
                            <span className="text-muted-foreground">
                              {humanizeKey(String(k))}:
                            </span>{" "}
                            <span className="font-medium">{String(v)}</span>
                          </li>
                        ),
                      )}
                    </ul>
                  </div>
                )}
                {Array.isArray((edit.payload as any).cameraCardSlots) && (
                  <div>
                    <div className="mb-1 font-medium">Card Slots</div>
                    <ul className="list-disc pl-5">
                      {((edit.payload as any).cameraCardSlots as any[]).map(
                        (s, i) => {
                          const ff = Array.isArray(s.supportedFormFactors)
                            ? (s.supportedFormFactors as string[]).join(", ")
                            : "";
                          const buses = Array.isArray(s.supportedBuses)
                            ? (s.supportedBuses as string[]).join(", ")
                            : "";
                          const speeds = Array.isArray(s.supportedSpeedClasses)
                            ? (s.supportedSpeedClasses as string[]).join(", ")
                            : "";
                          const details = [ff, buses, speeds]
                            .filter(Boolean)
                            .join(" | ");
                          return (
                            <li key={i}>
                              <span className="text-muted-foreground">
                                Slot {s.slotIndex}:
                              </span>{" "}
                              <span className="font-medium">{details}</span>
                            </li>
                          );
                        },
                      )}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        <ul className="text-muted-foreground list-disc pl-6">
          {edit?.status === "PENDING" && (
            <li>Edits are typically reviewed within 24–72 hours.</li>
          )}
          <li>You can continue browsing; this page is safe to close.</li>
          <li>
            Want to help more? Submit additional edits from the gear page
            anytime.
          </li>
        </ul>

        {edit?.gearSlug && (
          <div className="pt-2">
            <Link
              href={`/gear/${edit.gearSlug}${edit?.gearType ? `#suggest` : ""}`}
              className="text-primary text-sm"
            >
              Go to gear page
            </Link>
          </div>
        )}
        {isAdmin ? (
          <div className="pt-2">
            <Link href="/admin" className="text-primary text-sm">
              Open admin dashboard
            </Link>
          </div>
        ) : null}
      </div>
    </div>
  );
}
