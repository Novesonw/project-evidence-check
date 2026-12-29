import type {
  AnalysisFacts,
  CheckResult,
  CheckStatus,
  EvidenceLink,
  RepoMeta,
  Severity,
} from "./types";

const setupHeadingPattern =
  /install|quick\s*start|getting\s*started|usage|how\s*to\s*run|setup|run|start|develop|安装|运行|使用|启动|快速/i;
const meaningfulMessagePattern = /^(?:init(?:ial)?(?:\s+commit)?|first commit|update(?: readme)?|fix|test|wip|save|commit|initial|第一次提交|初始化|更新|修复|测试)$/i;
const testDirectoryPattern = /(^|\/)(?:__tests__|tests?|specs?|e2e|cypress|playwright)\//i;
const testFilenamePattern =
  /(^|\/)(?:test_[^/]+|[^/]+_test\.\w+|[^/]+\.(?:test|spec)\.[^/]+|[^/]+(?:Test|Tests|Spec)\.(?:java|kt|cs|cpp|php|scala)|(?:test|tests|spec)\.(?:js|jsx|ts|tsx|mjs|cjs|py|rb|php|go|java|kt))$/i;
const lintConfigPattern =
  /(^|\/)(?:tsconfig(?:\.[^/]+)?\.json|eslint\.config\.[^/]+|\.eslintrc(?:\.[^/]+)?|biome\.jsonc?|\.ruff\.toml|ruff\.toml|mypy\.ini|pyrightconfig\.json|\.flake8)$/i;
const manifestNames = new Set([
  "package.json",
  "requirements.txt",
  "pyproject.toml",
  "pipfile",
  "go.mod",
  "cargo.toml",
  "pom.xml",
  "build.gradle",
  "build.gradle.kts",
  "gemfile",
  "composer.json",
  "pubspec.yaml",
  "mix.exs",
  "deno.json",
  "deno.jsonc",
]);
const lockfileNames = new Set([
  "pnpm-lock.yaml",
  "package-lock.json",
  "yarn.lock",
  "bun.lock",
  "bun.lockb",
  "npm-shrinkwrap.json",
  "uv.lock",
  "poetry.lock",
  "pipfile.lock",
  "go.sum",
  "cargo.lock",
  "gemfile.lock",
  "composer.lock",
  "pubspec.lock",
]);
const runtimeEntryFiles = new Set([
  "makefile",
  "justfile",
  "taskfile.yml",
  "taskfile.yaml",
  "dockerfile",
  "docker-compose.yml",
  "docker-compose.yaml",
  "compose.yml",
  "compose.yaml",
]);
const popularScripts = new Set(["dev", "start", "build", "test", "serve", "preview", "e2e"]);

function blobUrl(repo: RepoMeta, commitSha: string, path: string): string {
  const encodedPath = path.split("/").map(encodeURIComponent).join("/");
  return `${repo.htmlUrl}/blob/${commitSha}/${encodedPath}`;
}

function fileEvidence(facts: AnalysisFacts, path: string, label?: string): EvidenceLink {
  return { label: label ?? path, href: blobUrl(facts.repo, facts.commitSha, path) };
}

function repoEvidence(facts: AnalysisFacts, label = "打开仓库"): EvidenceLink {
  return { label, href: facts.repo.htmlUrl };
}

function commitEvidence(facts: AnalysisFacts, sha: string, label = "查看提交"): EvidenceLink {
  return { label, href: `${facts.repo.htmlUrl}/commit/${sha}` };
}

function commitsPageEvidence(facts: AnalysisFacts): EvidenceLink {
  return {
    label: "查看提交历史",
    href: `${facts.repo.htmlUrl}/commits/${encodeURIComponent(facts.repo.defaultBranch)}`,
  };
}

function makeCheck(
  id: string,
  dimension: CheckResult["dimension"],
  title: string,
  status: CheckStatus,
  severity: Severity,
  summary: string,
  suggestion: string | null,
  evidence: EvidenceLink[],
): CheckResult {
  return { id, dimension, title, status, severity, summary, suggestion, evidence };
}

