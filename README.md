# termlux

A Terminal Luxe console for OpenClaw agents.

`termlux` is a local-first web UI for chatting with your OpenClaw gateway, viewing sessions, checking cron activity, browsing files (read-only in v1), and monitoring local git status in development.

## Features

- Local-first OpenClaw chat and session UI
- Cron job visibility from `cron.list`
- Read-only file browser powered by gateway tools
- Direct gateway mode or optional same-origin `/gateway` proxy mode
- Session-only token storage by default (opt-in persistence)
- Optional dev git status indicator (disabled by default)
- No analytics or telemetry

## Quick Start

### 1) Install

```bash
npm install
```

### 2) Run

```bash
npm run dev
```

Open the app at the URL shown by Vite.

### 3) Configure in Settings

- Choose `Direct URL` or `Proxy /gateway`
- Enter gateway bearer token
- For `Direct URL`, set your gateway URL (for example: `http://your-host:18789`)
- Click `Test & Save`

## Connection Modes

### Direct URL mode (default)

Browser connects directly to your configured gateway URL for HTTP and WebSocket traffic.

### Proxy mode (`/gateway`)

Browser connects to same-origin `/gateway`, and your local dev/proxy stack forwards to the gateway.

In development, Vite proxy target is controlled by:

```bash
TERMLUX_GATEWAY_PROXY_TARGET=http://localhost:18790
```

## Reverse Proxy Hardening Example

If you run Proxy mode, keep your gateway bound to loopback where possible and expose only the UI/proxy surface you need.

Example Caddy snippet:

```caddyfile
:8080 {
	encode zstd gzip

	header {
		X-Content-Type-Options "nosniff"
		X-Frame-Options "DENY"
		Referrer-Policy "no-referrer"
		Content-Security-Policy "default-src 'self'; connect-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self';"
	}

	@gateway path /gateway*
	reverse_proxy @gateway 127.0.0.1:18789

	handle {
		root * /path/to/termlux/build
		try_files {path} /index.html
		file_server
	}
}
```

## Development Flags

- `TERMLUX_GATEWAY_PROXY_TARGET`: target for `/gateway` proxy in dev
- `TERMLUX_ENABLE_GIT_STATUS=1`: enables read-only `/api/git-status` endpoint and UI badge

## File Browser (v1)

The file view is intentionally read-only in this release.

You can configure tool/action names in Settings > `File Tools (Advanced)`:

- Tool name (default: `files`)
- List action (default: `list`)
- Read action (default: `read`)

## Security and Privacy

- See `SECURITY.md` for threat model and limitations.
- See `PRIVACY.md` for local data storage and network behavior.

## Local Checks

```bash
npm run check
npm run build
npm run scan:privacy
npm audit --omit=dev --audit-level=moderate
```

## License

MIT (`LICENSE`)
