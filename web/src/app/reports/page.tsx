import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/icons";
import { getScanStore } from "@/lib/db";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "最近报告",
};

export default function ReportsPage() {
  const scans = getScanStore().getRecentScans(30);
  return (
    <main id="main-content" className="flex-1">
      <section className="relative overflow-hidden border-b border-line/80">
        <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-45" />
        <div className="relative mx-auto max-w-6xl px-5 pb-10 pt-12 sm:px-6 sm:pb-14 sm:pt-16 lg:px-8">
          <p className="kicker text-muted">Public evidence reports</p>
          <h1 className="mt-4 font-serif text-4xl leading-tight tracking-[-0.04em] text-ink sm:text-6xl">
            最近报告
          </h1>
          <p className="mt-5 max-w-xl text-[15px] leading-7 text-muted">
            每个被体检的公开仓库都会留下一个可回看的页面。报告只基于扫描时读到的 commit。
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 lg:px-8">
        {scans.length === 0 ? (
          <div className="rounded-[1.6rem] border border-dashed border-line bg-surface p-8 sm:p-10">
            <p className="font-serif text-2xl tracking-tight text-ink">还没有报告。</p>
            <p className="mt-3 max-w-md text-sm leading-7 text-muted">
              回到首页，贴一个公开 GitHub 仓库地址，生成第一份证据体检。
            </p>
            <Link
              href="/#scan"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-forest-deep"
            >
              体检一个仓库
              <ArrowRightIcon className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-[1.5rem] border border-line bg-surface">
            <div className="hidden grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_9rem_7.5rem] gap-4 border-b border-line px-5 py-3 font-mono text-[10px] uppercase tracking-[0.15em] text-muted md:grid">
              <span>Repository</span>
              <span>Scanned</span>
              <span>Checks</span>
              <span className="text-right">Report</span>
            </div>
            <ul className="divide-y divide-line/75">
              {scans.map((scan) => (
                <li key={scan.id} className="group relative grid gap-4 px-5 py-5 transition-colors hover:bg-paper/45 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_9rem_7.5rem] md:items-center">
                  <div className="min-w-0">
                    <Link
                      href={`/reports/${scan.id}`}
                      className="inline-flex items-center gap-1.5 font-mono text-sm font-medium text-forest hover:underline hover:underline-offset-4"
                    >
                      {scan.repoFullName}
                    </Link>
                    <p className="mt-1.5 line-clamp-1 text-sm text-muted">
                      {scan.description ?? "这个仓库还没有写简介。"}
                    </p>
                  </div>
                  <p className="text-xs text-muted">{formatDateTime(scan.scannedAt)}</p>
                  <p className="flex flex-wrap gap-1.5 font-mono text-[11px]">
                    <span className="rounded-full bg-sage px-2.5 py-1 text-forest">{scan.passCount} 通过</span>
                    {scan.reviewCount > 0 ? (
                      <span className="rounded-full bg-ochre-soft px-2.5 py-1 text-ochre">{scan.reviewCount} 待确认</span>
                    ) : null}
                    {scan.issueCount > 0 ? (
                      <span className="rounded-full bg-brick-soft px-2.5 py-1 text-brick">{scan.issueCount} 需修复</span>
                    ) : null}
                  </p>
                  <Link
                    href={`/reports/${scan.id}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-ink md:justify-end"
                  >
                    查看报告
                    <ArrowUpRightIcon className="h-3.5 w-3.5" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </main>
  );
}
