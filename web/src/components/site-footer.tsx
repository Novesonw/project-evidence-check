import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line/80 bg-surface">
      <div className="mx-auto max-w-6xl px-6 py-10 lg:px-8">
        <div className="flex flex-col gap-8 md:flex-row md:justify-between">
          <div className="max-w-sm">
            <div className="flex items-center gap-3">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-forest font-serif text-base leading-none text-paper">
                证
              </span>
              <span className="font-serif text-lg font-semibold tracking-tight">项目证据体检</span>
            </div>
            <p className="mt-4 text-sm leading-6 text-muted">
              面向学生开发者的 GitHub 仓库诊断工具。把“做过”整理成有出处、能修改、可复测的证据。
            </p>
          </div>
          <div className="grid grid-cols-2 gap-x-12 gap-y-6 text-sm sm:grid-cols-3">
            <div className="flex flex-col gap-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Explore</span>
              <Link href="/" className="text-ink/80 transition-colors hover:text-forest">
                首页
              </Link>
              <Link href="/#dimensions" className="text-ink/80 transition-colors hover:text-forest">
                六个维度
              </Link>
              <Link href="/reports" className="text-ink/80 transition-colors hover:text-forest">
                最近报告
              </Link>
            </div>
            <div className="flex flex-col gap-2.5">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Method</span>
              <Link href="/#method" className="text-ink/80 transition-colors hover:text-forest">
                判定原则
              </Link>
              <Link href="/#how" className="text-ink/80 transition-colors hover:text-forest">
                使用方式
              </Link>
              <a
                href="https://docs.github.com/en/rest"
                target="_blank"
                rel="noreferrer"
                className="text-ink/80 transition-colors hover:text-forest"
              >
                数据来自 GitHub API
              </a>
            </div>
            <div className="col-span-2 flex flex-col gap-2.5 sm:col-span-1">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Notice</span>
              <p className="max-w-[15rem] text-xs leading-5 text-muted">
                启发式检查，不是招聘方的官方结论。只读取公开仓库，不执行仓库里的代码。
              </p>
            </div>
          </div>
        </div>
        <div className="mt-10 flex flex-col gap-2 border-t border-line/70 pt-5 font-mono text-[10px] uppercase tracking-[0.14em] text-muted sm:flex-row sm:justify-between">
          <span>Read the evidence, not the vibes.</span>
          <span>© {new Date().getFullYear()} Project Evidence Check</span>
        </div>
      </div>
    </footer>
  );
}
