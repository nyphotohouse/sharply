import type { CSSProperties } from "react";
import Logo from "public/logo";
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "./dimensions";
import { DitherBackground } from "./dither-background";

export { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "./dimensions";

export type OgImageContent = {
  title: string;
  subtitle: string;
  titleAlignment?: "center" | "bottom";
  fontFamily?: CSSProperties["fontFamily"];
};

function getTitleFontSize(title: string) {
  if (title.includes("\n")) {
    const longestLineLength = Math.max(
      ...title.split("\n").map((line) => line.length),
    );
    if (longestLineLength > 36) return 44;
    if (longestLineLength > 30) return 50;
    if (longestLineLength > 24) return 56;
    if (longestLineLength > 18) return 64;
    return 72;
  }

  if (title.length > 52) return 48;
  if (title.length > 40) return 56;
  if (title.length > 28) return 64;
  return 86;
}

function getSubtitleFontSize(subtitle: string) {
  if (subtitle.length > 100) return 21;
  if (subtitle.length > 72) return 23;
  return 25;
}

export function OgImage({
  title,
  subtitle,
  titleAlignment = "bottom",
  fontFamily = "Archivo, sans-serif",
}: OgImageContent) {
  return (
    <div
      style={{
        position: "relative",
        display: "flex",
        width: OG_IMAGE_WIDTH,
        height: OG_IMAGE_HEIGHT,
        minHeight: 0,
        overflow: "hidden",
        boxSizing: "border-box",
        color: "#101010",
        backgroundColor: "#ffffff",
        fontFamily,
      }}
    >
      <DitherBackground />

      <div
        style={{
          position: "relative",
          display: "flex",
          width: "100%",
          height: "100%",
          boxSizing: "border-box",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "7.5% 7.5%",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
          }}
        >
          <Logo
            width={24}
            height={24}
            aria-hidden="true"
            style={{ display: "block", flexShrink: 0, fill: "#101010" }}
          />
          <span
            style={{
              color: "#101010",
              fontSize: 36,
              fontWeight: 700,
              letterSpacing: -0.8,
            }}
          >
            Sharply
          </span>
        </div>

        <div
          style={{
            position: "relative",
            display: "flex",
            flex: 1,
            width: "100%",
            flexDirection: "column",
            alignItems: "flex-start",
            gap: 28,
            paddingTop: 32,
          }}
        >
          <div
            style={{
              display: "flex",
              ...(titleAlignment === "center"
                ? {
                    position: "absolute" as const,
                    top: "50%",
                    transform: "translateY(-50%)",
                  }
                : { marginTop: "auto" }),
              maxWidth: "80%",
              color: "#101010",
              fontSize: getTitleFontSize(title),
              fontWeight: 700,
              lineHeight: 1.02,
              letterSpacing: -3.7,
              whiteSpace: "pre-line",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "-webkit-box",
              ...(titleAlignment === "center"
                ? { position: "absolute" as const, bottom: 0 }
                : {}),
              maxWidth: "86%",
              WebkitBoxOrient: "vertical",
              WebkitLineClamp: 2,
              overflow: "hidden",
              textOverflow: "ellipsis",
              color: "#262626",
              fontSize: getSubtitleFontSize(subtitle),
              fontWeight: 400,
              lineHeight: 1.38,
            }}
          >
            {subtitle}
          </div>
        </div>
      </div>
    </div>
  );
}
