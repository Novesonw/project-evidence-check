import { randomBytes } from "node:crypto";
import { analyzeRepository } from "./analyze";
import { getScanStore } from "./db";
import { parseRepoInput } from "./repo-url";
import { compareChecks } from "./report";
import type { ScanRecord } from "./types";

export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "InputError";
  }
}

export async function performScan(rawInput: string): Promise<ScanRecord> {
  const parsed = parseRepoInput(rawInput);
  if (!parsed) {
    throw new InputError("请输入公开 GitHub 仓库地址，格式为 github.com/owner/repo。");
  }

  const store = getScanStore();
  const baseReport = await analyzeRepository(parsed.owner, parsed.name);
  const previous = store.getLatestScanForRepo(baseReport.repo.fullName);
  const report = previous
    ? { ...baseReport, comparison: compareChecks(baseReport.checks, previous) }
    : baseReport;
  const record: ScanRecord = {
    id: randomBytes(6).toString("hex"),
    report,
    previousId: previous?.id ?? null,
  };
  store.saveScan(record);
  return record;
}
