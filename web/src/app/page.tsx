import Link from "next/link";
import { DossierPreview } from "@/components/dossier-preview";
import { ArrowRightIcon, ArrowUpRightIcon } from "@/components/icons";
import { ScanForm } from "@/components/scan-form";
import { getScanStore } from "@/lib/db";
import { DIMENSIONS } from "@/lib/dimensions";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const examples = [
  {
    label: "sindresorhus/slugify",
    url: "https://github.com/sindresorhus/slugify",
  },
  {
    label: "mermaid-js/mermaid-live-editor",
    url: "https://github.com/mermaid-js/mermaid-live-editor",
  },
];

const principles = [
  {
    index: "01",
    title: "每条结论都有出处",
    body: "不是凭感觉说“还可以”，而是能点回 README、文件、工作流或某一次提交。",
  },
  {
    index: "02",
    title: "知道先改哪一处",
    body: "按影响和成本排序，给出具体动作。不说“优化一下文档”，而是告诉你补什么、写在哪。",
  },
  {
    index: "03",
    title: "改完可以再验证",
    body: "修完重新扫描同一个仓库，把新增通过的项和仍然缺失的证据摆在一起看。",
  },
];

const steps = [
  {
    index: "1",
    title: "贴一个仓库地址",
    body: "公开的 GitHub 仓库即可，不需要登录，也不需要先准备简历。",
  },
  {
    index: "2",
    title: "看证据和修复清单",
    body: "六个体检维度展开成 25 项可解释检查，先处理最影响展示的那几项。",
  },
  {
    index: "3",
    title: "修完再测一次",
    body: "同一个仓库前后对比，把“改好了”变成报告里看得见的增量。",
  },
];

