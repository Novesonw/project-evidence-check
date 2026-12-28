import { describe, expect, it } from "vitest";
import { parseRepoInput } from "../src/lib/repo-url";

describe("parseRepoInput", () => {
  it("accepts common GitHub repo forms", () => {
    expect(parseRepoInput("https://github.com/octocat/Hello-World")).toEqual({
      owner: "octocat",
      name: "Hello-World",
      fullName: "octocat/Hello-World",
      htmlUrl: "https://github.com/octocat/Hello-World",
    });
    expect(parseRepoInput("github.com/sindresorhus/slugify/")?.fullName).toBe(
      "sindresorhus/slugify",
    );
    expect(parseRepoInput("owner/repo.git")?.name).toBe("repo");
    expect(parseRepoInput("  https://www.github.com/owner/repo  ")?.fullName).toBe(
      "owner/repo",
    );
  });

  it("rejects non-repo URLs and other hosts", () => {
    expect(parseRepoInput("")).toBeNull();
    expect(parseRepoInput("https://gitlab.com/owner/repo")).toBeNull();
    expect(parseRepoInput("https://github.com/owner/repo/tree/main")).toBeNull();
    expect(parseRepoInput("https://github.com/owner")).toBeNull();
    expect(parseRepoInput("https://example.com/owner/repo")).toBeNull();
    expect(parseRepoInput("https://github.com/-bad/repo")).toBeNull();
    expect(parseRepoInput("https://github.com/owner/..")).toBeNull();
  });
});
