import { runChecks } from "./checks";
import { extractDemoCandidate, probeDemoUrl } from "./demo";
import { collectSupportFacts } from "./enrich";
import { fetchGitHubData } from "./github";
import { buildScanReport } from "./report";
import type { AnalysisFacts, ScanReport } from "./types";

export async function analyzeRepository(
  owner: string,
  name: string,
  now = new Date(),
): Promise<ScanReport> {
  const data = await fetchGitHubData(owner, name);
  const support = await collectSupportFacts(data);
  const candidate = extractDemoCandidate(data.repo.homepage, data.readme?.text ?? null, data.repo.htmlUrl);
  const demo = candidate ? await probeDemoUrl(candidate) : null;
  const scannedAt = now.toISOString();

  const facts: AnalysisFacts = {
    repo: data.repo,
    readme: data.readme,
    files: data.files,
    treeTruncated: data.treeTruncated,
    commits: data.commits,
    commitSha: data.commitSha,
    demo,
    gitignoreText: support.gitignoreText,
    packageScripts: support.packageScripts,
    workflows: support.workflows,
    secretScan: support.secretScan,
    scannedAt,
    now,
  };

  const checks = runChecks(facts);
  return buildScanReport(facts, checks);
}
