# Training Atlas

Drag through your training history and watch it move. Training Atlas draws a Hevy log as a body map, a muscle grid, rep-range bands and estimated-max lines that all share one timeline, so you can see what you were training when a lift moved or got stuck.

Built for the Hevy Labs competition, Data Visualization category. An independent project, not made or endorsed by Hevy.

![The atlas on a sample athlete](docs/screenshots/atlas.png)

## What it shows

- **Body map**: weekly sets per muscle over the four weeks before the date you pick, or how that compares with your own average.
- **Muscle grid**: every week of training, one row per muscle.
- **Training identity**: the share of sets at 1 to 5, 6 to 12 and 13 or more reps.
- **Lifts**: estimated max over time, with plateaus marked.
- **Plateau table**: every plateau, what the training looked like, and what was different before it broke.
- **Blocks**: phases found in the log itself, from breaks and lasting changes in rep ranges or volume.

Filter by block, muscle or exercise. Download the weekly numbers as CSV. The rules behind each number are on the in-app "How it works" page.

## Run it

Needs Node 24 and pnpm.

```sh
pnpm install
pnpm dev
```

Without any settings the app runs on fictional sample athletes. No Hevy account is needed.

## Connect real Hevy accounts

1. Create an integration in the [Hevy developer portal](https://developers.hevy.com).
2. Set its redirect URL to `<APP_URL>/api/hevy/callback`.
3. Give it the scopes `read-workout`, `read-exercise` and `read-profile`. The app never writes to Hevy.
4. Copy `.env.example` to `.env.local` and fill it in:

| Setting                                | Value                                                 |
| -------------------------------------- | ----------------------------------------------------- |
| `DEMO_MODE`                            | `false`                                               |
| `APP_URL`                              | The app's origin, such as `https://atlas.example.com` |
| `HEVY_CLIENT_ID`, `HEVY_CLIENT_SECRET` | From the developer portal                             |
| `SESSION_ENCRYPTION_KEY`               | 32 random bytes in base64                             |
| `CONTACT_EMAIL`                        | Optional. Shown on the privacy page                   |

This prints a session key:

```sh
node -p "crypto.randomBytes(32).toString('base64')"
```

The sample athletes stay available after you connect.

## How it is built

Next.js App Router, React and strict TypeScript. The charts are hand-written SVG and canvas, with no chart library.

- `src/lib/atlas`: the analysis, as plain functions with tests. It runs in the browser.
- `src/lib/hevy`: sign-in, the encrypted session cookie and the Hevy API client. It runs on the server.
- `src/components/atlas`: the atlas itself.

There is no database. The server passes workouts from Hevy to the browser and stores none of them.

## Checks

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```
