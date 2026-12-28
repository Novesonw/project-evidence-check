import type { CheckStatus } from "@/lib/types";
import { AlertIcon, CheckIcon, XIcon } from "./icons";

const previewRows: Array<{
  index: string;
  name: string;
  status: CheckStatus;
  note: string;
}> = [
  { index: "01", name: "README 与展示", status: "pass", note: "有据可展示" },
  { index: "02", name: "在线演示", status: "issue", note: "需要补证" },
  { index: "03", name: "工程完整度", status: "review", note: "只差打磨" },
  { index: "04", name: "可复现性", status: "pass", note: "有据可展示" },
];

const previewStatus = {
  pass: { icon: CheckIcon, tone: "bg-sage text-forest", dot: "text-forest" },
  review: { icon: AlertIcon, tone: "bg-ochre-soft text-ochre", dot: "text-ochre" },
  issue: { icon: XIcon, tone: "bg-brick-soft text-brick", dot: "text-brick" },
} as const;

export function DossierPreview() {
  return (
    <aside aria-label="报告结构示意" className="relative mx-auto w-full max-w-[430px]">
      <div
        aria-hidden
        className="absolute inset-x-8 -bottom-4 top-8 rotate-[3deg] rounded-[26px] border border-line bg-[#e6dfce]"
      />
      <div className="relative rounded-[26px] border border-ink/10 bg-surface p-5 shadow-[0_32px_70px_-42px_rgba(24,34,28,0.55)] sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted">
            Report / Preview
          </span>
          <span className="rounded-full border border-line px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-muted">
            结构示意
          </span>
        </div>

        <div className="mt-6 flex items-start justify-between gap-5">
          <div>
            <p className="font-mono text-[11px] text-muted">owner/course-project</p>
            <h2 className="mt-2 font-serif text-[1.75rem] leading-[1.25] tracking-tight text-ink">
              一份课程项目的
              <br />
              证据体检
            </h2>
          </div>
          <div className="grid h-16 w-16 shrink-0 place-items-center rounded-full border border-forest/15 bg-citron font-serif text-2xl text-forest">
            证
          </div>
        </div>

        <div className="mt-6 border-t border-line">
          {previewRows.map((row) => {
            const meta = previewStatus[row.status];
            const Icon = meta.icon;
            return (
              <div
                key={row.index}
                className="flex items-center gap-3 border-b border-line/75 py-3"
              >
                <span className="font-mono text-[10px] text-muted">{row.index}</span>
                <span className="flex-1 text-[13px] font-medium text-ink">{row.name}</span>
                <span className={`flex items-center gap-1.5 text-[11px] ${meta.dot}`}>
                  <span className={`grid h-5 w-5 place-items-center rounded-full ${meta.tone}`}>
                    <Icon className="h-3 w-3" />
                  </span>
                  {row.note}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-5 rounded-2xl border border-line bg-paper p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">
              Top fix / 01
            </span>
            <span className="text-[11px] font-semibold text-brick">优先修复</span>
          </div>
          <p className="mt-2 text-sm font-semibold text-ink">补上一个能点开的在线演示</p>
          <p className="mt-1.5 text-xs leading-5 text-muted">
            没有 Demo，读者只能靠想象。部署后把链接放进 README 和仓库主页。
          </p>
        </div>

        <p className="mt-4 text-[11px] leading-5 text-muted">
          每条结论都有出处，修完还能再测一次。
        </p>
      </div>
    </aside>
  );
}
