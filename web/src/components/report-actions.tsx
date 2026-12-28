"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CopyIcon, DownloadIcon, RefreshIcon } from "@/components/icons";

interface ReportActionsProps {
  reportId: string;
  repoUrl: string;
}

const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 py-2 text-xs font-medium text-ink transition-colors hover:border-forest/30 hover:text-forest disabled:cursor-wait disabled:opacity-55";

export function ReportActions({ reportId, repoUrl }: ReportActionsProps) {
  const router = useRouter();
  const [copied, setCopied] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function copyLink() {
    setError(null);
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setError("复制失败，请手动复制地址栏里的链接。");
    }
  }

  async function rescan() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const response = await fetch("/api/scans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: repoUrl }),
      });
      const data = (await response.json().catch(() => null)) as
        | { id?: string; error?: { message?: string } }
        | null;
      if (!response.ok || !data?.id) {
        setError(data?.error?.message ?? "重新扫描没有完成，请稍后再试。");
        setPending(false);
        return;
      }
      setPending(false);
      router.push(`/reports/${data.id}`);
    } catch {
      setError("请求没有发出去，请检查网络后重试。");
      setPending(false);
    }
  }

  return (
    <div className="flex max-w-full flex-col gap-2 lg:items-end">
      <div className="flex flex-wrap gap-2 lg:justify-end">
        <button type="button" onClick={copyLink} className={secondaryButton}>
          <CopyIcon className="h-3.5 w-3.5" />
          {copied ? "已复制" : "复制链接"}
        </button>
        <a href={`/api/scans/${reportId}/export`} className={secondaryButton}>
          <DownloadIcon className="h-3.5 w-3.5" />
          导出 Markdown
        </a>
        <button
          type="button"
          onClick={rescan}
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-forest-deep disabled:cursor-wait disabled:bg-forest/70"
        >
          <RefreshIcon className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} />
          {pending ? "重新体检中…" : "重新扫描"}
        </button>
      </div>
      {error ? (
        <p role="alert" className="text-xs leading-5 text-brick">
          {error}
        </p>
      ) : null}
    </div>
  );
}
