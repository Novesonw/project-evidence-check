import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import path from "node:path";
import type { RecentScanItem, ScanRecord, ScanReport } from "./types";

interface ScanRow {
  id: string;
  repo_full_name: string;
  repo_html_url: string;
  description: string | null;
  scanned_at: string;
  previous_id: string | null;
  report_json: string;
}

interface RecentRow {
  id: string;
  repo_full_name: string;
  repo_html_url: string;
  description: string | null;
  scanned_at: string;
  pass_count: number;
  review_count: number;
  issue_count: number;
}

function openDatabase(dbPath: string): Database.Database {
  if (dbPath !== ":memory:") {
    mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new Database(dbPath);
  db.pragma("journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      repo_full_name TEXT NOT NULL,
      repo_html_url TEXT NOT NULL,
      description TEXT,
      scanned_at TEXT NOT NULL,
      commit_sha TEXT NOT NULL,
      pass_count INTEGER NOT NULL,
      review_count INTEGER NOT NULL,
      issue_count INTEGER NOT NULL,
      previous_id TEXT,
      report_json TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_scans_repo_scanned
      ON scans (repo_full_name, scanned_at DESC);
    CREATE INDEX IF NOT EXISTS idx_scans_scanned
      ON scans (scanned_at DESC);
  `);
  return db;
}

export function createScanStore(dbPath: string) {
  const db = openDatabase(dbPath);

  const insert = db.prepare(`
    INSERT INTO scans (
      id, repo_full_name, repo_html_url, description, scanned_at,
      commit_sha, pass_count, review_count, issue_count, previous_id, report_json
    ) VALUES (
      @id, @repoFullName, @repoHtmlUrl, @description, @scannedAt,
      @commitSha, @passCount, @reviewCount, @issueCount, @previousId, @reportJson
    )
  `);

  const selectById = db.prepare(`
    SELECT id, repo_full_name, repo_html_url, description, scanned_at, previous_id, report_json
    FROM scans
    WHERE id = ?
  `);

  const selectLatestForRepo = db.prepare(`
    SELECT id, repo_full_name, repo_html_url, description, scanned_at, previous_id, report_json
    FROM scans
    WHERE repo_full_name = ?
    ORDER BY scanned_at DESC, rowid DESC
    LIMIT 1
  `);

  const selectRecent = db.prepare(`
    SELECT id, repo_full_name, repo_html_url, description, scanned_at,
           pass_count, review_count, issue_count
    FROM scans
    ORDER BY scanned_at DESC, rowid DESC
    LIMIT ?
  `);

  function toRecord(row: ScanRow): ScanRecord {
    const report = JSON.parse(row.report_json) as ScanReport;
    return { id: row.id, report, previousId: row.previous_id };
  }

  return {
    saveScan(record: ScanRecord): void {
      const { report } = record;
      insert.run({
        id: record.id,
        repoFullName: report.repo.fullName,
        repoHtmlUrl: report.repo.htmlUrl,
        description: report.repo.description,
        scannedAt: report.snapshot.scannedAt,
        commitSha: report.snapshot.commitSha,
        passCount: report.summary.counts.pass,
        reviewCount: report.summary.counts.review,
        issueCount: report.summary.counts.issue,
        previousId: record.previousId,
        reportJson: JSON.stringify(report),
      });
    },
    getScan(id: string): ScanRecord | null {
      const row = selectById.get(id) as ScanRow | undefined;
      return row ? toRecord(row) : null;
    },
    getLatestScanForRepo(repoFullName: string): ScanRecord | null {
      const row = selectLatestForRepo.get(repoFullName) as ScanRow | undefined;
      return row ? toRecord(row) : null;
    },
    getRecentScans(limit = 20): RecentScanItem[] {
      const rows = selectRecent.all(limit) as RecentRow[];
      return rows.map((row) => ({
        id: row.id,
        repoFullName: row.repo_full_name,
        repoHtmlUrl: row.repo_html_url,
        description: row.description,
        scannedAt: row.scanned_at,
        passCount: row.pass_count,
        reviewCount: row.review_count,
        issueCount: row.issue_count,
      }));
    },
    close(): void {
      db.close();
    },
  };
}

export type ScanStore = ReturnType<typeof createScanStore>;

const globalState = globalThis as typeof globalThis & {
  evidenceScanStore?: ScanStore;
};

export function getScanStore(): ScanStore {
  if (!globalState.evidenceScanStore) {
    const dbPath =
      process.env.EVIDENCE_DB_PATH ?? path.join(process.cwd(), "data", "evidence.db");
    globalState.evidenceScanStore = createScanStore(dbPath);
  }
  return globalState.evidenceScanStore;
}
