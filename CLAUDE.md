# Project guide

Training Atlas lets someone drag through their Hevy history. Read `docs/SPEC.md` for the rules and `README.md` for setup.

## Stack and commands

- Next.js App Router, React, strict TypeScript, pnpm
- `pnpm dev`, `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build`

## Rules

- Never commit `.env*` files, keys or tokens.
- Keep the app read-only toward Hevy, and store no training data on the server.
- Do not guess OAuth details, scopes or rate limits. Check Hevy's developer pages.
- Keep the sample athletes working without any settings. They must stay labeled as fictional.
- When a rule in `src/lib/atlas` changes, update the "How it works" page and `docs/SPEC.md`.
