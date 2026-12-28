import { GitHubError } from "@/lib/github";
import { InputError, performScan } from "@/lib/scan-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const windowMs = 10 * 60 * 1000;
const maxScans = 24;
const buckets = new Map<string, { count: number; resetAt: number }>();

function clientKey(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "local";
}

function takeToken(key: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const current = buckets.get(key);
  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, retryAfterSeconds: 0 };
  }
  if (current.count >= maxScans) {
    return { allowed: false, retryAfterSeconds: Math.ceil((current.resetAt - now) / 1000) };
  }
  current.count += 1;
  return { allowed: true, retryAfterSeconds: 0 };
}

function errorResponse(status: number, code: string, message: string, resetAt?: string | null) {
  return Response.json(
    { error: { code, message, ...(resetAt ? { resetAt } : {}) } },
    { status },
  );
}

export async function POST(request: Request) {
  const limit = takeToken(clientKey(request));
  if (!limit.allowed) {
    return Response.json(
      {
        error: {
          code: "LOCAL_RATE_LIMIT",
          message: `扫描太频繁了，请 ${Math.ceil(limit.retryAfterSeconds / 60)} 分钟后再试。`,
        },
      },
      { status: 429, headers: { "Retry-After": String(limit.retryAfterSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(400, "BAD_REQUEST", "请求格式不正确。");
  }
  const url = typeof body === "object" && body && "url" in body ? String((body as { url?: unknown }).url ?? "") : "";

  try {
    const record = await performScan(url);
    return Response.json({ id: record.id }, { status: 201 });
  } catch (error) {
    if (error instanceof InputError) {
      return errorResponse(400, "INVALID_URL", error.message);
    }
    if (error instanceof GitHubError) {
      return errorResponse(error.status, error.code.toUpperCase(), error.message, error.resetAt);
    }
    console.error("scan failed", error);
    return errorResponse(500, "INTERNAL", "体检过程中出了点问题，请稍后重试。");
  }
}
