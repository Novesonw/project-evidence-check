import { getScanStore } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  try {
    getScanStore().getRecentScans(1);
    return Response.json({ ok: true, service: "project-evidence-check" });
  } catch {
    return Response.json(
      { ok: false, service: "project-evidence-check", error: "storage_unavailable" },
      { status: 503 },
    );
  }
}
