import { describe, expect, it } from "vitest";
import { extractDemoCandidate, isPublicAddress, probeDemoUrl } from "../src/lib/demo";

describe("isPublicAddress", () => {
  it("classifies public and private addresses", () => {
    expect(isPublicAddress("8.8.8.8")).toBe(true);
    expect(isPublicAddress("2606:4700:4700::1111")).toBe(true);
    expect(isPublicAddress("127.0.0.1")).toBe(false);
    expect(isPublicAddress("10.2.3.4")).toBe(false);
    expect(isPublicAddress("172.20.1.1")).toBe(false);
    expect(isPublicAddress("192.168.1.3")).toBe(false);
    expect(isPublicAddress("169.254.169.254")).toBe(false);
    expect(isPublicAddress("100.64.1.2")).toBe(false);
    expect(isPublicAddress("224.0.0.1")).toBe(false);
    expect(isPublicAddress("::1")).toBe(false);
    expect(isPublicAddress("fc00::1")).toBe(false);
    expect(isPublicAddress("fe80::1")).toBe(false);
    expect(isPublicAddress("::ffff:127.0.0.1")).toBe(false);
  });
});

describe("extractDemoCandidate", () => {
  it("prefers the repository homepage field", () => {
    expect(
      extractDemoCandidate(
        "https://campus-tools.vercel.app",
        "[在线体验](https://other.example.app)",
        "https://github.com/demo/campus-tools",
      ),
    ).toEqual({ url: "https://campus-tools.vercel.app/", source: "homepage" });
  });

  it("finds a clearly labelled demo link in the README", () => {
    const readme = "## Demo\n\n[在线体验](https://campus.example.app/try)\n\n[文档](https://docs.example.app)";
    expect(
      extractDemoCandidate(null, readme, "https://github.com/demo/campus-tools"),
    ).toEqual({ url: "https://campus.example.app/try", source: "readme" });
  });

  it("ignores badges, docs and GitHub links", () => {
    const readme = [
      "![badge](https://img.shields.io/badge/build-passing-green)",
      "[文档](https://docs.example.app)",
      "[源码](https://github.com/demo/campus-tools)",
    ].join("\n");
    expect(extractDemoCandidate(null, readme, "https://github.com/demo/campus-tools")).toBeNull();
  });
});

describe("probeDemoUrl", () => {
  it("blocks loopback targets before fetching", async () => {
    const result = await probeDemoUrl({ url: "http://127.0.0.1:3000", source: "homepage" });
    expect(result.status).toBe("blocked");
  });
});
