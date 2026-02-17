# Security Policy

## Security Scope

`termlux` is designed for local/operator workflows on trusted machines and trusted local networks.

It is **not** a zero-trust multi-tenant control plane.

## Threat Model (Supported)

- Protect against accidental secret exposure in repository source
- Avoid unsafe default persistence of bearer tokens
- Avoid obvious browser-rendered injection vectors in assistant markdown
- Avoid unnecessary state-changing local endpoints in development UI

## Out of Scope / Limitations

- Compromised browser, browser extension, or local OS
- Compromised gateway host
- Malicious reverse proxy or TLS interception
- Fine-grained authorization enforcement (must be handled by gateway)

## Safe Defaults

- Token persistence is opt-in (session-only by default)
- File access is read-only in v1
- Git integration is status-only and disabled by default

## Reporting a Vulnerability

Please report security issues privately before public disclosure.

Preferred channel: open a private security advisory or contact the repository owner directly.

Include:

- Affected version/commit
- Reproduction steps
- Impact and suggested mitigation
