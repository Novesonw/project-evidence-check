import Link from "next/link";
import { ReportActions } from "@/components/report-actions";
import { StatusBadge, StatusMark } from "@/components/status-mark";
import { ArrowUpRightIcon, CheckIcon, ChevronLeftIcon } from "@/components/icons";
import { anchorForCheck, formatDateTime, shortSha } from "@/lib/format";
import type {
  CheckResult,
  DimensionId,
  DimensionResult,
  EvidenceLink,
  ReportComparison,
  ScanRecord,
} from "@/lib/types";

const toneStyles = {
  ready: { chip: "bg-sage text-forest", bar: "bg-forest" },
  polish: { chip: "bg-ochre-soft text-ochre", bar: "bg-ochre" },
  weak: { chip: "bg-brick-soft text-brick", bar: "bg-brick" },
} as const;

const checkBarStyles = {
  pass: "bg-forest",
  review: "bg-ochre",
  issue: "bg-brick",
} as const;

function signed(value: number): string {
  if (value > 0) return `+${value}`;
  return String(value);
}

function EvidenceLinks({ links }: { links: EvidenceLink[] }) {
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
      {links.map((item, index) => (
        <a
          key={`${item.href}-${index}`}
          href={item.href}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-medium text-forest underline decoration-forest/25 underline-offset-4 transition-colors hover:decoration-forest"
        >
          {item.label}
          <ArrowUpRightIcon className="h-3 w-3" />
        </a>
      ))}
    </div>
  );
}

function ComparisonBanner({
  comparison,
  previousId,
}: {
  comparison: ReportComparison;
  previousId: string;
}) {
  return (
    <div className="mb-5 rounded-[1.35rem] border border-forest/15 bg-sage/70 px-5 py-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-[0.15em] text-forest/75">Compared with last scan</p>
          <p className="mt-1 text-sm text-ink">
            较 {formatDateTime(comparison.previousScannedAt)} 的扫描：通过{" "}
            <span className="font-semibold text-forest">{signed(comparison.passDelta)}</span>，待确认{" "}
            <span className="font-semibold text-ochre">{signed(comparison.reviewDelta)}</span>，需修复{" "}
            <span className="font-semibold text-brick">{signed(comparison.issueDelta)}</span>。
          </p>
        </div>
        <Link
          href={`/reports/${previousId}`}
          className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-forest underline decoration-forest/25 underline-offset-4 hover:decoration-forest"
        >
          查看上次报告
          <ChevronLeftIcon className="h-3.5 w-3.5" />
        </Link>
      </div>
      {comparison.newlyPassed.length > 0 ? (
        <p className="mt-3 border-t border-forest/10 pt-3 text-xs leading-6 text-ink/75">
          <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.12em] text-forest">New passes</span>
          {comparison.newlyPassed.slice(0, 4).map((item) => item.title).join("、")}
          {comparison.newlyPassed.length > 4 ? ` 等 ${comparison.newlyPassed.length} 项` : ""}
        </p>
      ) : null}
      {comparison.regressed.length > 0 ? (
        <p className="mt-2 text-xs leading-6 text-brick">
          <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.12em]">Regressed</span>
          {comparison.regressed.slice(0, 4).map((item) => item.title).join("、")}
          {comparison.regressed.length > 4 ? ` 等 ${comparison.regressed.length} 项` : ""}
        </p>
      ) : null}
    </div>
  );
}

