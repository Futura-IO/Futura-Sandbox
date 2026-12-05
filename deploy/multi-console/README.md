# Shared console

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
