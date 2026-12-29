import { describe, expect, it } from "vitest";
import { runChecks } from "../src/lib/checks";
import { buildScanReport, compareChecks } from "../src/lib/report";
import { goodFacts, weakFacts } from "./facts";

describe("runChecks", () => {
  it("passes the full golden snapshot", () => {
    const facts = goodFacts();
    const checks = runChecks(facts);
    expect(checks).toHaveLength(25);
    expect(checks.filter((check) => check.status !== "pass")).toEqual([]);
    const report = buildScanReport(facts, checks);
    expect(report.summary.counts).toEqual({ pass: 25, review: 0, issue: 0, total: 25 });
    expect(report.evidenceCards.length).toBeGreaterThanOrEqual(3);
    expect(Object.hasOwn(report.summary, "headline")).toBe(false);
    expect(Object.hasOwn(report, "prompts")).toBe(false);
    expect(Object.hasOwn(report, "limitations")).toBe(false);
  });

  it("finds the missing foundation in a weak snapshot", () => {
    const facts = weakFacts();
    const checks = runChecks(facts);
    expect(checks).toHaveLength(25);
    expect(checks.find((check) => check.id === "readme.exists")?.status).toBe("issue");
    expect(checks.find((check) => check.id === "security.secretPatterns")?.status).toBe("issue");
    expect(checks.find((check) => check.id === "eng.tests")?.status).toBe("issue");
    const report = buildScanReport(facts, checks);
    expect(report.summary.priorityCheckIds[0]).toBe("readme.exists");
    expect(report.summary.counts.issue).toBeGreaterThan(8);
    expect(report.evidenceCards).toEqual([]);
    expect(Object.hasOwn(report.summary, "headline")).toBe(false);
  });

  it("turns a pass into a regression when compared to a good scan", () => {
    const previous = buildScanReport(goodFacts(), runChecks(goodFacts()));
    const previousRecord = { id: "prev12345678", report: previous, previousId: null };
    const currentChecks = runChecks(weakFacts());
    const comparison = compareChecks(currentChecks, previousRecord);
    expect(comparison.passDelta).toBeLessThan(0);
    expect(comparison.regressed.some((item) => item.id === "readme.exists")).toBe(true);
    expect(comparison.newlyPassed).toEqual([]);
  });

  it("recognizes a root test.js file as a test suite", () => {
    const facts = {
      ...weakFacts(),
      files: [{ path: "test.js", size: 500 }],
    };
    const tests = runChecks(facts).find((check) => check.id === "eng.tests");
    expect(tests?.status).toBe("pass");
  });

  it("links scripts from a package.json in a subdirectory", () => {
    const facts = {
      ...weakFacts(),
      files: [{ path: "web/package.json", size: 500 }],
      packageScripts: ["build", "test"],
    };
    const scripts = runChecks(facts).find((check) => check.id === "repro.scripts");
    expect(scripts?.status).toBe("pass");
    expect(scripts?.evidence[0].href).toContain("/web/package.json");
  });

  it("reports newly passed checks after a repair", () => {
    const previous = buildScanReport(weakFacts(), runChecks(weakFacts()));
    const previousRecord = { id: "prev12345678", report: previous, previousId: null };
    const currentChecks = runChecks(goodFacts());
    const comparison = compareChecks(currentChecks, previousRecord);
    expect(comparison.passDelta).toBeGreaterThan(0);
    expect(comparison.newlyPassed.some((item) => item.id === "readme.exists")).toBe(true);
    expect(comparison.regressed).toEqual([]);
  });
});
