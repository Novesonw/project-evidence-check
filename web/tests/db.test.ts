import { describe, expect, it } from "vitest";
import { createScanStore } from "../src/lib/db";
import { buildScanReport } from "../src/lib/report";
import { runChecks } from "../src/lib/checks";
import { goodFacts, weakFacts } from "./facts";

function makeRecord(id: string, facts: ReturnType<typeof goodFacts>) {
  return {
    id,
    report: buildScanReport(facts, runChecks(facts)),
    previousId: null,
  };
}

describe("scan store", () => {
  it("round-trips reports and returns the latest scan per repo", () => {
    const store = createScanStore(":memory:");
    const first = makeRecord("first1234567", weakFacts());
    const second = makeRecord("second345678", goodFacts());
    store.saveScan(first);
    store.saveScan(second);

    expect(store.getScan("first1234567")?.report.repo.fullName).toBe("demo/weekend-lab");
    expect(store.getScan("missing")).toBeNull();
    expect(store.getLatestScanForRepo("demo/weekend-lab")?.id).toBe("first1234567");
    expect(store.getLatestScanForRepo("demo/campus-tools")?.id).toBe("second345678");
    expect(store.getRecentScans(1)?.length).toBe(1);
    store.close();
  });
});
