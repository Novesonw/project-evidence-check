import type { CheckStatus } from "@/lib/types";
import { AlertIcon, CheckIcon, XIcon } from "./icons";

const statusMeta = {
  pass: { label: "通过", tone: "bg-sage text-forest" },
  review: { label: "待确认", tone: "bg-ochre-soft text-ochre" },
  issue: { label: "需修复", tone: "bg-brick-soft text-brick" },
} as const;

const statusIcon = {
  pass: CheckIcon,
  review: AlertIcon,
  issue: XIcon,
} as const;

const sizeClasses = {
  sm: "h-6 w-6",
  md: "h-8 w-8",
  lg: "h-10 w-10",
} as const;

const iconClasses = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
} as const;

export function statusLabel(status: CheckStatus): string {
  return statusMeta[status].label;
}

export function StatusMark({
  status,
  size = "md",
}: {
  status: CheckStatus;
  size?: keyof typeof sizeClasses;
}) {
  const Icon = statusIcon[status];
  return (
    <span
      role="img"
      aria-label={statusMeta[status].label}
      className={`grid shrink-0 place-items-center rounded-full ${statusMeta[status].tone} ${sizeClasses[size]}`}
    >
      <Icon className={iconClasses[size]} />
    </span>
  );
}

export function StatusBadge({ status }: { status: CheckStatus }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${statusMeta[status].tone}`}
    >
      {statusMeta[status].label}
    </span>
  );
}
