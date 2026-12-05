# Shared console

## Futura-IO 工程设计

1. **入口。** 香港 4 核服务器托管一份前端。用户访问 `sandbox.futura-io.com`，选择 Spark 或 Lynxon。
2. **调度。** Spark 的 Gateway 和唯一沙箱节点都在 `spark-d93a`。Lynxon 的 Gateway 和镜像仓库在 `dgx-lynxon1`，沙箱可运行在 `dgx-lynxon1` 或 `dgx-lynxon2`。
3. **隔离。** URL 路径决定请求发往哪个 Gateway。两个集群各自管理节点、沙箱、API token 和登录会话，可在两个标签页同时操作。
4. **架构。** 安装脚本和基础镜像按 x86_64 或 ARM64 选择运行时。两台 Lynxon 均已验证 ARM64 沙箱创建和命令执行。
5. **开发流程。** 从 `main` 创建 `feat/` 或 `fix/` 分支，测试通过后用 PR 合并，保留分支和提交历史。

## Deployment

Build the console once and serve the same static assets for both fleets.
The root and `/console/` open the cluster chooser. A tab under
`/c/spark/console/` or `/c/lynxon/console/` always calls that fleet.
Each Gateway still authenticates its own users. The proxy scopes and renames
the session cookie, including on logout. Use trusted Gateways on the shared origin.

1. Run `pnpm install --frozen-lockfile` and `pnpm --filter @dormice/console... build`.
2. Copy `packages/console/dist`, this Caddyfile and `clusters.html` to the frontend host.
3. Set `CONSOLE_DIST` to the absolute dist directory and `CONSOLE_PORTAL` to the
   directory containing the chooser. Set `SPARK_GATEWAY` and `LYNXON_GATEWAY`
   to distinct, private Gateway upstreams, for example local SSH forwards.
4. Run `caddy validate --config Caddyfile`, then `caddy run --config Caddyfile`
   under a service manager with the same environment. Point your HTTPS reverse
   proxy at `127.0.0.1:23678` (or configure `CONSOLE_PORT`). Preserve streaming,
   request bodies, and the Set-Cookie headers.

Unprefixed SDK requests continue to use Spark. For new integrations use
the endpoint shown in the selected console. Existing standalone installations
continue to serve their console at `/console/`.
