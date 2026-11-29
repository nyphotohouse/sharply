import { ImageResponse } from "next/og";
import type { ComponentProps } from "react";
import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "~/components/og/dimensions";
import { HallOfFameCard } from "~/components/og/hall-of-fame-card";

const CRIMSON_ITALIC_FONT_URL =
  "https://cdn.jsdelivr.net/fontsource/fonts/crimson-text@latest/latin-400-italic.woff";

const ARCHIVO_FONT_URL =
  "https://cdn.jsdelivr.net/fontsource/fonts/archivo@latest/latin-400-normal.woff";

const ARCHIVO_BOLD_FONT_URL =
  "https://cdn.jsdelivr.net/fontsource/fonts/archivo@latest/latin-700-normal.woff";

async function loadFont(url: string) {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(3000),
    });
    return response.ok ? await response.arrayBuffer() : null;
  } catch {
    return null;
  }
}

export async function renderHallOfFameImage(
  content: ComponentProps<typeof HallOfFameCard>,
) {
  const [titleFont, subtitleFont, logoFont] = await Promise.all([
    loadFont(CRIMSON_ITALIC_FONT_URL),
    loadFont(ARCHIVO_FONT_URL),
    loadFont(ARCHIVO_BOLD_FONT_URL),
  ]);
  return new ImageResponse(<HallOfFameCard {...content} />, {
    width: OG_IMAGE_WIDTH,
    height: OG_IMAGE_HEIGHT,
    fonts: [
      ...(titleFont
        ? [{ name: "Crimson Text", data: titleFont, style: "italic" as const }]
        : []),
      ...(subtitleFont ? [{ name: "Archivo", data: subtitleFont }] : []),
      ...(logoFont ? [{ name: "Archivo", data: logoFont, weight: 700 as const }] : []),
    ],
  });
}
