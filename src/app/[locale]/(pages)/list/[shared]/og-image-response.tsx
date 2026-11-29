import { getTranslations } from "next-intl/server";
import { renderOgImage } from "~/app/api/og/render";
import { fetchPublicSharedListByParam } from "~/server/user-lists/service";

export async function createSharedListOgImage(locale: string, shared: string) {
  const [t, payload] = await Promise.all([
    getTranslations({ locale, namespace: "sharedList" }),
    fetchPublicSharedListByParam(shared).catch(() => null),
  ]);

  const ownerName = payload
    ? payload.owner.name || payload.owner.handle || t("sharplyMember")
    : "";

  return renderOgImage({
    title: payload?.list.name ?? "Sharply",
    subtitle: payload ? t("sharedByOwner", { owner: ownerName }) : "",
  });
}
