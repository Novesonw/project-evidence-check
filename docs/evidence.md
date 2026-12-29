# 证据台账

本文件记录已经真实测得的成果。简历、README 或对外展示只能使用这里（或新补充的记录）能够追溯的事实。计划、推断、尚未完成的验证不算成果。

## 2026-12-29 本地验证记录

| 日期 | 指标 / 声明 | 结果 | 来源与测量方式 | 备注 |
|---|---|---|---|---|
| 2026-12-29 | 自动化测试 | 5 个测试文件，15 个测试全部通过 | `cd web && npm run check`（Vitest 5.1.2） | 包含 lint 与 tsc --noEmit 通过 |
| 2026-12-29 | 生产构建 | Next.js 16.5.3 build 通过 | `cd web && npm run build` | 输出动态路由与 `/icon.svg`；无构建错误 |
| 2026-12-29 | 真实公开仓库扫描 | `sindresorhus/slugify`：18 通过 / 5 待确认 / 2 需修复（共 25） | `POST /api/scans`，报告 id `803b61eeebdc` | commit `99b35c2b0d6ccfad2b96ba9ce6997c6365b9a4b7`；API 响应耗时约 1.37 秒 |
| 2026-12-29 | 真实公开仓库扫描 | `mermaid-js/mermaid-live-editor`：22 通过 / 1 待确认 / 2 需修复（共 25） | `POST /api/scans`，报告 id `1ccb6f1fde70` | commit `c9ace07fccfa9ee37b1047febd21b45191479a5f`；Demo `https://mermaid.live/` 扫描时 HTTP 206；API 响应耗时约 2.18 秒 |
| 2026-12-29 | 错误路径 | 无效 JSON → 400；非 GitHub 链接 → 400；不存在的仓库 → 404；不存在的报告页/导出 → 404 | 对生产模式 `next start` 的 HTTP 请求 | 响应为受控 JSON，不是堆栈 |
| 2026-12-29 | 密钥扫描范围 | 两个真实仓库分别扫描 11 / 15 个文本文件 | 报告的 `snapshot.filesScannedForSecrets` | 仅有限文件与常见模式，不代表完整安全审计 |
| 2026-12-29 | 复测对比 | 对比逻辑有单元测试；开发期间通过 API 真实复测过一次并得到 `passDelta` / `newlyPassed`；线上自测复测见下表 | 测试 `tests/checks.test.ts` | 线上同一仓库的 4 次扫描保留了前后关系 |

## 2026-12-29 上线与生产验证

