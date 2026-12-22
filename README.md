# Rewind

Your lifting year, on one plate. Rewind turns a Hevy training log into a short
film of the year, a timeline of every personal record, and cards worth sharing.

Hevy Labs entry, Data visualization category. An independent project: no Hevy
logos or brand assets are included.

![The landing page, with a sample year drawn as a weight plate](docs/screenshots/landing.png)

## What it does

- **The plate.** One spoke per day. Length is working sets, color is push, pull or
  legs, and a dot on the rim is a personal record. Breaks and skipped muscle groups
  show up at a glance.
- **The story** (`/rewind`). Up to eleven scenes, from attendance and volume to the
  record of the year and your first eight weeks against your last eight. Scenes the
  data cannot support are left out.
- **The timeline** (`/timeline`). Drag the plate, use the slider or press play to see
  how strong you were on any day.
- **The cards** (`/cards`). PNG images in story and post sizes, drawn in the browser.
  You choose which numbers appear.

## Run locally

```powershell
pnpm install
pnpm dev
```

It starts with a fictional athlete and needs no credentials. Add `?demo=new` for an
athlete in their first month or `?demo=empty` for a brand new account.

To connect real accounts, copy `.env.example` to `.env.local`, fill in the values
from the Hevy Developer Portal and set `DEMO_MODE=false`. Generate the session key
with:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

## Environment variables

| Variable                 | Purpose                                                                                                                           |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------- |
| `DEMO_MODE`              | Set to `false` to use connected Hevy accounts. Defaults to the sample athlete.                                                    |
| `APP_URL`                | Application origin used to construct the OAuth callback URL.                                                                      |
| `HEVY_API_BASE_URL`      | Optional API origin. Defaults to the OpenAPI server `https://api.hevyapp.com`.                                                    |
| `HEVY_CLIENT_ID`         | OAuth client identifier from the Hevy Developer Portal.                                                                           |
| `HEVY_CLIENT_SECRET`     | OAuth client secret; server-side only.                                                                                            |
| `HEVY_AUTHORIZATION_URL` | Authorization endpoint copied from the current Hevy developer docs.                                                               |
| `HEVY_TOKEN_URL`         | Token endpoint copied from the current Hevy developer docs.                                                                       |
| `HEVY_OAUTH_SCOPES`      | Exact space-separated scopes approved for your app. Never guess scopes.                                                           |
| `HEVY_TOKEN_AUTH_METHOD` | OAuth client authentication method supported by your app: `client_secret_post` or `client_secret_basic`. Confirm in current docs. |
| `HEVY_OAUTH_PKCE`        | Set to `true` or `false` according to the current OAuth docs.                                                                     |
| `SESSION_ENCRYPTION_KEY` | Base64-encoded 32-byte key used to encrypt the session cookie.                                                                    |

The published OpenAPI spec provides an API-key header scheme and an HTTP
bearer scheme, but does not publish OAuth authorization/token URLs, OAuth scope
names, or a numeric rate limit. The OAuth flow therefore requires explicit
portal values; no URLs or scopes are guessed here. The standard callback URI
for this app is `${APP_URL}/api/hevy/callback`; register that exact URI with
your OAuth app.
Token refresh is not implemented because refresh-token behavior is not
described in the published spec. The OAuth setup makes PKCE and the token
endpoint client-authentication method explicit configuration choices rather
than assuming provider behavior.

## How the numbers work

- A year is a calendar year in the athlete's own time zone.
- Records are judged against the full history. The first session of a lift sets its
  baseline and is never a record.
- Estimated one-rep max uses the Epley formula on working sets of 12 reps or fewer.
- Warm-ups never count. Assisted weight never counts as load. Timed and distance work
  counts as sets but cannot set a record.
- Records in busy and quiet weeks are compared per workout, so a busy week gets no
  head start.

The logic is in `src/lib/rewind/` and is pure and tested.

## How data moves

The browser asks our server for one page of history at a time, so long histories show
progress. The server adds the token, calls Hevy, strips notes and media, and passes
the page on. Everything else happens in the browser tab. There is no database.

Endpoints used: `GET /v1/workouts/events`, `GET /v1/exercise_templates` and
`GET /v1/user/info`. See the [developer docs](https://developers.hevy.com/docs) and
the [OpenAPI spec](https://developers.hevy.com/openapi.json).

### Known limits

- The events feed returns at most 10 workouts a page and pages load in order, so an
  account with 1,000 workouts needs about 100 requests on each full load.
- Token refresh is not implemented, because the published spec does not describe it.
  When a token expires the athlete is asked to connect again.
- The spec publishes no numeric rate limit. The client honors `Retry-After` and
  retries 429 and 503 with a short backoff.

## Quality checks

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
```

## Judge testing steps

1. Open the live link and choose **Watch a sample year**. No account is needed.
2. Let it play, or use the arrow keys, the space bar and the Back and Next buttons.
3. At the end choose **Scrub the timeline**, drag the plate, then press **Rewind** and
   **Play the year**.
4. Open **Cards**, change the design and save an image.
5. Use the sample switcher to see a first month and a brand new account.
6. Choose **Connect**, sign in with your own Hevy account and watch your year.

## Deployment

Import the repository into Vercel, add the environment variables, set `APP_URL` to
the deployed origin and register `${APP_URL}/api/hevy/callback` as the callback.
