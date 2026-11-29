import { renderOgImage } from "../render";
import { buildSeo } from "~/server/gear/browse/service";

export async function createBrowseOgImage(segments: string[] = []) {
  const { title, description } = await buildSeo({ segments });
  return renderOgImage({ title, subtitle: description });
}
