# 规则说明 v1

共 6 个维度、25 项规则。每条规则都返回 `pass / review / issue` 之一，并有证据入口。规则是启发式检查，不是招聘方的官方标准。

## 01 README 与展示（5）

| ID | 检查 | 判定 |
|---|---|---|
| `readme.exists` | README 能打开 | 仓库有 README → 通过；否则需修复 |
| `readme.description` | 仓库有一句话简介 | GitHub 仓库 description 非空 → 通过；否则需修复 |
| `readme.substance` | README 有基本正文说明 | 去掉代码、图片与标记后：≥300 字符通过；80–299 待确认；<80 需修复 |
| `readme.quickstart` | 写清安装与运行 | 找到安装/运行/使用类标题且有代码块 → 通过；只有其一 → 待确认；都没有 → 需修复 |
| `readme.visual` | 有截图或演示动图 | README 内存在非徽章图片/GIF → 通过；否则需修复 |

## 02 在线演示（3）

| ID | 检查 | 判定 |
|---|---|---|
| `demo.found` | 能找到在线演示入口 | 仓库 homepage（公网、非 GitHub 站内链接）或 README 中带 demo/live/演示/在线体验等语义的链接 → 通过；否则需修复 |
| `demo.reachable` | 扫描时可以打开 | 探测到 2xx/3xx → 通过；401/403/405/406/429/451、内网地址或拦截 → 待确认；404/域名不可用/超时/5xx → 需修复；没有链接 → 待确认 |
| `demo.https` | 使用 HTTPS | https → 通过；http 或没有链接 → 待确认 |

Demo 探测是带 SSRF 防护的 `GET`：只允许 http/https，解析 DNS 并拒绝本地、内网、链路本地、组播与保留地址，最多跟随 3 次重定向（共 4 次请求），限制 6 秒超时和 2KB Range，不携带凭据。

## 03 可复现性（3）

| ID | 检查 | 判定 |
|---|---|---|
| `repro.manifest` | 有依赖清单 | 存在常见 manifest（package.json、requirements.txt、pyproject.toml、go.mod、Cargo.toml、pom.xml、Gemfile 等）→ 通过；否则需修复 |
| `repro.lockfile` | 提交了锁文件 | 发现 lockfile（pnpm-lock、package-lock、yarn.lock、uv.lock、poetry.lock、go.sum、Cargo.lock 等）→ 通过；否则待确认 |
| `repro.scripts` | 有一键运行或构建入口 | package.json 含 dev/start/build/test/serve/preview/e2e 之一，或有 Makefile / justfile / Taskfile / Dockerfile / compose → 通过；否则待确认 |

## 04 工程完整度（6）

| ID | 检查 | 判定 |
|---|---|---|
| `eng.license` | 仓库有许可证 | GitHub 识别到 license 字段或存在 LICENSE/COPYING 文件 → 通过；否则需修复 |
| `eng.tests` | 包含自动测试 | 存在测试目录（tests/test/__tests__/spec/e2e 等）或测试文件名（*.test.*、*.spec.*、test_*.py、test.js、*_test.go 等）→ 通过；否则需修复 |
| `eng.ci` | 配置了 CI | `.github/workflows/*.yml|yaml`、`.gitlab-ci.yml`、`.travis.yml`、Azure Pipelines、Jenkinsfile、CircleCI、Bitbucket Pipelines 之一 → 通过；否则需修复 |
| `eng.ciTests` | CI 中运行测试 | workflow/CI 文本中出现 npm/pnpm/yarn test、vitest/jest/pytest、go test、cargo test 等 → 通过；CI 存在但没找到测试步骤或读取失败 → 待确认；没有 CI → 待确认 |
| `eng.staticChecks` | 有类型或 lint 配置 | tsconfig、ESLint、Biome、Ruff、mypy、pyright、flake8 等显式配置 → 通过；否则待确认 |
| `eng.gitignore` | 有 .gitignore | 存在且非空 → 通过；缺失或读取失败 → 待确认 |

## 05 提交与协作（4）

| ID | 检查 | 判定 |
|---|---|---|
| `history.multipleCommits` | 不是一次性提交 | 最近样本至少 2 次提交 → 通过；只有 1 次 → 需修复 |
| `history.recent` | 最近还在维护 | 最近提交 ≤180 天 → 通过；181–365 天 → 待确认；>365 天、已归档或无提交 → 需修复（以扫描时间为基准） |
| `history.activeDays` | 迭代分散在多日 | 最近 30 条提交覆盖 ≥3 个日期 → 通过；2 个 → 待确认；≤1 个 → 需修复 |
| `history.messages` | 提交信息可读 | 首行 ≥6 字符且不是 init/update/fix 等泛词的提交占比：≥60% 通过；30–59% 待确认；<30% 或没有可读信息 → 需修复 |

## 06 安全与密钥（4）

| ID | 检查 | 判定 |
|---|---|---|
| `security.envCommitted` | 没有提交真实环境文件 | 仓库存在 `.env`、`.env.local` 等非模板环境文件 → 需修复；否则通过 |
| `security.sensitiveFiles` | 没有证书或凭据文件 | 没发现 `id_rsa`、`id_ed25519`、`credentials.*`、`service-account*.json`、`*.pem`、`*.key`、`*.p12`、`*.pfx`、`*.jks` 等 → 通过；发现 → 需修复 |
| `security.secretPatterns` | 未发现明显密钥模式 | 在 README、配置与 workflow 文本，以及最多 10 个敏感候选文本文件（总数可能略多于 10）中匹配高置信模式（GitHub token、OpenAI-style key、AWS access key、Google API key、Slack token、Stripe live key、私钥块）→ 发现则需修复；只有通用赋值启发式命中 → 待确认；否则通过 |
| `security.envIgnored` | 环境文件被 .gitignore 排除 | `.gitignore` 含 `.env`、`.env*` 或 `.env.*` 规则 → 通过；否则待确认 |

## 整体摘要

- 只统计通过/待确认/需修复，不用加权总分。
- 优先级按：状态（需修复 > 待确认）→ 严重度（高 > 中 > 低）→ 规则原始顺序。
- 履历素材只在对应检查通过时出现，例如可访问的 Demo、测试数量、CI 运行测试、许可证、依赖清单与锁文件。
- 限制只在 README、PRD 和维护文档中说明，不出现在报告页：不执行代码、不验证功能、Demo 只代表扫描时状态、密钥扫描覆盖有限、提交分析只基于最近 30 条。
