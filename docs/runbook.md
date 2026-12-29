# Runbook

这份文档写给之后的维护者（大概率还是我们）。

## 本地运行

```bash
cd web
npm install
cp .env.example .env.local
npm run dev
```

打开 <http://localhost:3000>。`GITHUB_TOKEN` 不是必填，但没有时更容易遇到 GitHub API 的 60 次/小时未认证限流。

生产构建与预览：

```bash
cd web
npm run build
npm start
```

验证：

```bash
cd web
npm run check
```

健康检查：`GET /api/health`。它会读取一次 SQLite；数据库不可用时返回 503。

## 当前线上部署（2026-12-29）

- **地址**：<https://web-production-cb89d1cf.up.railway.app>
- **平台**：Railway；项目 `project-evidence-check`，环境 `production`，服务 `web`，区域 `iad`
- **来源与部署**：服务已连接 GitHub `Novesonw/project-evidence-check` 的 `main` 分支；Railpack 构建，根目录 `/web`，Node 24（`.nvmrc`）。实测 push 到 `main` 未自动触发新部署，更新后用 `railway service redeploy --from-source` 或在 Railway 面板手动部署
- **持久化**：Volume `web-volume`（0.5GB）挂载到 `/data`；`EVIDENCE_DB_PATH=/data/evidence.db`
- **环境变量**：`EVIDENCE_DB_PATH=/data/evidence.db`、`NEXT_TELEMETRY_DISABLED=1`；`GITHUB_TOKEN` 尚未设置
- **套餐与成本**：workspace 已于 2026-12-29 从 Trial 切到 Free（API 返回 `plan=FREE`、`isTrialing=false`）；`sleepApplication=true`
- **运行特性**：Free 方案空闲 5–10 分钟后休眠，下一次访问会自动唤醒，首次打开可能慢几秒

## 数据

- 默认 SQLite 路径：`web/data/evidence.db`；由 `EVIDENCE_DB_PATH` 覆盖。
- 表 `scans` 保存：id、仓库全名、仓库链接、描述、扫描时间、commit SHA、通过/待确认/需修复计数、previous_id、完整报告 JSON。
- 首次启动自动建表；空库可以直接从零开始。
- 重置本地演示数据：停止服务，删除 `web/data/evidence.db*`，再启动。
- 备份：停止写入后复制 `evidence.db`（以及同目录的 `-wal`/`-shm` 文件）到私有位置；恢复时替换回去。不要把含数据的备份提交到公开仓库。

## 环境变量

| 变量 | 说明 |
|---|---|
| `GITHUB_TOKEN` | 可选。服务端 GitHub Token，用于提高 API 限额；只放在部署平台的环境变量/密钥里。 |
| `EVIDENCE_DB_PATH` | 可选。SQLite 路径，默认 `./data/evidence.db`。 |

## 部署清单

1. 选择能运行 Node.js 24 且有持久磁盘的托管环境；或在部署前把存储层替换为远程数据库。
2. 设置 `GITHUB_TOKEN` 与 `EVIDENCE_DB_PATH=/data/evidence.db`（路径按平台持久卷调整）。
3. 构建：`npm ci && npm run build`；启动：`npm start`。
4. 部署后走一遍：`/api/health` → 首页体检一个仓库 → 打开报告 → 导出 Markdown → 重新扫描 → 查看对比。
5. 把真实可访问地址写进 README 与 [evidence.md](evidence.md)。

注意：当前线上环境已用 Railway 持久卷保存 SQLite 数据；本地运行仍写 `web/data/evidence.db`。如果以后迁移到无持久磁盘的 Serverless 平台，需要先改为远程数据库或挂载持久卷。

## 安全

- `.env.local`、`data/` 已忽略；不要把 Token 写入代码、日志或报告。
- 疑似密钥只记录路径与类型，不回显值；发现真实泄露时先撤销/轮换，再清历史。
- Demo 探测已限制公网地址；如改探测逻辑，保留 SSRF 单元测试。
- 生产环境建议配置服务端限流（当前路由带简单的进程内限流，Serverless 下不是全局的）。
- Dependabot alerts 与 secret scanning/push protection 应在 GitHub 仓库设置中开启（以当前计划可用为准）。

## 周期性维护

| 频率 | 时间盒 | 检查 |
|---|---|---|
| 每次发布 | 按需 | CI 通过；更新 CHANGELOG；有数据库变更先备份；部署后冒烟一次；打 tag。 |
| 每周 | 10–15 分钟 | 打开线上 Demo 扫一个仓库；看错误日志/失败类型/GitHub API 配额；处理新 Issue。 |
| 每月 | 30–60 分钟 | 审查合并 Dependabot PR（先过 CI）；核对 Token 有效期与权限；检查 README 链接、截图、Demo；检查免费额度与成本；核对备份是否存在；把当月真实数字记入证据台账。 |
| 每季度 | 1–2 小时 | 较大依赖升级 + 用样本回归；如有 API/页面变化更新规则；下线无用功能；复核隐私与安全；决定是否进入维护模式。 |
| 投递/面试前 | 20–30 分钟 | 无痕浏览器走主流程；手机检查；逐个点开 Demo、README、导出和简历中的链接；核对数字与最近证据台账。 |

事件处理：

- **严重依赖漏洞或密钥泄漏告警**：先撤销/轮换、必要时临时下线，再修复；目标 48 小时内完成评估和处置，并记录事故。
- **GitHub API 变更 / 限流**：查官方状态与文档；启用缓存/降低扫描范围；页面提示维护状态，不白屏。
- **Demo 挂了**：先看托管平台状态，再回滚到上一稳定版本；记录事件，并同步 README。
- **Token 快到期**：提前轮换；更新环境变量；旧 Token 立即失效。

## 维护模式与归档

- 计划覆盖上线后一个求职季（约 3 个月）；之后每月复盘。
- 当维护耗时持续超过每月 2 小时、平台变化导致成本过高，或你进入考试/求职忙碌期时，可以进入维护模式。
- 维护模式：README 顶部标明状态、最后验证日期、已知限制；只修安全问题；Demo 可保留或替换为演示视频。
- 归档前：确认无未处理高危依赖、无有效 Token、无死链。归档后 Dependabot 不再扫描该仓库（据 GitHub 文档），后续不要继续在简历中把项目描述成活跃项目。

## Windows / 沙箱下的构建注意

如果重跑 `npm run build` 时出现删除 `.next\node_modules\better-sqlite3-...` 的 EPERM，先停止服务，把 `.next` 整个删掉后再构建。`next.config.ts` 中的 `workerThreads: true` 与 `useTypeScriptCli: false` 是为了让类型检查和构建在不能 fork 子进程的受限环境中也能运行。