function DimensionOverview({ dimension, checks }: { dimension: DimensionResult; checks: CheckResult[] }) {
  const tone = toneStyles[dimension.tone];
  return (
    <Link
      href={`#dimension-${dimension.id}`}
      className="group rounded-[1.35rem] border border-line bg-surface p-5 transition-colors hover:border-forest/25"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="font-mono text-[10px] tracking-[0.15em] text-muted">{dimension.index}</span>
        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone.chip}`}>
          {dimension.label}
        </span>
      </div>
      <h3 className="mt-5 font-serif text-2xl tracking-tight text-ink">{dimension.name}</h3>
      <div className="mt-6 flex items-center gap-3">
        <div className="flex flex-1 items-center gap-1">
          {checks.map((check) => (
            <span
              key={check.id}
              className={`h-1.5 flex-1 rounded-full ${checkBarStyles[check.status]}`}
              title={check.title}
            />
          ))}
        </div>
        <span className="shrink-0 font-mono text-[11px] text-muted">
          {dimension.passed}/{dimension.total} 通过
        </span>
      </div>
    </Link>
  );
}

function CheckCard({ check }: { check: CheckResult }) {
  return (
    <article
      id={anchorForCheck(check.id)}
      className="scroll-mt-24 rounded-[1.35rem] border border-line bg-surface p-4 sm:p-5"
    >
      <div className="flex items-start gap-3.5">
        <StatusMark status={check.status} size="md" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-semibold text-ink">{check.title}</h4>
            {check.status !== "pass" ? <StatusBadge status={check.status} /> : null}
          </div>
          <p className="mt-1.5 text-sm leading-6 text-muted">{check.summary}</p>
          {check.suggestion ? (
            <div className="mt-3 rounded-xl bg-paper/75 px-3.5 py-3 text-sm leading-6 text-ink/85">
              <span className="mr-2 font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Fix</span>
              {check.suggestion}
            </div>
          ) : null}
          {check.evidence.length > 0 ? (
            <div className="mt-3">
              <EvidenceLinks links={check.evidence} />
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );
}

function DimensionSection({
  dimension,
  checks,
}: {
  dimension: DimensionResult;
  checks: CheckResult[];
}) {
  const tone = toneStyles[dimension.tone];
  return (
    <section id={`dimension-${dimension.id}`} className="scroll-mt-24">
      <div className="flex flex-col gap-3 border-b border-line pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="pt-1.5 font-mono text-[11px] tracking-[0.15em] text-muted">{dimension.index}</span>
          <div>
            <h3 className="font-serif text-3xl tracking-[-0.025em] text-ink">{dimension.name}</h3>
            <p className="mt-1.5 text-sm text-muted">{dimension.description}</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2 pl-8 sm:pl-0">
          <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tone.chip}`}>
            {dimension.label}
          </span>
          <span className="font-mono text-[11px] text-muted">
            {dimension.passed}/{dimension.total}
          </span>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {checks.map((check) => (
          <CheckCard key={check.id} check={check} />
        ))}
      </div>
    </section>
  );
}

function countLabel(value: number, label: string, colorClass: string) {
  return (
    <div className="px-4 py-4 sm:px-5">
      <p className={`font-serif text-4xl leading-none ${colorClass}`}>{value}</p>
      <p className="mt-2 text-xs text-muted">{label}</p>
    </div>
  );
}

