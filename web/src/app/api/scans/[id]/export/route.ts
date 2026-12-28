import { getScanStore } from "@/lib/db";
import { reportToMarkdown } from "@/lib/markdown";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const record = getScanStore().getScan(id);
  if (!record) {
    return Response.json({ error: { code: "NOT_FOUND", message: "没有找到这份报告。" } }, { status: 404 });
  }
  const markdown = reportToMarkdown(record);
  return new Response(markdown, {
    status: 200,
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Content-Disposition": `attachment; filename="evidence-${id}.md"`,
    },
  });
}
