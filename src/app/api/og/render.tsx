import { ImageResponse } from "next/og";
import {
  OgImage,
  OG_IMAGE_HEIGHT,
  OG_IMAGE_WIDTH,
  type OgImageContent,
} from "~/components/og/og-image";

const ARCHIVO_400_FONT_URL =
  "https://cdn.jsdelivr.net/fontsource/fonts/archivo@latest/latin-400-normal.woff";
const ARCHIVO_700_FONT_URL =
  "https://cdn.jsdelivr.net/fontsource/fonts/archivo@latest/latin-700-normal.woff";

let fontPromise: Promise<
  { regular: ArrayBuffer; bold: ArrayBuffer } | null
> | null = null;

async function getFonts() {
  if (!fontPromise) {
    fontPromise = (async () => {
      try {
        const [regularResponse, boldResponse] = await Promise.all([
          fetch(ARCHIVO_400_FONT_URL),
          fetch(ARCHIVO_700_FONT_URL),
        ]);
        if (!regularResponse.ok || !boldResponse.ok) {
          throw new Error("Unable to fetch Archivo font files");
        }
        const [regular, bold] = await Promise.all([
          regularResponse.arrayBuffer(),
          boldResponse.arrayBuffer(),
        ]);
        return { regular, bold };
      } catch {
        return null;
      }
    })();
  }

  return fontPromise;
}

type RenderOgImageOptions = Pick<
  OgImageContent,
  "title" | "subtitle" | "titleAlignment"
>;

export async function renderOgImage({
  title,
  subtitle,
  titleAlignment,
}: RenderOgImageOptions) {
  const fonts = await getFonts();

  return new ImageResponse(
    <OgImage
      title={title}
      subtitle={subtitle}
      titleAlignment={titleAlignment}
      fontFamily="Archivo, sans-serif"
    />,
    {
      width: OG_IMAGE_WIDTH,
      height: OG_IMAGE_HEIGHT,
      fonts: fonts
        ? [
            {
              name: "Archivo",
              data: fonts.regular,
              weight: 400,
              style: "normal",
            },
            {
              name: "Archivo",
              data: fonts.bold,
              weight: 700,
              style: "normal",
            },
          ]
        : undefined,
    },
  );
}
