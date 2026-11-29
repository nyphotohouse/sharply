import { OG_IMAGE_HEIGHT, OG_IMAGE_WIDTH } from "./dimensions";

const DITHER_CELL_SIZE = 4;
const BAYER_MATRIX_SIZE = 8;
const BAYER_LEVELS = 3;
const BAYER_CELL_COUNT = BAYER_MATRIX_SIZE * BAYER_MATRIX_SIZE;

function getBayerThreshold(x: number, y: number) {
  let value = 0;
  let weight = BAYER_CELL_COUNT * 0.25;

  for (let level = 0; level < BAYER_LEVELS; level += 1) {
    const bitX = x % 2;
    const bitY = y % 2;
    value += weight * ((2 * bitX + 3 * bitY) % 4);
    x = Math.floor(x / 2);
    y = Math.floor(y / 2);
    weight *= 0.25;
  }

  return (value + 0.5) / BAYER_CELL_COUNT;
}

function gaussianField(
  x: number,
  y: number,
  centerX: number,
  centerY: number,
  radiusX: number,
  radiusY: number,
) {
  const dx = (x - centerX) / radiusX;
  const dy = (y - centerY) / radiusY;
  return Math.exp(-2.2 * (dx * dx + dy * dy));
}

function createDitherPath() {
  const cellsX = OG_IMAGE_WIDTH / DITHER_CELL_SIZE;
  const cellsY = OG_IMAGE_HEIGHT / DITHER_CELL_SIZE;
  const path: string[] = [];

  for (let row = 0; row < cellsY; row += 1) {
    for (let column = 0; column < cellsX; column += 1) {
      const x = (column + 0.5) / cellsX;
      const y = (row + 0.5) / cellsY;
      const field = Math.min(
        1,
        0.4 * gaussianField(x, y, 0.99, 0.02, 0.52, 0.62) +
          0.38 * gaussianField(x, y, 0.01, 0.98, 0.52, 0.62),
      );
      const threshold = getBayerThreshold(
        column % BAYER_MATRIX_SIZE,
        row % BAYER_MATRIX_SIZE,
      );

      if (field <= threshold) continue;

      const left = column * DITHER_CELL_SIZE;
      const top = row * DITHER_CELL_SIZE;
      path.push(
        `M${left} ${top}h${DITHER_CELL_SIZE}v${DITHER_CELL_SIZE}h-${DITHER_CELL_SIZE}z`,
      );
    }
  }

  return path.join("");
}

const DITHER_PATH = createDitherPath();

/** Static Bayer dithering derived from Magic UI's Dither threshold pattern. */
export function DitherBackground() {
  return (
    <svg
      aria-hidden="true"
      width={OG_IMAGE_WIDTH}
      height={OG_IMAGE_HEIGHT}
      viewBox={`0 0 ${OG_IMAGE_WIDTH} ${OG_IMAGE_HEIGHT}`}
      style={{ position: "absolute", inset: 0, display: "block" }}
    >
      <rect
        x="0"
        y="0"
        width={OG_IMAGE_WIDTH}
        height={OG_IMAGE_HEIGHT}
        fill="#ffffff"
      />
      <path d={DITHER_PATH} fill="#bdbdbd" opacity={0.5} />
    </svg>
  );
}
