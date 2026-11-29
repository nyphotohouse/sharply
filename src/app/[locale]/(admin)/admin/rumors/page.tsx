import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "~/auth";
import { requireRole } from "~/lib/auth/auth-helpers";
import { RumorsTable } from "./rumors-table";

export const dynamic = "force-dynamic";

export default async function AdminRumorsPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  if (!session?.user) {
    redirect("/auth/signin?callbackUrl=/admin/rumors");
  }
  if (!requireRole(session.user, ["ADMIN"])) {
    redirect("/admin");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Rumors</h1>
        <p className="text-muted-foreground mt-2 max-w-3xl text-sm">
          Review rumored gear items. Redirect items that became a different
          product, or permanently delete rumors that never happened.
        </p>
      </div>
      <RumorsTable />
    </div>
  );
}
