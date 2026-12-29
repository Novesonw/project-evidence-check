import type { CheckResult, CheckStatus, ScanRecord } from "./types";

const statusName: Record<CheckStatus, string> = {
  pass: "通过",
  review: "待确认",
  issue: "需修复",
};

function statusMark(status: CheckStatus): string {
  return status === "pass" ? "x" : " ";
}

function renderCheck(check: CheckResult): string[] {
  const lines = [
    `- [${statusMark(check.status)}] **${check.title}** — ${statusName[check.status]}`,
    `  - ${check.summary}`,
  ];
  if (check.suggestion) lines.push(`  - 建议：${check.suggestion}`);
  if (check.evidence.length > 0) {
    lines.push(
      `  - 证据：${check.evidence.map((item) => `[${item.label}](${item.href})`).join(" · ")}`,
    );
  }
  return lines;
}

export function reportToMarkdown(record: ScanRecord): string {
  const { report } = record;
  const lines: string[] = [
    `# 项目证据体检：${report.repo.fullName}`,
    "",
    `> ${report.summary.lede}`,
    `> 扫描时间：${report.snapshot.scannedAt} · commit \`${report.snapshot.commitSha.slice(0, 7)}\``,
    "",
    `仓库：${report.repo.htmlUrl}`,
    "",
  ];

  if (report.comparison) {
    const comparison = report.comparison;
    lines.push(
      `较上次扫描：通过 ${comparison.passDelta >= 0 ? "+" : ""}${comparison.passDelta}，待确认 ${comparison.reviewDelta >= 0 ? "+" : ""}${comparison.reviewDelta}，需修复 ${comparison.issueDelta >= 0 ? "+" : ""}${comparison.issueDelta}。`,
      "",
    );
  }

  lines.push(
    "## 概览",
    "",
    `- 通过：${report.summary.counts.pass}`,
    `- 待确认：${report.summary.counts.review}`,
    `- 需修复：${report.summary.counts.issue}`,
    `- 检查总数：${report.summary.counts.total}`,
    "",
  );

  if (report.evidenceCards.length > 0) {
    lines.push("## 可以如实写进简历的证据", "");
    for (const card of report.evidenceCards) {
      const links = card.evidence.map((item) => `[${item.label}](${item.href})`).join(" · ");
      lines.push(`- ${card.statement}${links ? `（${links}）` : ""}`);
    }
    lines.push("");
  }

  lines.push("## 详细检查", "");
  for (const dimension of report.dimensions) {
    lines.push(`### ${dimension.index} ${dimension.name} · ${dimension.label}`, "");
    for (const check of report.checks.filter((item) => item.dimension === dimension.id)) {
      lines.push(...renderCheck(check));
    }
    lines.push("");
  }

  return lines.join("\n");
}
