import type {
  CommitSample,
  GitHubData,
  ReadmeData,
  RepoFile,
  RepoMeta,
} from "./types";

const API_BASE = "https://api.github.com";
const README_CHAR_LIMIT = 300_000;
const REQUEST_TIMEOUT_MS = 15_000;

export type GitHubErrorCode =
  | "not_found"
  | "rate_limited"
  | "forbidden"
  | "empty"
  | "network"
  | "upstream";

export class GitHubError extends Error {
  readonly code: GitHubErrorCode;
  readonly status: number;
  readonly resetAt: string | null;

  constructor(
    message: string,
    options: { code: GitHubErrorCode; status: number; resetAt?: string | null },
  ) {
    super(message);
    this.name = "GitHubError";
    this.code = options.code;
    this.status = options.status;
    this.resetAt = options.resetAt ?? null;
  }
}

interface RepoApi {
  name: string;
  full_name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  topics?: string[];
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  license: { name: string; spdx_id: string | null } | null;
  default_branch: string;
  private: boolean;
  archived: boolean;
  fork: boolean;
  size: number;
  created_at: string;
  pushed_at: string | null;
  open_issues_count: number;
  owner: { login: string };
}

interface ReadmeApi {
  path: string;
  content: string;
  encoding: string;
  size: number;
}

interface TreeApi {
  tree: Array<{ path: string; type: string; size?: number }>;
  truncated: boolean;
}

interface CommitApi {
  sha: string;
  author: { login?: string } | null;
  commit: {
    message: string;
    author: { name?: string; date?: string } | null;
    committer: { date?: string } | null;
  };
}

function requestHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "project-evidence-check",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}

async function requestJson<T>(path: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      headers: requestHeaders(),
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const timedOut = error instanceof Error && error.name === "TimeoutError";
    throw new GitHubError(
      timedOut ? "连接 GitHub 超时，请稍后重试。" : "暂时无法连接 GitHub，请稍后重试。",
      { code: "network", status: 502 },
    );
  }

  if (!response.ok) {
    const remaining = response.headers.get("x-ratelimit-remaining");
    const retryAfter = response.headers.get("retry-after");
    const reset = response.headers.get("x-ratelimit-reset");
    const resetAt = reset ? new Date(Number(reset) * 1000).toISOString() : null;
    const rateLimited =
      response.status === 429 ||
      (response.status === 403 && (remaining === "0" || Boolean(retryAfter)));

    if (rateLimited) {
      throw new GitHubError("GitHub API 请求已达上限，请稍后再试。", {
        code: "rate_limited",
        status: 429,
        resetAt,
      });
    }
    if (response.status === 404) {
      throw new GitHubError("没有找到这个公开仓库。", {
        code: "not_found",
        status: 404,
      });
    }
    if (response.status === 409) {
      throw new GitHubError("仓库还是空的，暂时没有可体检的内容。", {
        code: "empty",
        status: 422,
      });
    }
    if (response.status === 403 || response.status === 451) {
      throw new GitHubError("GitHub 拒绝读取这个仓库，请确认它是公开仓库。", {
        code: "forbidden",
        status: 403,
      });
    }
    throw new GitHubError("GitHub 返回了异常响应，请稍后重试。", {
      code: "upstream",
      status: 502,
    });
  }

  try {
    return (await response.json()) as T;
  } catch {
    throw new GitHubError("GitHub 返回了无法解析的内容，请稍后重试。", {
      code: "upstream",
      status: 502,
    });
  }
}

function decodeReadme(data: ReadmeApi): ReadmeData {
  let text = data.content;
  if (data.encoding === "base64") {
    text = Buffer.from(data.content.replace(/\n/g, ""), "base64").toString("utf8");
  }
  if (text.length > README_CHAR_LIMIT) text = text.slice(0, README_CHAR_LIMIT);
  return { path: data.path, text, size: data.size };
}

function cleanText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function toRepoMeta(repo: RepoApi): RepoMeta {
  const licenseName =
    repo.license?.spdx_id && repo.license.spdx_id !== "NOASSERTION"
      ? repo.license.spdx_id
      : cleanText(repo.license?.name);
  return {
    owner: repo.owner.login,
    name: repo.name,
    fullName: repo.full_name,
    htmlUrl: repo.html_url,
    description: cleanText(repo.description),
    homepage: cleanText(repo.homepage),
    topics: repo.topics ?? [],
    language: cleanText(repo.language),
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    licenseName,
    defaultBranch: repo.default_branch,
    archived: repo.archived,
    fork: repo.fork,
    sizeKb: repo.size,
    createdAt: repo.created_at,
    pushedAt: repo.pushed_at ?? repo.created_at,
    openIssues: repo.open_issues_count,
  };
}

export async function fetchGitHubData(owner: string, name: string): Promise<GitHubData> {
  const repoPath = `/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
  const repo = await requestJson<RepoApi>(repoPath);
  if (repo.private) {
    throw new GitHubError("只支持体检公开仓库。", { code: "forbidden", status: 403 });
  }

  let readme: ReadmeData | null = null;
  try {
    const readmeData = await requestJson<ReadmeApi>(`${repoPath}/readme`);
    readme = decodeReadme(readmeData);
  } catch (error) {
    if (!(error instanceof GitHubError) || error.code !== "not_found") throw error;
  }

  const tree = await requestJson<TreeApi>(
    `${repoPath}/git/trees/${encodeURIComponent(repo.default_branch)}?recursive=1`,
  );
  const files: RepoFile[] = tree.tree
    .filter((entry) => entry.type === "blob")
    .map((entry) => ({ path: entry.path, size: entry.size ?? 0 }));

  const commits = await requestJson<CommitApi[]>(
    `${repoPath}/commits?sha=${encodeURIComponent(repo.default_branch)}&per_page=30`,
  );
  if (commits.length === 0) {
    throw new GitHubError("这个仓库还没有提交记录。", { code: "empty", status: 422 });
  }

  const normalizedCommits: CommitSample[] = commits.map((commit) => ({
    sha: commit.sha,
    message: commit.commit.message,
    date:
      commit.commit.author?.date ??
      commit.commit.committer?.date ??
      new Date(0).toISOString(),
    author:
      commit.author?.login ?? commit.commit.author?.name ?? "unknown",
  }));

  return {
    repo: toRepoMeta(repo),
    readme,
    files,
    treeTruncated: tree.truncated,
    commits: normalizedCommits,
    commitSha: commits[0].sha,
  };
}
