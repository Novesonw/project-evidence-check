import Link from "next/link";
import { ArrowRightIcon } from "@/components/icons";

export default function NotFound() {
  return (
    <main id="main-content" className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="max-w-lg text-center">
        <p className="kicker text-muted">404 / Report not found</p>
        <h1 className="mt-4 font-serif text-5xl tracking-[-0.04em] text-ink">没有找到这份报告。</h1>
        <p className="mt-5 text-sm leading-7 text-muted">
          可能是链接不完整，或者本地数据库已经换了位置。你可以回到首页重新体检一次。
        </p>
        <Link
          href="/"
          className="mt-7 inline-flex items-center gap-2 rounded-full bg-forest px-5 py-3 text-sm font-semibold text-paper transition-colors hover:bg-forest-deep"
        >
          回到首页
          <ArrowRightIcon className="h-4 w-4" />
        </Link>
      </div>
    </main>
  );
}
