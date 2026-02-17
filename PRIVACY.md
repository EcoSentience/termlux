# Privacy Notes

## Telemetry

`termlux` does not include analytics or telemetry by default.

## Local Storage

`termlux` stores the following in browser storage:

- `gateway_url`
- `gateway_mode`
- `gateway_remember_token`
- `gateway_token` (only when Remember Token is enabled)
- `openclaw_device_identity` (device keypair for gateway handshake)
- `font-scale`
- file tool settings

## Network Behavior

`termlux` sends requests only to:

- Your configured gateway URL in Direct mode, or
- Same-origin `/gateway` in Proxy mode

In development, optional `/api/git-status` is local-only and disabled unless enabled.

## What termlux Does Not Do

- No third-party analytics endpoints
- No automatic cloud sync
- No background upload pipeline

## Operator Responsibility

- Run on trusted devices.
- Keep gateway authorization configured server-side.
- Use TLS and access controls where appropriate for your environment.
