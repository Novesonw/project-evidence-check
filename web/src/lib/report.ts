import { summarizeDimensions } from "./dimensions";
import type {
  AnalysisFacts,
  CheckResult,
  CheckStatus,
  ComparisonChange,
  EvidenceCard,
  ReportComparison,
  ReportSummary,
  ScanRecord,
  ScanReport,
  Severity,
} from "./types";

const severityWeight: Record<Severity, number> = { high: 3, medium: 2, low: 1 };
const statusWeight: Record<CheckStatus, number> = { issue: 3, review: 2, pass: 1 };

function sortByPriority(checks: CheckResult[]): CheckResult[] {
  return [...checks]
    .filter((check) => check.status !== "pass")
    .sort(
      (a, b) =>
        statusWeight[b.status] - statusWeight[a.status] ||
        severityWeight[b.severity] - severityWeight[a.severity],
    );
}

function findCheck(checks: CheckResult[], id: string): CheckResult | undefined {
  return checks.find((check) => check.id === id);
}

function buildSummary(checks: CheckResult[]): ReportSummary {
  const passed = checks.filter((check) => check.status === "pass").length;
  const review = checks.filter((check) => check.status === "review").length;
  const issue = checks.filter((check) => check.status === "issue").length;
  const highIssueCount = checks.filter(
    (check) => check.status === "issue" && check.severity === "high",
  ).length;
  const total = checks.length;
  const sorted = sortByPriority(checks);
  const priorityTitles = sorted.slice(0, 3).map((check) => `「${check.title}」`);
  const readmeMissing = findCheck(checks, "readme.exists")?.status === "issue";

  let headline = "有基础，但还缺几处关键证据";
  if (issue === 0 && review === 0) {
    headline = "证据齐全，可以拿出来讲";
  } else if (!readmeMissing && issue <= 2 && highIssueCount === 0) {
    headline = "底子不错，补上几处证据";
  } else if (readmeMissing) {
    headline = "先把项目讲清楚";
  } else if (passed / total >= 0.72 && highIssueCount <= 1) {
    headline = "底子不错，补上几处证据";
  }

  const lede =
    sorted.length === 0
      ? `本次 ${total} 项检查全部通过。接下来把这套证据讲成两分钟的面试故事。`
      : `${total} 项检查中，${passed} 项通过、${review} 项待确认、${issue} 项需修复。优先处理：${priorityTitles.join("、")}。`;

  return {
    headline,
    lede,
    counts: { pass: passed, review, issue, total },
    highIssueCount,
    priorityCheckIds: sorted.map((check) => check.id),
  };
}

function buildEvidenceCards(checks: CheckResult[], facts: AnalysisFacts): EvidenceCard[] {
  const cards: EvidenceCard[] = [];
  const add = (id: string, statement: string, evidence = findCheck(checks, id)?.evidence ?? []) => {
    const check = findCheck(checks, id);
    if (check?.status === "pass") {
      cards.push({ statement, evidence });
    }
  };

  const demo = findCheck(checks, "demo.reachable");
  if (facts.demo && demo?.status === "pass") {
    add(
      "demo.reachable",
      `提供可访问的在线演示：${facts.demo.url}（扫描时返回 HTTP ${facts.demo.httpStatus ?? 200}）。`,
    );
  }
  const tests = findCheck(checks, "eng.tests");
  if (tests?.status === "pass") {
    add("eng.tests", tests.summary.replace(/。$/, "") + "。");
  }
  const ci = findCheck(checks, "eng.ci");
  const ciTests = findCheck(checks, "eng.ciTests");
  if (ci?.status === "pass" && ciTests?.status === "pass") {
    add("eng.ci", `${ci.summary.replace(/。$/, "")}；CI 中已配置测试步骤。`, ci.evidence);
  }
  const license = findCheck(checks, "eng.license");
  if (license?.status === "pass") {
    add("eng.license", license.summary);
  }
  const lock = findCheck(checks, "repro.lockfile");
  const manifest = findCheck(checks, "repro.manifest");
  if (manifest?.status === "pass" && lock?.status === "pass" && cards.length < 4) {
    add("repro.lockfile", "提交了依赖清单和锁文件，项目环境可以按版本重建。");
  }
  return cards.slice(0, 4);
}

