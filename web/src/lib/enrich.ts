import type {
  GitHubData,
  SecretFinding,
  SecretScanResult,
  WorkflowFile,
} from "./types";

const RAW_TIMEOUT_MS = 5_000;
const MAX_FETCH_FILES = 10;
const MAX_SCAN_BYTES = 140_000;

const highConfidencePatterns: Array<{ label: string; pattern: RegExp }> = [
  { label: "GitHub token", pattern: /gh[pousr]_[A-Za-z0-9]{36,255}/g },
  { label: "GitHub fine-grained token", pattern: /github_pat_[A-Za-z0-9_]{20,}/g },
  { label: "OpenAI-style API key", pattern: /sk-(?:proj-|svcacct-|live-)?[A-Za-z0-9_-]{20,}/g },
  { label: "AWS access key", pattern: /AKIA[0-9A-Z]{16}/g },
  { label: "Google API key", pattern: /AIza[0-9A-Za-z_-]{35}/g },
  { label: "Slack token", pattern: /xox[baprs]-[A-Za-z0-9-]{10,}/g },
  { label: "Stripe live key", pattern: /sk_live_[0-9A-Za-z]{16,}/g },
  { label: "Private key block", pattern: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/g },
];

const genericSecretPattern =
  /(?:api[_-]?key|secret[_-]?key|access[_-]?token|auth[_-]?token|client[_-]?secret|password)\s*[:=]\s*["'`]([A-Za-z0-9_\-./+=]{16,})["'`]/gi;
const placeholderPattern =
  /your[-_]?|example|changeme|placeholder|replace|^x{3,}|^dummy|^test|^demo|^local|development|^\$|^<|^\{/i;
const skipFilePattern =
  /(^|\/)(node_modules|vendor|dist|build|coverage|\.next|out)\/|\.min\.(js|css)$|\.map$|(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|bun\.lockb?|npm-shrinkwrap\.json|poetry\.lock|pipfile\.lock|cargo\.lock|go\.sum|composer\.lock|gemfile\.lock|pubspec\.lock)$/i;
const binaryExtension =
  /\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|otf|eot|pdf|zip|gz|tgz|7z|rar|mp[34]|mov|webm|wav|ogg|so|dll|exe|bin|wasm|db|sqlite3?|jar|class|pyc|lockb)$/i;
const textExtension =
  /\.(?:ts|tsx|js|jsx|mjs|cjs|py|rb|php|go|java|kt|kts|cs|rs|swift|scala|sh|bash|zsh|fish|ps1|sql|html?|css|scss|sass|less|vue|svelte|astro|json|jsonc|ya?ml|toml|ini|cfg|conf|env|properties|xml|gradle|txt|mdx?)$/i;
const sensitiveName =
  /(^|\/)(\.env(?:\.[^/]+)?|\.npmrc|\.pypirc|\.netrc|id_(?:rsa|dsa|ecdsa|ed25519)|credentials(?:\.[^/]+)?|secrets?(?:\.[^/]+)?|service[-_]?account[^/]*\.json|[^/]*\.(?:pem|key|p12|pfx|jks|keystore))$/i;
const templateEnv = /^\.env\.(?:example|sample|template|dist|defaults)$/i;

function encodePath(path: string): string {
  return path.split("/").map(encodeURIComponent).join("/");
}

function rawUrl(repoFullName: string, commitSha: string, path: string): string {
  return `https://raw.githubusercontent.com/${repoFullName}/${commitSha}/${encodePath(path)}`;
}

export async function fetchRawText(
  repoFullName: string,
  commitSha: string,
  path: string,
): Promise<string | null> {
  try {
    const response = await fetch(rawUrl(repoFullName, commitSha, path), {
      headers: { "User-Agent": "project-evidence-check" },
      cache: "no-store",
      signal: AbortSignal.timeout(RAW_TIMEOUT_MS),
    });
    if (!response.ok) return null;
    const declaredBytes = Number(response.headers.get("content-length"));
    if (Number.isFinite(declaredBytes) && declaredBytes > MAX_SCAN_BYTES) return null;
    const text = await response.text();
    return text.length > MAX_SCAN_BYTES ? text.slice(0, MAX_SCAN_BYTES) : text;
  } catch {
    return null;
  }
}

async function fetchLimited(
  paths: string[],
  repoFullName: string,
  commitSha: string,
): Promise<Map<string, string | null>> {
  const results = new Map<string, string | null>();
  let cursor = 0;
  async function worker() {
    while (cursor < paths.length) {
      const index = cursor;
      cursor += 1;
      const path = paths[index];
      results.set(path, await fetchRawText(repoFullName, commitSha, path));
    }
  }
  await Promise.all(
    Array.from({ length: Math.min(4, paths.length) }, () => worker()),
  );
  return results;
}

function riskScore(path: string): number {
  const lower = path.toLowerCase();
  let score = 0;
  if (sensitiveName.test(path)) score += 100;
  if (lower.endsWith(".env") || lower.includes("/.env") || lower.startsWith(".env")) score += 80;
  if (lower.includes("config") || lower.includes("secret") || lower.includes("credential") || lower.includes("token")) {
    score += 35;
  }
  if (lower.startsWith(".github/workflows/")) score += 30;
  if (!path.includes("/")) score += 20;
  if (textExtension.test(path)) score += 12;
  if (lower.includes("test") || lower.includes("fixture") || lower.includes("example")) score -= 25;
  return score;
}

function scanText(path: string, text: string): SecretFinding[] {
  const findings: SecretFinding[] = [];
  for (const item of highConfidencePatterns) {
    item.pattern.lastIndex = 0;
    if (item.pattern.test(text)) {
      findings.push({ path, kind: "high", label: item.label });
    }
  }
  genericSecretPattern.lastIndex = 0;
  let hasGeneric = false;
  for (const match of text.matchAll(genericSecretPattern)) {
    const value = match[1] ?? "";
    if (!placeholderPattern.test(value)) {
      hasGeneric = true;
      break;
    }
  }
  if (hasGeneric) {
    findings.push({ path, kind: "generic", label: "疑似硬编码的密钥赋值" });
  }
  return findings;
}

function parsePackageScripts(text: string | null): string[] {
  if (!text) return [];
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object") return [];
    const scripts = (parsed as { scripts?: unknown }).scripts;
    if (!scripts || typeof scripts !== "object") return [];
    return Object.keys(scripts as Record<string, unknown>).sort();
  } catch {
    return [];
  }
}