export function ReportView({ record }: { record: ScanRecord }) {
  const { report, id } = record;
  const checksById = new Map(report.checks.map((check) => [check.id, check]));
  const priority = report.summary.priorityCheckIds
    .map((checkId) => checksById.get(checkId))
    .filter((check): check is CheckResult => Boolean(check));
  const topPriority = priority.slice(0, 3);
  const checksByDimension = (dimensionId: DimensionId) =>
    report.checks.filter((check) => check.dimension === dimensionId);
  const nonPassCount = report.summary.counts.review + report.summary.counts.issue;

  return (
    <main id="main-content" className="flex-1">
      <div className="border-b border-line/80 bg-surface/50">
        <div className="mx-auto max-w-6xl px-5 pb-8 pt-7 sm:px-6 lg:px-8">
          <Link
            href="/reports"
            className="inline-flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-ink"
          >
            <ChevronLeftIcon className="h-3.5 w-3.5" />
            最近报告
          </Link>
          <div className="mt-5 flex flex-col gap-7 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="kicker text-muted">Evidence report / {id}</p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <h1 className="break-all font-serif text-4xl leading-tight tracking-[-0.035em] text-ink sm:text-5xl">
                  {report.repo.fullName}
                </h1>
                {report.repo.archived ? (
                  <span className="rounded-full bg-line px-2.5 py-1 text-[11px] font-semibold text-muted">已归档</span>
                ) : null}
              </div>
              <p className="mt-3 max-w-2xl text-sm leading-7 text-muted">
                {report.repo.description ?? "这个仓库还没有写简介。"}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 font-mono text-[11px] text-muted">
                {report.repo.language ? <span>{report.repo.language}</span> : null}
                {report.repo.licenseName ? <span>{report.repo.licenseName}</span> : null}
                <span>Star {report.repo.stars}</span>
                <span>commit {shortSha(report.snapshot.commitSha)}</span>
                <span>扫描于 {formatDateTime(report.snapshot.scannedAt)}</span>
                <a
                  href={report.repo.htmlUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-forest underline decoration-forest/25 underline-offset-4 hover:decoration-forest"
                >
                  在 GitHub 打开
                  <ArrowUpRightIcon className="h-3 w-3" />
                </a>
              </div>
            </div>
            <ReportActions reportId={id} repoUrl={report.repo.htmlUrl} />
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 lg:px-8 lg:py-10">
        {report.comparison ? (
          <ComparisonBanner comparison={report.comparison} previousId={report.comparison.previousId} />
        ) : null}

        <section className="overflow-hidden rounded-[1.75rem] border border-ink/10 bg-surface shadow-[0_24px_60px_-44px_rgba(24,34,28,0.5)]">
          <div className="grid lg:grid-cols-[1.04fr_0.96fr]">
            <div className="p-6 sm:p-8 lg:p-9">
              <p className="kicker text-muted">Verdict</p>
              <h2 className="mt-3 font-serif text-4xl leading-[1.2] tracking-[-0.035em] text-ink sm:text-[2.8rem]">
                {report.summary.headline}
              </h2>
              <p className="mt-4 max-w-xl text-sm leading-7 text-muted">{report.summary.lede}</p>
              <div className="mt-7 grid max-w-md grid-cols-3 divide-x divide-line overflow-hidden rounded-2xl border border-line bg-paper/45">
                {countLabel(report.summary.counts.pass, "通过", "text-forest")}
                {countLabel(report.summary.counts.review, "待确认", "text-ochre")}
                {countLabel(report.summary.counts.issue, "需修复", "text-brick")}
              </div>
            </div>

            <div className="border-t border-line bg-paper/55 p-6 sm:p-8 lg:border-l lg:border-t-0">
              <div className="flex items-center justify-between gap-3">
                <p className="kicker text-muted">Priority fixes</p>
                <span className="font-mono text-[10px] text-muted">{nonPassCount} 项待处理</span>
              </div>
              {topPriority.length === 0 ? (
                <div className="mt-5 flex items-start gap-3 rounded-2xl border border-forest/15 bg-sage/60 p-4">
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-forest text-paper">
                    <CheckIcon className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ink">这次没有需要修复的项</p>
                    <p className="mt-1 text-xs leading-5 text-muted">接下来练习把它讲成一个两分钟的面试故事。</p>
                  </div>
                </div>
              ) : (
                <ol className="mt-4 space-y-2.5">
                  {topPriority.map((check, index) => (
                    <li key={check.id}>
                      <Link
                        href={`#${anchorForCheck(check.id)}`}
                        className="group flex gap-3 rounded-2xl border border-line bg-surface p-3.5 transition-colors hover:border-forest/25"
                      >
                        <span className="pt-0.5 font-mono text-[11px] text-muted">
                          {String(index + 1).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-ink">{check.title}</span>
                            <StatusBadge status={check.status} />
                          </span>
                          <span className="mt-1 line-clamp-2 block text-xs leading-5 text-muted">
                            {check.suggestion ?? check.summary}
                          </span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ol>
              )}
              {priority.length > 3 ? (
                <a
                  href="#full-check"
                  className="mt-4 inline-flex text-xs font-medium text-forest underline decoration-forest/25 underline-offset-4 hover:decoration-forest"
                >
                  还有 {priority.length - 3} 项，查看完整清单
                </a>
              ) : null}
            </div>
          </div>
        </section>

        <section className="mt-10 scroll-mt-24">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="kicker text-muted">At a glance</p>
              <h2 className="mt-2 font-serif text-3xl tracking-[-0.03em] text-ink sm:text-4xl">六个维度</h2>
            </div>
            <p className="max-w-sm text-sm leading-6 text-muted">
              每个维度下，一根短条代表一项检查；点进去看具体证据。
            </p>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {report.dimensions.map((dimension) => (
              <DimensionOverview
                key={dimension.id}
                dimension={dimension}
                checks={checksByDimension(dimension.id)}
              />
            ))}
          </div>
        </section>

        <section className="mt-10 grid gap-4 lg:grid-cols-[1.12fr_0.88fr]">
          <div className="rounded-[1.55rem] border border-line bg-surface p-6 sm:p-7">
            <p className="kicker text-muted">Resume material</p>
            <h2 className="mt-2 font-serif text-3xl tracking-[-0.03em] text-ink">可以如实写进简历的证据</h2>
            <p className="mt-2 text-sm leading-6 text-muted">只在仓库有对应证据时出现。没有证据的部分，先别写。</p>
            {report.evidenceCards.length > 0 ? (
              <ul className="mt-5 space-y-3">
                {report.evidenceCards.map((card) => (
                  <li key={card.statement} className="rounded-2xl border border-line bg-paper/55 p-4">
                    <p className="text-sm leading-6 text-ink">{card.statement}</p>
                    <div className="mt-2.5">
                      <EvidenceLinks links={card.evidence} />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-5 rounded-2xl border border-dashed border-line bg-paper/45 p-4 text-sm leading-6 text-muted">
                目前还没有通过项能支撑简历表述。先修复上面的高优先级问题，再回来复测。
              </p>
            )}
          </div>
          <div className="relative overflow-hidden rounded-[1.55rem] bg-forest-deep p-6 text-paper sm:p-7">
            <div aria-hidden className="paper-grid absolute inset-0 opacity-[0.18]" />
            <div className="relative">
              <p className="kicker text-citron/80">Before the interview</p>
              <h2 className="mt-2 font-serif text-3xl tracking-[-0.03em]">面试前自问</h2>
              <ol className="mt-5 space-y-4">
                {report.prompts.map((prompt, index) => (
                  <li key={prompt} className="flex gap-3.5">
                    <span className="pt-0.5 font-mono text-[11px] text-citron/75">
                      {String(index + 1).padStart(2, "0")}
                    </span>
                    <p className="text-sm leading-7 text-paper/85">{prompt}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section id="full-check" className="mt-12 scroll-mt-24">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="kicker text-muted">Full check</p>
              <h2 className="mt-2 font-serif text-4xl tracking-[-0.03em] text-ink sm:text-5xl">逐项证据</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-muted">
              {report.summary.counts.total} 项检查按维度展开。每条先看观察结果，再看建议；证据链接都指向本次读取的 commit。
            </p>
          </div>
          <div className="mt-8 space-y-11">
            {report.dimensions.map((dimension) => (
              <DimensionSection
                key={dimension.id}
                dimension={dimension}
                checks={checksByDimension(dimension.id)}
              />
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-[1.55rem] border border-line bg-surface p-6 sm:p-7">
          <p className="kicker text-muted">Scope &amp; limits</p>
          <h2 className="mt-2 font-serif text-2xl tracking-[-0.025em] text-ink">这份报告不替你做什么</h2>
          <ul className="mt-4 grid gap-2.5 text-sm leading-6 text-muted md:grid-cols-2">
            {report.limitations.map((item) => (
              <li key={item} className="flex gap-2.5">
                <span aria-hidden className="mt-2.5 h-1 w-1 shrink-0 rounded-full bg-muted" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