function buildPrompts(checks: CheckResult[]): string[] {
  const prompts: string[] = [];
  const passed = (id: string) => findCheck(checks, id)?.status === "pass";
  const top = sortByPriority(checks)[0];

  if (passed("eng.tests")) {
    prompts.push("这些测试覆盖了哪些核心路径？还有哪些没有覆盖？");
  }
  if (passed("eng.ci") && passed("eng.ciTests")) {
    prompts.push("CI 里最可能因为环境不同而失败的是哪一步？你怎么定位？");
  }
  if (passed("demo.reachable")) {
    prompts.push("Demo 部署在哪里？如果它挂了，你从哪一步开始排查？");
  }
  if (passed("security.secretPatterns")) {
    prompts.push("你如何保证以后不会把密钥提交进仓库？");
  }
  if (passed("eng.license")) {
    prompts.push("为什么选择这个许可证？它允许别人怎么使用你的代码？");
  }
  if (top) {
    prompts.push(`「${top.title}」这一项目前还有缺口，你准备怎么补？`);
  }
  prompts.push("这个项目里最难的技术取舍是什么？如果重做，你会改哪里？");
  prompts.push("如果只能保留一个功能，你保留什么，为什么？");
  return Array.from(new Set(prompts)).slice(0, 3);
}

function buildLimitations(facts: AnalysisFacts): string[] {
  const limitations = [
    "只读取 GitHub 公开仓库，不执行代码，也不验证功能在真实场景中是否可用。",
    "规则来自公开求职建议与产品假设，是启发式检查，不代表招聘方的官方结论。",
    "Demo 可访问性只反映扫描时的状态；站点之后可能变化或限制自动访问。",
    "密钥检查只覆盖有限数量的文本文件和常见模式，可能漏报，也可能把示例值当成风险。",
    "提交活跃度和提交信息只基于最近 30 条提交样本。",
  ];
  if (facts.treeTruncated) {
    limitations.unshift("仓库文件树被 GitHub API 截断，文件类检查可能不完整。");
  }
  return limitations;
}

function compareChecks(
  currentChecks: CheckResult[],
  previous: ScanRecord,
): ReportComparison {
  const previousById = new Map(previous.report.checks.map((check) => [check.id, check]));
  const newlyPassed: ComparisonChange[] = [];
  const regressed: ComparisonChange[] = [];

  for (const check of currentChecks) {
    const before = previousById.get(check.id);
    if (!before) continue;
    if (check.status === "pass" && before.status !== "pass") {
      newlyPassed.push({
        id: check.id,
        title: check.title,
        dimension: check.dimension,
        previousStatus: before.status,
      });
    }
    if (check.status !== "pass" && before.status === "pass") {
      regressed.push({
        id: check.id,
        title: check.title,
        dimension: check.dimension,
        previousStatus: before.status,
      });
    }
  }

  const count = (checks: CheckResult[], status: CheckStatus) =>
    checks.filter((check) => check.status === status).length;
  return {
    previousId: previous.id,
    previousScannedAt: previous.report.snapshot.scannedAt,
    passDelta: count(currentChecks, "pass") - count(previous.report.checks, "pass"),
    reviewDelta: count(currentChecks, "review") - count(previous.report.checks, "review"),
    issueDelta: count(currentChecks, "issue") - count(previous.report.checks, "issue"),
    newlyPassed,
    regressed,
  };
}

export function buildScanReport(
  facts: AnalysisFacts,
  checks: CheckResult[],
  comparison: ReportComparison | null = null,
): ScanReport {
  return {
    repo: facts.repo,
    checks,
    dimensions: summarizeDimensions(checks),
    summary: buildSummary(checks),
    evidenceCards: buildEvidenceCards(checks, facts),
    prompts: buildPrompts(checks),
    limitations: buildLimitations(facts),
    snapshot: {
      commitSha: facts.commitSha,
      scannedAt: facts.scannedAt,
      readmePath: facts.readme?.path ?? null,
      treeTruncated: facts.treeTruncated,
      filesScannedForSecrets: facts.secretScan.scannedFiles.length,
      commitsSampled: Math.min(facts.commits.length, 30),
    },
    comparison,
  };
}

export { compareChecks };