function formatList(items: string[], max = 3): string {
  const visible = items.slice(0, max).join("、");
  return items.length > max ? `${visible} 等` : visible;
}

function firstLine(text: string): string {
  return text.split(/\r?\n/)[0]?.trim() ?? "";
}

function stripMarkdown(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/`[^`]*`/g, " ")
    .replace(/!\[[^\]]*\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#>*_~|]/g, " ")
    .replace(/\s+/g, " ");
}

function extractHeadings(text: string): string[] {
  const headings: string[] = [];
  for (const line of text.split(/\r?\n/)) {
    const match = /^\s{0,3}#{1,6}\s+(.+?)\s*#*\s*$/.exec(line);
    if (match) headings.push(match[1].replace(/[*_`]/g, "").trim());
  }
  return headings;
}

function hasCodeBlock(text: string): boolean {
  return /```|~~~/.test(text);
}

function isBadgeUrl(url: string): boolean {
  const lower = url.toLowerCase();
  const badgeHosts = [
    "shields.io",
    "badgen.net",
    "codecov.io",
    "coveralls.io",
    "travis-ci",
    "circleci.com",
    "sonarcloud.io",
    "starcharts",
    "visitor-badge",
    "komarev",
    "api.netlify.com",
    "vercel.com/button",
    "github.com/sponsors",
  ];
  if (badgeHosts.some((host) => lower.includes(host))) return true;
  if (lower.includes("github.com") && lower.includes("/workflows/") && lower.includes("badge")) return true;
  return /(?:^|[/_.-])badge(?:s)?(?:[/_.-]|$)/.test(lower);
}

function extractImages(text: string): string[] {
  const images: string[] = [];
  const markdownImages = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^"']*["'])?\s*\)/g;
  for (const match of text.matchAll(markdownImages)) images.push(match[1]);
  const htmlImages = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi;
  for (const match of text.matchAll(htmlImages)) images.push(match[1]);
  return images;
}

function basename(path: string): string {
  return path.split("/").pop() ?? path;
}

function daysSince(iso: string, now: Date): number {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return Number.POSITIVE_INFINITY;
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / 86_400_000));
}

function testFiles(facts: AnalysisFacts): string[] {
  return facts.files
    .map((file) => file.path)
    .filter((path) => {
      const lower = path.toLowerCase();
      if (lower.startsWith("node_modules/") || lower.startsWith(".next/")) return false;
      return testDirectoryPattern.test(lower) || testFilenamePattern.test(path);
    });
}

function isEnvFile(path: string): boolean {
  const name = basename(path);
  if (!/^\.env(?:\.[^/]+)?$/i.test(name)) return false;
  return !/^\.env\.(?:example|sample|template|dist|defaults)$/i.test(name);
}

function isSensitiveFile(path: string): boolean {
  return /(^|\/)(?:id_(?:rsa|dsa|ecdsa|ed25519)|credentials(?:\.[^/]+)?|service[-_]?account[^/]*\.json|secrets?\.(?:json|ya?ml|txt|env)|[^/]+\.(?:pem|key|p12|pfx|jks|keystore))$/i.test(
    path,
  );
}

function readmeChecks(facts: AnalysisFacts): CheckResult[] {
  const readme = facts.readme;
  const readmeEvidence = readme ? fileEvidence(facts, readme.path, "查看 README") : repoEvidence(facts);

  if (!readme) {
    return [
      makeCheck(
        "readme.exists",
        "readme",
        "README 能打开",
        "issue",
        "high",
        "仓库里没有找到 README。",
        "先加一份 README，写清项目是什么、为谁解决什么问题、怎么运行。",
        [repoEvidence(facts)],
      ),
      makeCheck(
        "readme.description",
        "readme",
        "仓库有一句话简介",
        facts.repo.description ? "pass" : "issue",
        "medium",
        facts.repo.description ? `仓库简介：${facts.repo.description}` : "GitHub 仓库描述为空。",
        facts.repo.description ? null : "在仓库 About 里补一句简介，并添加 3–5 个 topics。",
        [repoEvidence(facts)],
      ),
      makeCheck(
        "readme.substance",
        "readme",
        "README 有基本正文说明",
        "issue",
        "medium",
        "没有 README，无法判断说明内容。",
        "用 2–3 段说明项目是什么、解决什么问题、有什么特点。",
        [repoEvidence(facts)],
      ),
      makeCheck(
        "readme.quickstart",
        "readme",
        "README 写清安装与运行",
        "issue",
        "high",
        "没有 README，读者无法按文档运行项目。",
        "补一个「快速开始」章节，给出安装和启动命令。",
        [repoEvidence(facts)],
      ),
      makeCheck(
        "readme.visual",
        "readme",
        "README 有截图或演示动图",
        "issue",
        "medium",
        "没有 README，也就没有界面截图或演示动图。",
        "加一张真实界面截图或 GIF，放在 README 靠前的位置。",
        [repoEvidence(facts)],
      ),
    ];
  }

  const checks: CheckResult[] = [];
  const plain = stripMarkdown(readme.text).trim();
  const plainLength = plain.replace(/\s+/g, "").length;
  checks.push(
    makeCheck(
      "readme.exists",
      "readme",
      "README 能打开",
      "pass",
      "high",
      `发现 ${readme.path}，约 ${readme.text.length.toLocaleString("en-US")} 字符。`,
      null,
      [readmeEvidence],
    ),
  );

  checks.push(
    makeCheck(
      "readme.description",
      "readme",
      "仓库有一句话简介",
      facts.repo.description ? "pass" : "issue",
      "medium",
      facts.repo.description ? `仓库简介：${facts.repo.description}` : "GitHub 仓库描述为空。",
      facts.repo.description
        ? null
        : "在仓库 About 里补一句简介，并添加 3–5 个 topics。",
      [repoEvidence(facts)],
    ),
  );

  const substanceStatus: CheckStatus = plainLength >= 300 ? "pass" : plainLength >= 80 ? "review" : "issue";
  checks.push(
    makeCheck(
      "readme.substance",
      "readme",
      "README 有基本正文说明",
      substanceStatus,
      "medium",
      substanceStatus === "pass"
        ? `去掉代码和标记后约有 ${plainLength} 字符的正文说明。`
        : `去掉代码和标记后只有约 ${plainLength} 字符的正文说明，信息偏少。`,
      substanceStatus === "pass" ? null : "补 2–3 段：项目是什么、解决什么问题、有什么特点。",
      [readmeEvidence],
    ),
  );

  const headings = extractHeadings(readme.text);
  const setupHeading = headings.find((heading) => setupHeadingPattern.test(heading));
  const codeBlock = hasCodeBlock(readme.text);
  const quickStatus: CheckStatus = setupHeading && codeBlock ? "pass" : setupHeading || codeBlock ? "review" : "issue";
  checks.push(
    makeCheck(
      "readme.quickstart",
      "readme",
      "README 写清安装与运行",
      quickStatus,
      "high",
      quickStatus === "pass"
        ? `找到「${setupHeading}」章节，并包含命令代码块。`
        : setupHeading
          ? `找到「${setupHeading}」章节，但没有看到命令代码块。`
          : codeBlock
            ? "有命令代码块，但没找到安装、运行或使用章节。"
            : "没有找到安装、运行或使用说明。",
      quickStatus === "pass"
        ? null
        : setupHeading
          ? "在安装/运行章节里给出可直接复制的命令。"
          : "加一个「快速开始 / 使用」章节，给出可复制的安装与启动命令。",
      [readmeEvidence],
    ),
  );

  const images = extractImages(readme.text);
  const visualImages = images.filter((image) => !isBadgeUrl(image));
  checks.push(
    makeCheck(
      "readme.visual",
      "readme",
      "README 有截图或演示动图",
      visualImages.length > 0 ? "pass" : "issue",
      "medium",
      visualImages.length > 0
        ? `发现 ${visualImages.length} 张非徽章图片：${formatList(visualImages.map((item) => item.split("/").pop() ?? item), 2)}。`
        : images.length > 0
          ? "README 里只有徽章类图片，没有界面截图或演示动图。"
          : "README 里没有图片。",
      visualImages.length > 0 ? null : "加一张真实界面截图或 GIF，放在 README 靠前的位置。",
      [readmeEvidence],
    ),
  );

  return checks;
}

function demoChecks(facts: AnalysisFacts): CheckResult[] {
  const demo = facts.demo;
  const evidence = demo
    ? [{ label: "打开 Demo", href: demo.url }, ...(facts.readme ? [fileEvidence(facts, facts.readme.path, "查看 README")] : [])]
    : [repoEvidence(facts)];

  const found = makeCheck(
    "demo.found",
    "demo",
    "能找到在线演示入口",
    demo ? "pass" : "issue",
    "high",
    demo
      ? `从${demo.source === "homepage" ? "仓库主页字段" : "README"} 找到 Demo：${demo.url}`
      : "没有在仓库主页字段或 README 中找到 Demo 链接。",
    demo ? null : "部署一个可访问的预览，并把链接放到仓库 About 主页或 README 靠前位置。",
    demo ? evidence : [repoEvidence(facts)],
  );

  let reachable: CheckResult;
  if (!demo) {
    reachable = makeCheck(
      "demo.reachable",
      "demo",
      "Demo 现在可以打开",
      "review",
      "medium",
      "没有发现 Demo 链接，暂时无法检测。",
      "补上 Demo 链接后再复测。",
      [repoEvidence(facts)],
    );
  } else if (demo.status === "ok") {
    reachable = makeCheck(
      "demo.reachable",
      "demo",
      "Demo 现在可以打开",
      "pass",
      "high",
      `扫描时可访问（HTTP ${demo.httpStatus ?? 200}）。`,
      null,
      evidence,
    );
  } else if (demo.status === "blocked") {
    reachable = makeCheck(
      "demo.reachable",
      "demo",
      "Demo 现在可以打开",
      "review",
      "medium",
      demo.note ?? "站点阻止了自动检查，需要人工确认。",
      "手动打开一次确认；如果只是登录或反爬限制，可以保留。",
      evidence,
    );
  } else {
    reachable = makeCheck(
      "demo.reachable",
      "demo",
      "Demo 现在可以打开",
      "issue",
      "high",
      demo.note ?? "扫描时无法访问 Demo。",
      "检查部署状态、链接是否过期，修好后重新扫描。",
      evidence,
    );
  }

  const httpsCheck = makeCheck(
    "demo.https",
    "demo",
    "Demo 使用 HTTPS",
    !demo ? "review" : demo.url.startsWith("https://") ? "pass" : "review",
    "low",
    !demo
      ? "没有 Demo 链接，无法判断。"
      : demo.url.startsWith("https://")
        ? "Demo 地址使用 HTTPS。"
        : "Demo 地址使用 HTTP，浏览器可能提示不安全。",
    !demo ? "补上 Demo 链接后再复测。" : demo.url.startsWith("https://") ? null : "换成 HTTPS 地址。",
    demo ? evidence : [repoEvidence(facts)],
  );

  return [found, reachable, httpsCheck];
}

function reproducibilityChecks(facts: AnalysisFacts): CheckResult[] {
  const names = facts.files.map((file) => basename(file.path).toLowerCase());
  const manifestPath = facts.files.find((file) => manifestNames.has(basename(file.path).toLowerCase()))?.path ?? null;
  const lockPath = facts.files.find((file) => lockfileNames.has(basename(file.path).toLowerCase()))?.path ?? null;

  const manifest = makeCheck(
    "repro.manifest",
    "repro",
    "有依赖清单",
    manifestPath ? "pass" : "issue",
    "high",
    manifestPath ? `发现依赖清单：${manifestPath}。` : "没有找到常见依赖清单（如 package.json、requirements.txt、go.mod）。",
    manifestPath ? null : "添加依赖清单并写明依赖，让别人可以重建环境。",
    manifestPath ? [fileEvidence(facts, manifestPath)] : [repoEvidence(facts)],
  );

  const lock = makeCheck(
    "repro.lockfile",
    "repro",
    "提交了依赖锁文件",
    lockPath ? "pass" : "review",
    "medium",
    lockPath
      ? `发现锁文件：${lockPath}。`
      : manifestPath
        ? "有依赖清单，但没有发现锁文件。"
        : "没有依赖清单，无法判断锁文件。",
    lockPath ? null : "提交 lockfile，固定实际使用过的依赖版本。",
    lockPath ? [fileEvidence(facts, lockPath)] : manifestPath ? [fileEvidence(facts, manifestPath)] : [repoEvidence(facts)],
  );

  const entryFiles = facts.files
    .filter((file) => runtimeEntryFiles.has(basename(file.path).toLowerCase()))
    .map((file) => file.path);
  const popularScriptsFound = facts.packageScripts.filter((name) => popularScripts.has(name));
  const scriptsPath =
    facts.files.find((file) => file.path.toLowerCase() === "package.json")?.path ??
    facts.files
      .filter((file) => file.path.toLowerCase().endsWith("/package.json"))
      .sort((a, b) => a.path.split("/").length - b.path.split("/").length || a.path.localeCompare(b.path))[0]
      ?.path ??
    null;
  const scriptsReady = popularScriptsFound.length > 0 || entryFiles.length > 0;
  const scriptsEvidence = scriptsReady
    ? [
        ...(popularScriptsFound.length > 0 && scriptsPath ? [fileEvidence(facts, scriptsPath, "查看 package.json")] : []),
        ...entryFiles.slice(0, 2).map((path) => fileEvidence(facts, path)),
      ]
    : scriptsPath
      ? [fileEvidence(facts, scriptsPath, "查看 package.json")]
      : [repoEvidence(facts)];
  const scripts = makeCheck(
    "repro.scripts",
    "repro",
    "有一键运行或构建入口",
    scriptsReady ? "pass" : "review",
    "medium",
    scriptsReady
      ? [
          popularScriptsFound.length > 0 ? `package.json scripts：${formatList(popularScriptsFound.map((name) => `\`${name}\``), 4)}` : null,
          entryFiles.length > 0 ? `发现入口文件：${formatList(entryFiles, 2)}` : null,
        ]
          .filter(Boolean)
          .join("；") + "。"
      : "没有看到常见的 dev/build/start/test 脚本，也没有 Makefile 或 Dockerfile。",
    scriptsReady ? null : "在 package.json 加 dev/test 脚本，或用 Makefile 给出统一命令。",
    scriptsEvidence,
  );

  const manifestsFound = Array.from(new Set(names.filter((name) => manifestNames.has(name))));
  if (manifestsFound.length === 0 && manifestPath === null) {
    manifest.summary = "没有找到常见依赖清单（如 package.json、requirements.txt、go.mod）。";
  }

  return [manifest, lock, scripts];
}

function engineeringChecks(facts: AnalysisFacts): CheckResult[] {
  const licenseFile = facts.files.find((file) => /^(?:licen[cs]e|copying)(?:\.(?:md|txt|rst))?$/i.test(basename(file.path)));
  const hasLicense = Boolean(facts.repo.licenseName || licenseFile);
  const license = makeCheck(
    "eng.license",
    "engineering",
    "仓库有开源许可证",
    hasLicense ? "pass" : "issue",
    "medium",
    facts.repo.licenseName
      ? `GitHub 识别到许可证：${facts.repo.licenseName}。`
      : licenseFile
        ? `发现许可证文件：${licenseFile.path}（GitHub 未识别具体类型）。`
        : "GitHub 没有识别到 LICENSE。",
    hasLicense ? null : "在仓库添加 LICENSE，明确别人可以如何使用你的代码。",
    licenseFile ? [fileEvidence(facts, licenseFile.path)] : [repoEvidence(facts)],
  );

  const tests = testFiles(facts);
  const testsCheck = makeCheck(
    "eng.tests",
    "engineering",
    "仓库包含自动测试",
    tests.length > 0 ? "pass" : "issue",
    "high",
    tests.length > 0
      ? `检测到 ${tests.length} 个测试相关文件，例如 ${formatList(tests, 2)}。`
      : "没有发现测试文件或测试目录。",
    tests.length > 0 ? null : "挑 2–3 个核心流程写自动测试，至少覆盖成功路径和关键错误。",
    tests.length > 0 ? [fileEvidence(facts, tests[0], "查看测试文件")] : [repoEvidence(facts)],
  );

  const workflowPaths = facts.workflows.map((item) => item.path);
  const ci = makeCheck(
    "eng.ci",
    "engineering",
    "配置了持续集成（CI）",
    workflowPaths.length > 0 ? "pass" : "issue",
    "high",
    workflowPaths.length > 0
      ? `发现 CI 配置：${formatList(workflowPaths, 2)}。`
      : "没有发现 GitHub Actions 或其他常见 CI 配置。",
    workflowPaths.length > 0 ? null : "加一个最小 CI：每次推送自动安装依赖、运行测试和构建。",
    workflowPaths.length > 0 ? [fileEvidence(facts, workflowPaths[0], "查看 CI 配置")] : [repoEvidence(facts)],
  );

  let ciTests: CheckResult;
  if (workflowPaths.length === 0) {
    ciTests = makeCheck(
      "eng.ciTests",
      "engineering",
      "CI 中运行了测试",
      "review",
      "medium",
      "没有 CI 配置，无法确认是否自动运行测试。",
      "配置 CI 后在其中加一步测试。",
      [repoEvidence(facts)],
    );
  } else {
    const withText = facts.workflows.filter((item) => item.text);
    const testCommand =
      /\b(?:npm|pnpm|yarn|bun|deno)\s+(?:run\s+)?(?:test|e2e)\b|\b(?:vitest|jest|pytest|mocha|ava|playwright|cypress)\b|\b(?:go|cargo|mvn|gradle|dotnet)\s+test\b/i;
    const matched = withText.find((item) => testCommand.test(item.text ?? ""));
    if (matched) {
      ciTests = makeCheck(
        "eng.ciTests",
        "engineering",
        "CI 中运行了测试",
        "pass",
        "medium",
        `在 ${matched.path} 中找到测试命令。`,
        null,
        [fileEvidence(facts, matched.path, "查看工作流")],
      );
    } else if (withText.length === 0) {
      ciTests = makeCheck(
        "eng.ciTests",
        "engineering",
        "CI 中运行了测试",
        "review",
        "medium",
        "发现了 CI 配置，但读取内容失败，未能确认测试步骤。",
        "手动检查工作流，确认其中包含测试命令。",
        [fileEvidence(facts, workflowPaths[0], "查看工作流")],
      );
    } else {
      ciTests = makeCheck(
        "eng.ciTests",
        "engineering",
        "CI 中运行了测试",
        "review",
        "medium",
        "CI 配置中没有找到明显的测试命令。",
        "在工作流里加一步 test，并让合并前必须通过。",
        [fileEvidence(facts, workflowPaths[0], "查看工作流")],
      );
    }
  }

  const lintPath = facts.files.find((file) => lintConfigPattern.test(file.path))?.path ?? null;
  const staticChecks = makeCheck(
    "eng.staticChecks",
    "engineering",
    "有类型检查或 lint 配置",
    lintPath ? "pass" : "review",
    "low",
    lintPath ? `发现静态检查配置：${lintPath}。` : "没有发现 tsconfig、ESLint、Ruff 等显式配置。",
    lintPath ? null : "加一个最轻的 lint 或类型检查配置，减少低级错误。",
    lintPath ? [fileEvidence(facts, lintPath)] : [repoEvidence(facts)],
  );

  const gitignoreExists = facts.files.some((file) => file.path === ".gitignore");
  const gitignore = makeCheck(
    "eng.gitignore",
    "engineering",
    "有 .gitignore",
    facts.gitignoreText?.trim() ? "pass" : "review",
    "low",
    facts.gitignoreText?.trim()
      ? `.gitignore 已配置，共 ${facts.gitignoreText.split(/\r?\n/).filter((line) => line.trim()).length} 行规则。`
      : gitignoreExists
        ? "找到 .gitignore，但读取内容失败或文件为空。"
        : "没有发现 .gitignore。",
    facts.gitignoreText?.trim() ? null : "添加 .gitignore，至少排除依赖目录、构建产物和本地环境文件。",
    gitignoreExists && facts.gitignoreText !== null
      ? [fileEvidence(facts, ".gitignore")]
      : [repoEvidence(facts)],
  );

  return [license, testsCheck, ci, ciTests, staticChecks, gitignore];
}

function historyChecks(facts: AnalysisFacts): CheckResult[] {
  const commits = facts.commits;
  const latest = commits[0];
  const count = commits.length;

  const multiple = makeCheck(
    "history.multipleCommits",
    "history",
    "不是一次性提交",
    count >= 2 ? "pass" : "issue",
    "medium",
    count >= 2
      ? `最近样本中有 ${count >= 30 ? "30+" : count} 次提交。`
      : "只看到 1 次提交，无法看出迭代过程。",
    count >= 2 ? null : "按功能或里程碑拆分提交，让仓库呈现真实的迭代过程。",
    latest ? [commitEvidence(facts, latest.sha)] : [repoEvidence(facts)],
  );

  let recentStatus: CheckStatus = "issue";
  let recentSummary = "没有可用的提交记录。";
  if (latest) {
    const days = daysSince(latest.date, facts.now);
    recentStatus = facts.repo.archived ? "issue" : days <= 180 ? "pass" : days <= 365 ? "review" : "issue";
    recentSummary = facts.repo.archived
      ? `仓库已归档；最近一次提交在 ${latest.date.slice(0, 10)}（${days} 天前）。`
      : `最近一次提交在 ${latest.date.slice(0, 10)}（${days} 天前）。`;
  }
  const recent = makeCheck(
    "history.recent",
    "history",
    "最近还在维护",
    recentStatus,
    "medium",
    recentSummary,
    recentStatus === "pass" ? null : "如果还在准备求职，把项目更新到最近半年内，并补一条新的修复或功能提交。",
    latest ? [commitEvidence(facts, latest.sha)] : [repoEvidence(facts)],
  );

  const activeDates = new Set(commits.map((commit) => commit.date.slice(0, 10)));
  const activeStatus: CheckStatus = activeDates.size >= 3 ? "pass" : activeDates.size === 2 ? "review" : "issue";
  const activeDays = makeCheck(
    "history.activeDays",
    "history",
    "提交分散在多个迭代日",
    activeStatus,
    "low",
    `最近 ${count} 次提交覆盖了 ${activeDates.size} 个不同日期。`,
    activeStatus === "pass" ? null : "按小步提交，把迭代过程留在历史里，而不是集中在一两天。",
    [commitsPageEvidence(facts)],
  );

  const readableMessages: string[] = [];
  for (const commit of commits) {
    const line = firstLine(commit.message);
    if (line.length >= 6 && !meaningfulMessagePattern.test(line)) readableMessages.push(line);
  }
  const ratio = count > 0 ? readableMessages.length / count : 0;
  const messageStatus: CheckStatus = ratio >= 0.6 ? "pass" : ratio >= 0.3 ? "review" : "issue";
  const messageSample = readableMessages[0]?.slice(0, 60);
  const messages = makeCheck(
    "history.messages",
    "history",
    "提交信息可读",
    messageStatus,
    "low",
    count > 0
      ? `最近 ${count} 条提交中，${readableMessages.length} 条有可读描述${messageSample ? `，例如「${messageSample}」` : ""}。`
      : "没有可用的提交信息。",
    messageStatus === "pass" ? null : "写清这次提交做了什么，比如「补上登录接口的错误处理」。",
    [commitsPageEvidence(facts)],
  );

  return [multiple, recent, activeDays, messages];
}

function securityChecks(facts: AnalysisFacts): CheckResult[] {
  const envFiles = facts.files.map((file) => file.path).filter(isEnvFile);
  const envCommitted = makeCheck(
    "security.envCommitted",
    "security",
    "没有提交真实环境文件",
    envFiles.length > 0 ? "issue" : "pass",
    "high",
    envFiles.length > 0
      ? `发现可能包含真实配置的环境文件：${formatList(envFiles, 2)}。`
      : "未发现 .env、.env.local 等环境文件。",
    envFiles.length > 0
      ? "删除这些文件并加入 .gitignore；如果其中曾写入真实密钥，立即撤销并轮换。"
      : null,
    envFiles.length > 0 ? [fileEvidence(facts, envFiles[0])] : [repoEvidence(facts)],
  );

  const sensitiveFiles = facts.files.map((file) => file.path).filter(isSensitiveFile);
  const sensitive = makeCheck(
    "security.sensitiveFiles",
    "security",
    "没有发现证书或凭据文件",
    sensitiveFiles.length > 0 ? "issue" : "pass",
    "high",
    sensitiveFiles.length > 0
      ? `发现疑似证书或凭据文件：${formatList(sensitiveFiles, 2)}。`
      : "未发现 .pem、.key、credentials 等敏感文件名。",
    sensitiveFiles.length > 0
      ? "从仓库移除这些文件并轮换对应凭据；不要把私钥放进版本控制。"
      : null,
    sensitiveFiles.length > 0 ? [fileEvidence(facts, sensitiveFiles[0])] : [repoEvidence(facts)],
  );

  const findings = facts.secretScan.findings;
  const highFindings = findings.filter((finding) => finding.kind === "high");
  const genericFindings = findings.filter((finding) => finding.kind === "generic");
  const scannedCount = facts.secretScan.scannedFiles.length;
  let patterns: CheckResult;
  if (highFindings.length > 0) {
    patterns = makeCheck(
      "security.secretPatterns",
      "security",
      "未发现明显密钥模式",
      "issue",
      "high",
      `在 ${formatList(Array.from(new Set(highFindings.map((item) => item.path))), 2)} 中发现疑似 ${formatList(Array.from(new Set(highFindings.map((item) => item.label))), 2)}（具体内容已隐去）。`,
      "立即撤销并轮换该密钥，清除 Git 历史中的值，再检查访问日志。",
      [fileEvidence(facts, highFindings[0].path)],
    );
  } else if (genericFindings.length > 0) {
    patterns = makeCheck(
      "security.secretPatterns",
      "security",
      "未发现明显密钥模式",
      "review",
      "medium",
      `在 ${formatList(Array.from(new Set(genericFindings.map((item) => item.path))), 2)} 中发现疑似硬编码的密钥赋值（具体内容已隐去）。`,
      "确认它是否是示例值；如果是真实密钥，立即撤销并轮换。",
      [fileEvidence(facts, genericFindings[0].path)],
    );
  } else {
    patterns = makeCheck(
      "security.secretPatterns",
      "security",
      "未发现明显密钥模式",
      "pass",
      "high",
      scannedCount > 0
        ? `在已检查的 ${scannedCount} 个文本文件中未发现明显密钥模式。`
        : "没有可扫描的文本文件。",
      null,
      [repoEvidence(facts)],
    );
  }

  const ignoredLines = (facts.gitignoreText ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#"));
  const envIgnored = ignoredLines.some((line) => /^(?:\*\*\/|\/)?\.env(?:\*|\.\*|\.local)?$/.test(line));
  const gitignorePath = ".gitignore";
  const hasGitignore = facts.files.some((file) => file.path === gitignorePath);
  const envIgnoredCheck = makeCheck(
    "security.envIgnored",
    "security",
    "环境文件已被 .gitignore 排除",
    envIgnored ? "pass" : "review",
    "medium",
    envIgnored
      ? ".gitignore 中包含排除 .env 的规则。"
      : hasGitignore
        ? ".gitignore 中没有看到排除 .env 的规则。"
        : "没有 .gitignore，无法防止下次误提交环境文件。",
    envIgnored ? null : "在 .gitignore 里加入 .env 和 .env.*，只保留 .env.example。",
    hasGitignore ? [fileEvidence(facts, gitignorePath)] : [repoEvidence(facts)],
  );

  return [envCommitted, sensitive, patterns, envIgnoredCheck];
}

export function runChecks(facts: AnalysisFacts): CheckResult[] {
  return [
    ...readmeChecks(facts),
    ...demoChecks(facts),
    ...reproducibilityChecks(facts),
    ...engineeringChecks(facts),
    ...historyChecks(facts),
    ...securityChecks(facts),
  ];
}
