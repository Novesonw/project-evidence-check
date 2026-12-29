import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchGitHubData } from "../src/lib/github";

describe("fetchGitHubData", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("rejects a private repository even when the token can read it", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ private: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchGitHubData("owner", "private-repo")).rejects.toMatchObject({
      name: "GitHubError",
      code: "forbidden",
      status: 403,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