| 日期 | 指标 / 声明 | 结果 | 来源与测量方式 | 备注 |
|---|---|---|---|---|
| 2026-12-29 | 线上部署 | `https://web-production-cb89d1cf.up.railway.app`；`GET /api/health` 返回 200，首页返回 200 | Railway 首次部署 `f2613dd2-bbd9-416e-ad41-4a3d2c2c11e9` 在部署完成时为 SUCCESS（后被新部署替换为 REMOVED）；实际 HTTP 请求 | Railway Railpack，根目录 `/web`，Node 24 |
| 2026-12-29 | 线上报告与导出 | 报告页 200；Markdown 导出 200，最终自测导出 6100 字节 | 对生产地址 `GET /reports/d879d992c7c3`、`GET /api/scans/d879d992c7c3/export` | 真实请求，不是静态示例 |
| 2026-12-29 | 自己仓库的真实修复复测 | `Novesonw/project-evidence-check`：`18 通过 / 5 待确认 / 2 需修复` → `21 / 3 / 1` → `24 / 1 / 0` | 生产 `POST /api/scans`，报告 id 依次为 `9e945585a142`、`75ab5c53e5bb`、`d879d992c7c3`；对应提交 `cba1cd4`、`f55129a`、`f34bb9c` | 修改包括在线 Demo 链接、真实截图、嵌套 `package.json` 识别、根 `.gitignore`；最后 1 项待确认是“提交分散在多个迭代日”，不伪造时间线 |
| 2026-12-29 | 线上种子报告 | `mermaid-js/mermaid-live-editor`：22 通过 / 1 待确认 / 2 需修复 | 生产 `POST /api/scans`，报告 id `72b8e759cb06`，commit `62b0086` | 作为首页“最近报告”的公开样本；与本地种子扫描计数一致 |
| 2026-12-29 | 切换 Railway Free 并重新部署 | API 返回 `plan=FREE`、`isTrialing=false`，`sleepApplication=true`；切换后两次部署均成功，旧报告仍返回 200 | Railway GraphQL/CLI；部署 `4a91963e-815e-4caf-9da7-dfe94e4d7bd2`（9953f0d）与 `1dd8aa44-af52-491b-b390-6ca875f71c39`（1902148）均为 SUCCESS；生产 HTTP 请求 | 当前部署为 `1902148`；套餐切换没有丢失 SQLite 数据 |
| 2026-12-29 | 审计修复后的生产复测 | `Novesonw/project-evidence-check` 报告 `f868756a2e22`：24 通过 / 1 待确认 / 0 需修复；使用小写 owner 的输入也能接上上次报告 | 生产 `POST /api/scans`（URL 使用 `github.com/novesonw/...`）；`npm run check` 5 个测试文件、15 个测试通过 | 新增私有仓库拒绝守卫的单元测试；health 现在检查数据库；配置/workflow 文本增加大小上限 |
| 2026-12-29 | Free 空闲后首请求观察 | 约 10 分 32 秒无生产请求后，`GET /api/health` 返回 200，耗时 970ms；随后两次为 292ms、290ms | 本机对生产 URL 计时；部署环境 `sleepApplication=true` | 符合休眠后唤醒的现象，但没有直接读到 SLEEPING 状态，不当作严格冷启动基准 |
| 2026-12-29 | SQLite 持久化 | 连续重新部署后，旧报告 `9e945585a142`、`75ab5c53e5bb` 仍返回 200 | 部署记录 `934bdf8e-f430-4cf2-9a7e-765790c2adba`（f55129a）、`8b43971f-538f-4465-a7a6-9be1b16c9159`（f34bb9c）与 `7abe502f-ff17-452a-8852-dd42a8ef18fd`（b903a18）在部署时均为 SUCCESS，随后被新部署替换；生产 `GET /reports/[id]` | Railway Volume `web-volume` 500MB 挂载在 `/data`，`EVIDENCE_DB_PATH=/data/evidence.db` |
| 2026-12-29 | 线上界面截图 | 首页与最终报告各一张 1440×1000 JPEG，用于 README | 通过 Microlink 对生产 URL 截图，源文件保存后只做了缩放/转码 | 是真实线上页面渲染；不是真实浏览器自动化 E2E |
| 2026-12-29 | GitHub 仓库展示信息 | `homepage` 设为线上地址，topics 设为 `developer-tools`、`github-api`、`nextjs`、`portfolio`、`sqlite`、`student-project`、`typescript` | GitHub REST API 返回 200 | README 里同时有带 `Demo` 标签的 Markdown 链接 |

## 明确未完成（不能当作成果使用）

- **真实用户访谈 / 内测：0 人**。没有做过，也不在简历或 README 里写成做过。
- **约 30 个公开仓库的人工标注对照集**：尚未完成。目前有 2 个真实仓库的本地种子扫描、`mermaid-js/mermaid-live-editor` 的 1 次线上种子扫描、自己仓库的 4 次线上自测，以及合成样本测试。
- **外部反馈、留存、真实使用量**：没有。
- **真实浏览器自动化 E2E**：未完成。已验证生产服务的 HTTP 路径、构建和线上截图；没有真正的浏览器自动化 E2E 记录。
- **任何面试/录用影响**：没有证据，不写这类宣称。

## 接下来怎么记

| 日期 | 要证明的声明/指标 | 数值/事实 | 数据来源或链接 | 测量方法 | 复核人 |
|---|---|---|---|---|---|
|  |  |  |  |  |  |

提交简历前逐条问：来源是什么？样本有多少？具体测量方法？能拿出原始记录吗？答案不完整就不写数字。
