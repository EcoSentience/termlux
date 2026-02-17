# Contributing to termlux

## Development Workflow

1. Create a feature or fix branch from `main`.
2. Make focused commits.
3. Run local checks before opening a PR.
4. Open a PR with a clear summary and test notes.

## Branch Naming

- `feature/<short-topic>`
- `fix/<short-topic>`
- `chore/<short-topic>`

## Local Checks

```bash
npm run check
npm run build
npm run scan:privacy
npm audit --omit=dev --audit-level=moderate
```

## Security Expectations

- Do not commit secrets, tokens, or private infrastructure details.
- Keep new features secure-by-default.
- Prefer read-only behavior when integrating sensitive operations.
- If you find a security issue, follow `SECURITY.md`.

## Pull Request Notes

Please include:

- What changed
- Why it changed
- Any security/privacy impact
- How it was tested
