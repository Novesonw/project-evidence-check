export type CheckStatus = "pass" | "review" | "issue";
export type Severity = "high" | "medium" | "low";
export type DimensionId =
  | "readme"
  | "demo"
  | "repro"
  | "engineering"
  | "history"
  | "security";

export interface EvidenceLink {
  label: string;
  href: string;
}

export interface CheckResult {
  id: string;
  dimension: DimensionId;
  title: string;
  status: CheckStatus;
  severity: Severity;
  summary: string;
  suggestion: string | null;
  evidence: EvidenceLink[];
}

export interface DimensionDefinition {
  id: DimensionId;
  index: string;
  name: string;
  shortName: string;
  description: string;
}

export interface DimensionResult extends DimensionDefinition {
  total: number;
  passed: number;
  review: number;
  issue: number;
  tone: "ready" | "polish" | "weak";
  label: string;
}

export interface RepoMeta {
  owner: string;
  name: string;
  fullName: string;
  htmlUrl: string;
  description: string | null;
  homepage: string | null;
  topics: string[];
  language: string | null;
  stars: number;
  forks: number;
  licenseName: string | null;
  defaultBranch: string;
  archived: boolean;
  fork: boolean;
  sizeKb: number;
  createdAt: string;
  pushedAt: string;
  openIssues: number;
}

export interface RepoFile {
  path: string;
  size: number;
}

export interface CommitSample {
  sha: string;
  message: string;
  date: string;
  author: string;
}

export interface ReadmeData {
  path: string;
  text: string;
  size: number;
}

export interface GitHubData {
  repo: RepoMeta;
  readme: ReadmeData | null;
  files: RepoFile[];
  treeTruncated: boolean;
  commits: CommitSample[];
  commitSha: string;
}

export interface WorkflowFile {
  path: string;
  text: string | null;
}

export interface SecretFinding {
  path: string;
  kind: "high" | "generic";
  label: string;
}

export interface SecretScanResult {
  scannedFiles: string[];
  findings: SecretFinding[];
}

export type DemoProbeStatus = "ok" | "blocked" | "unreachable" | "timeout" | "error";

export interface DemoProbe {
  url: string;
  source: "homepage" | "readme";
  status: DemoProbeStatus;
  httpStatus: number | null;
  finalUrl: string | null;
  note: string | null;
}

export interface AnalysisFacts {
  repo: RepoMeta;
  readme: ReadmeData | null;
  files: RepoFile[];
  treeTruncated: boolean;
  commits: CommitSample[];
  commitSha: string;
  demo: DemoProbe | null;
  gitignoreText: string | null;
  packageScripts: string[];
  workflows: WorkflowFile[];
  secretScan: SecretScanResult;
  scannedAt: string;
  now: Date;
}

export interface ReportSummary {
  headline: string;
  lede: string;
  counts: {
    pass: number;
    review: number;
    issue: number;
    total: number;
  };
  highIssueCount: number;
  priorityCheckIds: string[];
}

export interface EvidenceCard {
  statement: string;
  evidence: EvidenceLink[];
}

export interface ComparisonChange {
  id: string;
  title: string;
  dimension: DimensionId;
  previousStatus: CheckStatus;
}

export interface ReportComparison {
  previousId: string;
  previousScannedAt: string;
  passDelta: number;
  reviewDelta: number;
  issueDelta: number;
  newlyPassed: ComparisonChange[];
  regressed: ComparisonChange[];
}

export interface ScanSnapshot {
  commitSha: string;
  scannedAt: string;
  readmePath: string | null;
  treeTruncated: boolean;
  filesScannedForSecrets: number;
  commitsSampled: number;
}

export interface ScanReport {
  repo: RepoMeta;
  checks: CheckResult[];
  dimensions: DimensionResult[];
  summary: ReportSummary;
  evidenceCards: EvidenceCard[];
  prompts: string[];
  limitations: string[];
  snapshot: ScanSnapshot;
  comparison: ReportComparison | null;
}

export interface ScanRecord {
  id: string;
  report: ScanReport;
  previousId: string | null;
}

export interface RecentScanItem {
  id: string;
  repoFullName: string;
  repoHtmlUrl: string;
  description: string | null;
  scannedAt: string;
  passCount: number;
  reviewCount: number;
  issueCount: number;
}
