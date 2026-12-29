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
  const total = checks.length;
  const sorted = sortByPriority(checks);
  const priorityTitles = sorted.slice(0, 3).map((check) => `「${check.title}」`);

  const lede =
    sorted.length === 0
      ? `本次 ${total} 项检查全部通过。`
      : `${total} 项检查中，${passed} 项通过、${review} 项待确认、${issue} 项需修复。优先处理：${priorityTitles.join("、")}。`;

  return {
    lede,
    counts: { pass: passed, review, issue, total },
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
