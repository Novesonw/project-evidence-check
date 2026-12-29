# 项目证据体检

面向学生开发者的 GitHub 仓库证据诊断工具。

输入一个公开 GitHub 仓库，从 6 个维度完成 25 项可解释检查：它现在能证明什么、还缺什么、先修哪几处。修完后再次扫描，可以看到新增通过项和仍然缺失的证据。每条结论都附带仓库里的出处。

**当前状态**：已上线，包含扫描、报告、复测对比、Markdown 导出、自动化测试与生产构建。约 30 个仓库的标注集与真实用户反馈仍在后续阶段；没有任何虚构的用户数据。

## 在线体验

**[打开在线 Demo](https://web-production-cb89d1cf.up.railway.app)**

首次访问可能因免费实例休眠而等待几秒。下面是线上首页与一份真实报告：

![项目证据体检首页](docs/screenshots/home.jpg)

![一份真实的体检报告](docs/screenshots/report.jpg)

## 它能做什么

- 输入公开仓库地址，读取 GitHub 元数据、README、文件树和最近 30 条提交
- 按 6 个维度、25 项规则给出 `通过 / 待确认 / 需修复`
- 每条结论都附：观察结果、修复建议、可点击的证据位置（固定到本次扫描的 commit）
- 聚合出优先修复清单；没有未经验证的总分
- 修复后重新扫描，对比通过数、问题数、新通过与退步的检查
- 只列出有仓库证据支撑的履历素材
- 可分享报告链接、导出 Markdown

## 六个维度

| 维度 | 检查数 | 看什么 |
|---|---:|---|
| README 与展示 | 5 | README、仓库简介、基础正文、安装与运行说明、截图或演示动图 |
| 在线演示 | 3 | 演示入口是否存在、扫描时是否可访问、是否使用 HTTPS |
| 可复现性 | 3 | 依赖清单、锁文件、运行或构建入口 |
| 工程完整度 | 6 | 许可证、自动测试、CI、CI 中的测试步骤、静态检查、.gitignore |
| 提交与协作 | 4 | 多次提交、近期维护、分散在多个迭代日、提交信息可读性 |
| 安全与密钥 | 4 | 提交的环境文件、证书或凭据文件、明显密钥模式、.env 是否被忽略 |

完整规则见 [docs/rules-v1.md](docs/rules-v1.md)。

## 架构

```mermaid
flowchart LR
  A[Browser] -->|POST /api/scans| B[Next.js Route Handler]
  B --> C[GitHub REST API]
  B --> D[raw.githubusercontent.com]
  B --> E[demo probe with DNS and redirect checks]
  B --> F[25 deterministic checks]
  F --> G[(SQLite scan store)]
  G --> H[Report page]
  G --> I[Markdown export]
```

一次扫描的 GitHub REST 请求：仓库元数据、README、文件树、最近 30 条提交，各 1 次。配置文件和 workflow 文本通过 raw 域名读取，并限制数量与大小。

### 关键实现

- **评分可解释**：规则返回 `pass / review / issue`，并带证据链接和修复建议；不把规则偷偷压成一个数字。
- **GitHub API 限流**：支持服务端 `GITHUB_TOKEN`；未认证时 60 次/小时，认证后 5,000 次/小时。错误会区分 404、403、限流与超时，限流时返回上游重置时间。[GitHub 文档](https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api)
- **安全扫描**：识别 `.env`、常见证书文件和常见密钥模式；发现疑似密钥时只显示位置，不回显具体值。扫描范围是 README、配置与 workflow 文本，加上最多 10 个敏感候选文本文件（总数可能略多于 10）；每个候选最多 140KB，仅做有限模式匹配。
- **Demo 链接检查**：只接受 http/https，先解析 DNS 并阻止本地、内网、链路本地与保留地址；逐跳校验重定向、限制跳转次数和超时，防止基本 SSRF。解析结果没有固定到后续连接，不能抵御 DNS rebinding。
- **可复现**：每次扫描记录仓库的 commit SHA、规则结果和时间；复测报告基于两次结果的逐项对比。
- **数据最小化**：v1 不需要账号，不采集邮箱；只存储公开仓库的扫描结果。

## 本地运行

需要 Node.js 24（已在 Windows 与 Node 24.11.1 上验证）。

```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

打开 <http://localhost:3000>。

如果当前受限环境阻止 Next.js 启动开发子进程，可以使用下面的生产构建预览；它同样完成了全部本地验证。

生产构建：

```bash
cd web
npm run build
npm start
```

### 环境变量

| 变量 | 必填 | 说明 |
|---|---|---|
| `GITHUB_TOKEN` | 否 | GitHub Token。不填也能运行，但更容易遇到 60 次/小时的未认证限流；只放在服务端环境变量，不提交到仓库。 |
| `EVIDENCE_DB_PATH` | 否 | SQLite 文件路径，默认 `./data/evidence.db`。 |

复制 `.env.example` 为 `.env.local` 后填入即可；`.env.local` 已被忽略。

## 验证

记录在 [docs/evidence.md](docs/evidence.md)：

- `npm run check`：ESLint、TypeScript、Vitest 全部通过（4 个测试文件、14 个测试）
- `npm run build`：Next.js 16.5.3 生产构建通过
- 2 个真实公开仓库完成端到端扫描（`sindresorhus/slugify`、`mermaid-js/mermaid-live-editor`）
- Railway 线上部署：健康检查与首页返回 200；最终自测报告 `d879d992c7c3` 为 24 通过 / 1 待确认 / 0 需修复
- SQLite 持久化：两次重新部署后，之前的报告仍可访问；线上自测前后结果保留复测对比
- 已验证的 API 错误路径：无效 JSON、非 GitHub 链接、不存在的仓库、不存在的报告、导出不存在的报告

尚未完成：约 30 个仓库的人工标注对照集、真实用户调研或内测、真实浏览器自动化 E2E。项目不会把这些未完成事项写成已有成果。

## 测试

```bash
cd web
npm run check
```

包含 URL 解析、规则引擎（全通过与弱仓库样本）、复测对比、Demo 提取与安全地址判断、SQLite 存取。

## 目录结构

```text
项目证据体检/
├─ README.md
├─ docs/
│  ├─ prd.md
│  ├─ rules-v1.md
│  ├─ evidence.md
│  ├─ runbook.md
│  ├─ peer-project-scan.md
│  └─ screenshots/
├─ .github/workflows/ci.yml
└─ web/                       # Next.js 应用
   ├─ src/app/                # 页面与 Route Handlers
   ├─ src/components/         # 报告与表单组件
   ├─ src/lib/                # GitHub 采集、规则引擎、存储、导出
   └─ tests/                  # Vitest
```

## 已知限制

- 当前部署在 Railway Free：0.5GB Volume 持久化 SQLite，服务闲置 5–10 分钟后休眠，首次访问可能稍慢；免费额度与平台政策可能变化。
- 规则基于可观察的仓库信号；不会判断代码质量、需求价值、功能正确性或商业可行性。
- Demo 的发现依赖仓库主页字段或 README 里的明确链接；可访问性只代表扫描时状态。
- 密钥检测是有限模式与有限文件范围，可能漏报或误报；不构成安全审计。
- 提交活跃度与提交信息只基于最近 30 条提交样本。
- 当前线上未设置 `GITHUB_TOKEN`：GitHub 未认证配额是 60 次/小时，每次扫描要 4 次 API 请求，访问集中时可能返回 429。
- 规则是启发式检查：README 中的非徽章图片都算截图候选，`tests/` 下的测试辅助文件也可能被当成测试，CI 中的字符串匹配也可能误判。
- GitHub 文件树被截断时只分析返回的部分；快照记录了 `treeTruncated`，但页面和 Markdown 导出没有展示这个警告。
- 用户验证尚未开始；当前证据来自自动测试、两个真实仓库的扫描和开发者自测。

## License

[MIT](LICENSE)
