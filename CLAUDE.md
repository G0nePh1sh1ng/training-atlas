# Project guide

## Product direction

An explorable analyst view of training history, with muscle heatmaps, identity bands, e1RM trends, plateau markers, and filters. This repository is a documentation scaffold; do not implement product features until explicitly requested.

## Stack and commands

- Next.js App Router, React, strict TypeScript, Tailwind CSS, pnpm
- Run pnpm dev, pnpm lint, pnpm typecheck, pnpm test, and pnpm build`r

## Privacy and quality

- Never commit .env*, keys, or tokens.
- Do not invent OAuth endpoints, scopes, or rate limits.
- Keep Hevy data access minimized and transparent.
- Preserve demo mode; do not implement writes without explicit approval in the concept scope.

