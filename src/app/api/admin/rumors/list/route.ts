import { NextResponse } from "next/server";
import { fetchRumoredGearAdmin } from "~/server/admin/rumors/service";

const PAGE_SIZE_OPTIONS = new Set([10, 20, 50, 100]);

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const page = Math.max(Number.parseInt(params.get("page") ?? "1", 10) || 1, 1);
  const requestedLimit =
    Number.parseInt(params.get("limit") ?? "20", 10) || 20;
  const limit = PAGE_SIZE_OPTIONS.has(requestedLimit) ? requestedLimit : 20;
  const q = params.get("q") ?? undefined;
  const result = await fetchRumoredGearAdmin({
    limit,
    offset: (page - 1) * limit,
    q,
  });

  return NextResponse.json(result);
}
