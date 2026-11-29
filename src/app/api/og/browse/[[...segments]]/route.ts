import { createBrowseOgImage } from "../response";

export const runtime = "nodejs";
export const revalidate = 86400;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ segments?: string[] }> },
) {
  const { segments = [] } = await params;
  return createBrowseOgImage(segments);
}
