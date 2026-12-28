import Link from "next/link";
import { ArrowUpRightIcon } from "@/components/icons";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line/80 bg-paper/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="项目证据体检首页">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-forest font-serif text-lg leading-none text-paper shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]">
            证
          </span>
          <span className="flex flex-col leading-none">
            <span className="font-serif text-[1.05rem] font-semibold tracking-tight text-ink">
              项目证据体检
            </span>
            <span className="mt-1.5 font-mono text-[9px] uppercase tracking-[0.2em] text-muted">
              Project Evidence
            </span>
          </span>
        </Link>
        <nav className="hidden items-center gap-7 text-[13px] text-muted md:flex" aria-label="主要导航">
          <Link href="/#method" className="transition-colors hover:text-ink">
            怎么判断
          </Link>
          <Link href="/#dimensions" className="transition-colors hover:text-ink">
            六个维度
          </Link>
          <Link href="/reports" className="transition-colors hover:text-ink">
            最近报告
          </Link>
        </nav>
        <Link
          href="/#scan"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-forest px-4 py-2 text-xs font-semibold text-paper transition-colors hover:bg-forest-deep"
        >
          体检一个仓库
          <ArrowUpRightIcon className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}