export interface SupportFacts {
  gitignoreText: string | null;
  packageScripts: string[];
  workflows: WorkflowFile[];
  secretScan: SecretScanResult;
}

export async function collectSupportFacts(data: GitHubData): Promise<SupportFacts> {
  const paths = data.files.map((file) => file.path);
  const sizeByPath = new Map(data.files.map((file) => [file.path, file.size]));
  const repoFullName = data.repo.fullName;
  const commitSha = data.commitSha;
  const otherCiFiles = new Set([
    ".gitlab-ci.yml",
    ".travis.yml",
    "azure-pipelines.yml",
    "jenkinsfile",
    "bitbucket-pipelines.yml",
    ".circleci/config.yml",
  ]);
  const workflowPaths = paths
    .filter(
      (path) =>
        (sizeByPath.get(path) ?? 0) <= MAX_SCAN_BYTES &&
        (/^\.github\/workflows\/[^/]+\.(?:ya?ml)$/i.test(path) ||
          otherCiFiles.has(path.toLowerCase())),
    )
    .slice(0, 3);
  const packageJsonCandidate =
    paths.find((path) => path.toLowerCase() === "package.json") ??
    paths
      .filter((path) => path.toLowerCase().endsWith("/package.json"))
      .sort((a, b) => a.split("/").length - b.split("/").length || a.localeCompare(b))[0] ??
    null;
  const packageJsonPath =
    packageJsonCandidate && (sizeByPath.get(packageJsonCandidate) ?? 0) <= MAX_SCAN_BYTES
      ? packageJsonCandidate
      : null;
  const gitignoreCandidate = paths.find((path) => path === ".gitignore") ?? null;
  const gitignorePath =
    gitignoreCandidate && (sizeByPath.get(gitignoreCandidate) ?? 0) <= MAX_SCAN_BYTES
      ? gitignoreCandidate
      : null;

  const secretCandidates = paths
    .filter((path) => {
      if (skipFilePattern.test(path) || binaryExtension.test(path)) return false;
      const size = sizeByPath.get(path);
      if (size === undefined || size > MAX_SCAN_BYTES) return false;
      if (templateEnv.test(path.split("/").pop() ?? "")) return false;
      return sensitiveName.test(path) || textExtension.test(path) || !path.includes(".");
    })
    .sort((a, b) => riskScore(b) - riskScore(a) || a.length - b.length || a.localeCompare(b))
    .slice(0, MAX_FETCH_FILES);

  const toFetch = Array.from(
    new Set([
      ...workflowPaths,
      ...(packageJsonPath ? [packageJsonPath] : []),
      ...(gitignorePath ? [gitignorePath] : []),
      ...secretCandidates,
    ]),
  );
  const content = await fetchLimited(toFetch, repoFullName, commitSha);

  const workflows: WorkflowFile[] = workflowPaths.map((path) => ({
    path,
    text: content.get(path) ?? null,
  }));

  const findings: SecretFinding[] = [];
  const scanned = new Set<string>();
  if (data.readme?.text) {
    scanned.add(data.readme.path);
    findings.push(...scanText(data.readme.path, data.readme.text));
  }
  for (const [path, text] of content) {
    if (text === null) continue;
    scanned.add(path);
    findings.push(...scanText(path, text));
  }

  return {
    gitignoreText: gitignorePath ? content.get(gitignorePath) ?? null : null,
    packageScripts: parsePackageScripts(packageJsonPath ? content.get(packageJsonPath) ?? null : null),
    workflows,
    secretScan: {
      scannedFiles: Array.from(scanned).sort(),
      findings,
    },
  };
}

export function isTemplateEnvFile(path: string): boolean {
  return templateEnv.test(path.split("/").pop() ?? "");
}