export default function Home() {
  let recentScans: ReturnType<ReturnType<typeof getScanStore>["getRecentScans"]> = [];
  try {
    recentScans = getScanStore().getRecentScans(3);
  } catch {
    recentScans = [];
  }

  return (
    <main id="main-content" className="flex-1">
      <section className="relative overflow-hidden border-b border-line/80">
        <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-50" />
        <div
          aria-hidden
          className="pointer-events-none absolute -right-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-citron/45 blur-3xl"
        />
        <div className="relative mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-20 lg:px-8">
          <div className="grid gap-14 lg:grid-cols-[minmax(0,1.12fr)_minmax(360px,0.88fr)] lg:items-center lg:gap-10">
            <div className="enter">
              <p className="kicker text-muted">GitHub project / Evidence check</p>
              <h1 className="mt-5 font-serif text-[3.35rem] leading-[1.04] tracking-[-0.055em] text-ink sm:text-[4.65rem] lg:text-[5.5rem]">
                把「我做过」
                <br />
                <span className="text-forest">变成「有证据」</span>
              </h1>
              <p className="mt-7 max-w-xl text-[15px] leading-7 text-muted sm:text-base">
                贴一个公开 GitHub 仓库。我们用 6 个维度、25 项可解释检查，
                告诉你它现在能证明什么、还缺什么，以及先修哪几处。
              </p>
              <div className="mt-8 max-w-2xl">
                <ScanForm examples={examples} />
              </div>
              <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted">
                <li>只读取公开仓库</li>
                <li>不执行仓库里的代码</li>
                <li>无需登录</li>
              </ul>
            </div>
            <div className="enter-late">
              <DossierPreview />
            </div>
          </div>
        </div>
      </section>

      <section id="method" className="relative scroll-mt-20 overflow-hidden bg-forest-deep text-paper">
        <div aria-hidden className="paper-grid pointer-events-none absolute inset-0 opacity-20" />
        <div className="relative mx-auto max-w-6xl px-5 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="grid gap-12 lg:grid-cols-[0.84fr_1.16fr] lg:gap-20">
            <div>
              <p className="kicker text-citron/80">What it does</p>
              <h2 className="mt-4 font-serif text-4xl leading-tight tracking-[-0.03em] sm:text-5xl">
                不是又一个
                <br />
                README 打分器。
              </h2>
              <p className="mt-6 max-w-sm text-[15px] leading-7 text-paper/70">
                我们关心的是：招聘方点进你的仓库时，能不能快速看见“做过什么”的证据。
                所以每个判断都贴着原始位置，每个建议都能落到一次修改。
              </p>
            </div>
            <div>
              {principles.map((item) => (
                <div
                  key={item.index}
                  className="grid gap-3 border-t border-paper/15 py-6 first:border-t-0 first:pt-0 sm:grid-cols-[4.5rem_1fr] sm:gap-6"
                >
                  <span className="font-mono text-[11px] tracking-[0.16em] text-citron/75">{item.index}</span>
                  <div>
                    <h3 className="font-serif text-2xl tracking-tight">{item.title}</h3>
                    <p className="mt-2 max-w-xl text-sm leading-7 text-paper/65">{item.body}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section id="how" className="scroll-mt-20 border-b border-line/80 bg-surface">
        <div className="mx-auto max-w-6xl px-5 py-18 sm:px-6 sm:py-24 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="kicker text-muted">How it works</p>
              <h2 className="mt-3 font-serif text-4xl leading-tight tracking-[-0.035em] sm:text-5xl">
                先补证据，再改简历。
              </h2>
            </div>
            <p className="max-w-xs text-sm leading-6 text-muted">
              不用先成为“做过很多项目的人”。先把手上的一个项目，讲到有据可查。
            </p>
          </div>
          <div className="mt-12 grid gap-px overflow-hidden rounded-[1.5rem] border border-line bg-line md:grid-cols-3">
            {steps.map((step) => (
              <div key={step.index} className="flex flex-col bg-paper/45 p-6 sm:p-8">
                <span className="grid h-9 w-9 place-items-center rounded-full border border-forest/20 bg-citron font-serif text-lg text-forest">
                  {step.index}
                </span>
                <h3 className="mt-8 font-serif text-2xl tracking-tight">{step.title}</h3>
                <p className="mt-3 text-sm leading-7 text-muted">{step.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="dimensions" className="scroll-mt-20">
        <div className="mx-auto max-w-6xl px-5 py-20 sm:px-6 lg:px-8 lg:py-24">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="kicker text-muted">Six dimensions</p>
              <h2 className="mt-3 max-w-2xl font-serif text-4xl leading-tight tracking-[-0.035em] sm:text-5xl">
                六个维度，把“能不能拿出手”拆开看。
              </h2>
            </div>
            <p className="max-w-xs text-sm leading-6 text-muted">
              不靠一个模糊的总分。每项的判断都能回到仓库里的某个具体位置。
            </p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {DIMENSIONS.map((dimension) => (
              <article
                key={dimension.id}
                className="group flex min-h-[15.5rem] flex-col rounded-[1.5rem] border border-line bg-surface p-6 transition-colors hover:border-forest/25"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[11px] tracking-[0.16em] text-muted">{dimension.index}</span>
                  <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted/80">
                    {dimension.shortName}
                  </span>
                </div>
                <h3 className="mt-8 font-serif text-[1.65rem] leading-tight tracking-tight text-ink">
                  {dimension.name}
                </h3>
                <p className="mt-3 text-sm leading-6 text-muted">{dimension.description}</p>
                <div className="mt-auto pt-6">
                  <span aria-hidden className="block h-px w-8 bg-forest/30 transition-all duration-300 group-hover:w-16" />
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {recentScans.length > 0 ? (
        <section className="border-y border-line/80 bg-surface">
          <div className="mx-auto max-w-6xl px-5 py-14 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="kicker text-muted">Recently checked</p>
                <h2 className="mt-2 font-serif text-3xl tracking-[-0.03em]">最近体检</h2>
              </div>
              <Link
                href="/reports"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-forest underline decoration-forest/30 underline-offset-4 hover:decoration-forest"
              >
                全部报告
                <ArrowRightIcon className="h-4 w-4" />
              </Link>
            </div>
            <div className="mt-7 grid gap-3 md:grid-cols-3">
              {recentScans.map((scan) => (
                <Link
                  key={scan.id}
                  href={`/reports/${scan.id}`}
                  className="group rounded-[1.35rem] border border-line bg-paper/45 p-5 transition-colors hover:border-forest/30 hover:bg-paper"
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="truncate font-mono text-xs text-forest">{scan.repoFullName}</span>
                    <ArrowUpRightIcon className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
                  </div>
                  <p className="mt-3 line-clamp-2 min-h-[2.75rem] text-sm leading-6 text-muted">
                    {scan.description ?? "这个仓库还没有写简介。"}
                  </p>
                  <div className="mt-4 flex items-center justify-between border-t border-line/70 pt-3 text-[11px] text-muted">
                    <span>{formatDateTime(scan.scannedAt)}</span>
                    <span className="font-mono">
                      {scan.passCount} 过 · {scan.reviewCount} 待 · {scan.issueCount} 修
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      <section className="mx-auto max-w-6xl px-5 pb-20 pt-16 sm:px-6 lg:px-8 lg:pb-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-ink px-6 py-10 text-paper sm:px-10 sm:py-12 lg:px-14">
          <div aria-hidden className="paper-grid absolute inset-0 opacity-[0.14]" />
          <div className="relative flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="kicker text-citron/80">One repository at a time</p>
              <h2 className="mt-4 max-w-xl font-serif text-4xl leading-tight tracking-[-0.035em] sm:text-5xl">
                先把手上的一个项目，
                <br />
                讲到有据可查。
              </h2>
              <p className="mt-5 max-w-md text-sm leading-7 text-paper/65">
                体检报告只读公开仓库，不替你做决定。改哪几处、什么时候投，仍然由你拍板。
              </p>
            </div>
            <Link
              href="#scan"
              className="inline-flex shrink-0 items-center justify-center gap-2 self-start rounded-full bg-citron px-5 py-3 text-sm font-semibold text-forest-deep transition-colors hover:bg-paper sm:self-auto"
            >
              体检一个仓库
              <ArrowUpRightIcon className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}
