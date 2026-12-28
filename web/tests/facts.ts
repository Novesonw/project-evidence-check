import type { AnalysisFacts } from "../src/lib/types";

const goodReadme = `# Campus Tools

这是一个帮大学生把课程项目整理成清晰证据的轻量工具。它会读取公开仓库，检查文档、演示、测试与安全配置，并给出可以按顺序修复的清单。项目面向正在准备实习与秋招的软件工程学生，重点是把“做过”变成可以核验的事实，而不是堆砌技术名词。

## 为什么做

很多课程项目明明有完整的功能，却因为 README 不清楚、没有在线演示、测试和提交记录零散，最后在简历上只剩一句“使用了某某技术”。这个项目把展示问题拆成六类可检查的信号，并为每一条结论附上仓库里的原始位置，让你知道先改哪里、改完是否真的变好。

## 功能

- 读取公开仓库并生成体检报告
- 每条结论附带证据链接和修复建议
- 支持修复前后再次扫描并对比变化
- 不执行仓库代码，也不修改用户仓库

## 快速开始

\`\`\`bash
npm install
npm run dev
\`\`\`

打开本地页面，然后粘贴一个 GitHub 仓库地址。第一次扫描需要读取仓库元数据、README、文件树和最近提交。

## 截图

![首页截图](./docs/home.png)

## License

MIT
`;

export function goodFacts(now = new Date("2026-12-29T00:00:00.000Z")): AnalysisFacts {
  return {
    repo: {
      owner: "demo",
      name: "campus-tools",
      fullName: "demo/campus-tools",
      htmlUrl: "https://github.com/demo/campus-tools",
      description: "把课程项目整理成可核验的求职证据",
      homepage: "https://campus-tools.vercel.app",
      topics: ["nextjs", "education"],
      language: "TypeScript",
      stars: 27,
      forks: 3,
      licenseName: "MIT",
      defaultBranch: "main",
      archived: false,
      fork: false,
      sizeKb: 512,
      createdAt: "2026-09-01T00:00:00.000Z",
      pushedAt: "2026-12-20T00:00:00.000Z",
      openIssues: 2,
    },
    readme: { path: "README.md", text: goodReadme, size: goodReadme.length },
    files: [
      { path: "README.md", size: goodReadme.length },
      { path: "package.json", size: 600 },
      { path: "pnpm-lock.yaml", size: 5000 },
      { path: "tsconfig.json", size: 420 },
      { path: "eslint.config.mjs", size: 180 },
      { path: ".gitignore", size: 90 },
      { path: ".env.example", size: 80 },
      { path: ".github/workflows/ci.yml", size: 260 },
      { path: "LICENSE", size: 1070 },
      { path: "src/app.ts", size: 1200 },
      { path: "tests/app.test.ts", size: 900 },
    ].map((file) => file),
    treeTruncated: false,
    commits: [
      {
        sha: "aaaaaaa1111111111111111111111111111111111",
        message: "补上在线演示入口与修复后复测对比",
        date: "2026-12-20T10:00:00.000Z",
        author: "demo",
      },
      {
        sha: "bbbbbbb2222222222222222222222222222222222",
        message: "增加 README 检查规则与单元测试",
        date: "2026-12-10T10:00:00.000Z",
        author: "demo",
      },
      {
        sha: "ccccccc3333333333333333333333333333333333",
        message: "初始化项目结构与 CI 配置",
        date: "2026-11-28T10:00:00.000Z",
        author: "demo",
      },
    ],
    commitSha: "aaaaaaa1111111111111111111111111111111111",
    demo: {
      url: "https://campus-tools.vercel.app",
      source: "homepage",
      status: "ok",
      httpStatus: 200,
      finalUrl: "https://campus-tools.vercel.app/",
      note: null,
    },
    gitignoreText: "node_modules\n.env\n.env.*\n!.env.example\n",
    packageScripts: ["build", "dev", "start", "test"],
    workflows: [
      {
        path: ".github/workflows/ci.yml",
        text: "name: CI\non: push\njobs:\n  verify:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - run: npm test\n",
      },
    ],
    secretScan: {
      scannedFiles: ["README.md", "package.json", "src/app.ts"],
      findings: [],
    },
    scannedAt: now.toISOString(),
    now,
  };
}

export function weakFacts(now = new Date("2026-12-29T00:00:00.000Z")): AnalysisFacts {
  return {
    repo: {
      owner: "demo",
      name: "weekend-lab",
      fullName: "demo/weekend-lab",
      htmlUrl: "https://github.com/demo/weekend-lab",
      description: null,
      homepage: null,
      topics: [],
      language: "JavaScript",
      stars: 1,
      forks: 0,
      licenseName: null,
      defaultBranch: "master",
      archived: false,
      fork: false,
      sizeKb: 12,
      createdAt: "2026-12-20T00:00:00.000Z",
      pushedAt: "2026-12-20T00:00:00.000Z",
      openIssues: 0,
    },
    readme: null,
    files: [{ path: "src/index.js", size: 500 }],
    treeTruncated: false,
    commits: [
      {
        sha: "ddddddd4444444444444444444444444444444444",
        message: "init",
        date: "2026-12-20T10:00:00.000Z",
        author: "demo",
      },
    ],
    commitSha: "ddddddd4444444444444444444444444444444444",
    demo: null,
    gitignoreText: null,
    packageScripts: [],
    workflows: [],
    secretScan: {
      scannedFiles: ["src/index.js"],
      findings: [{ path: "src/index.js", kind: "high", label: "AWS access key" }],
    },
    scannedAt: now.toISOString(),
    now,
  };
}
