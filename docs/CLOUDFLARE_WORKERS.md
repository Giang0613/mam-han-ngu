# Cloudflare Workers

The Workers build is separate from `npm run dev` / `npm run build`. It uses
vinext with the existing App Router screens, a SQLite-backed Durable Object for
learning state, D1 for the 125,208-entry public dictionary, and Workers Static
Assets for fonts, stroke paths, bundled videos and browser code. No VPS or
Cloudflare Tunnel is used.

## Data boundaries

- `cloudflare/worker.ts` forwards learning API requests to the `StudyState`
  Durable Object. Its prepared-statement adapter uses transactional synchronous
  SQL; profile IDs still come from the server session, never from a learner body.
- The local learner DB, cookies, recovery codes, recordings, imported learner
  videos, `.env` files and Python model caches are **not exported**.
- `prepare:cloudflare` builds a dictionary seed from retained public vocabulary
  and copies only validated transcripts of videos already listed in the public
  Shadowing catalog. It never copies the private import directory.
- Existing local profiles remain local. The public domain starts with separate
  learner profiles. No progress migration has been authorized.
- Required resource attributions and license notices remain in the repository.

## Build and verify

```powershell
npm ci
npm run build:vinext
npx wrangler types cloudflare/worker-configuration.d.ts --env-interface CloudflareEnv
npx tsc -p cloudflare/tsconfig.json --noEmit
```

The builder regenerates public content first, builds into `dist`, then restores
Next's route declarations because vinext and Next both generate `.next/types`.
The local Next server and its database paths remain separate.

To test workerd without touching the learner DB, seed the dedicated preview
database **before** starting the server:

```powershell
npx wrangler d1 execute mandarin-sprout-catalog --local --persist-to .cache/cloudflare/qa --file cloudflare/catalog.sql
npx wrangler dev --config dist/server/wrangler.json --local --ip 127.0.0.2 --port 3003 --persist-to .cache/cloudflare/qa
```

In a second terminal:

```powershell
$env:CLOUDFLARE_TEST_ORIGIN='http://127.0.0.2:3003'
npx tsx scripts/verify-cloudflare.ts
```

That script refuses a public origin. It checks transactional grading, duplicate
events/conflicts, SRS preservation, draft/profile isolation, recovery, CSRF,
dictionary, flashcards, writing and course routes. It makes no microphone or
Workers AI requests. Stop the preview before rebuilding its output files.

## Deployment

1. Authenticate Wrangler to the Cloudflare account owning `steep-shadow-19a2`.
   Use scoped credentials, not a Global API Key. Keep credentials outside the
   project; never put them in `VITE_*` variables or send them in chat.
2. Reuse the configured D1 database `mandarin-sprout-catalog`. For a new account,
   create a separate database and replace `database_id` with its returned ID.
   No existing database is dropped or replaced.
3. Import `cloudflare/catalog.sql` with `wrangler d1 execute ... --remote --file`.
   This seed only upserts public dictionary rows, not learner records.
4. Rebuild and deploy `dist/server/wrangler.json` to the existing Worker. Verify
   the `workers.dev` URL before connecting the custom domain.
5. The Free zone `mamhanngu.com` uses `cortney.ns.cloudflare.com` and
   `lloyd.ns.cloudflare.com`, saved at Namecheap. Dashboard-managed routes
   `mamhanngu.com/*` and `www.mamhanngu.com/*` send proxied traffic to the Worker
   in fail-closed mode; no `route`/`routes` key is set in Wrangler, so deployments
   preserve those dashboard routes. Existing MX/SPF records remain intact.
   The proxied legacy web DNS records are never fetched as origins by this app.
   The www hostname redirects to the apex to keep learner sessions on one origin.
6. Check HTTPS, CSP, private cookie/cache behavior, navigation and storage on
   the real domain. Do not infer deployment success from the local build.

GitHub publishing remains paused. This deployment path does not push to GitHub.
No paid plan, PremiumDNS or other subscription is activated automatically.
Worker CPU, storage, requests and AI usage remain subject to the account's plan.

## Speech and video limits

Python cannot run inside this Worker. The Workers adapter uses Cloudflare
MeloTTS for Mandarin speech and Whisper for short WAV recognition, via an AI
binding. The local workerd tests do not claim acoustic quality or a successful
AI call; the separate live checks described below exercise those integrations.
Live verification on 27 October 2026 confirmed TTS generation and recognition
of a synthetic Mandarin sample. This does not establish pronunciation-scoring
quality or a successful recording with every learner's microphone.
The speech model chooses pronunciation from the Chinese context; it does not
accept the local engine's per-character phonetic override protocol.

Workers TTS currently returns base64 WAV inside JSON, despite the model's
documented MP3 option. The adapter validates and decodes the WAV before serving
it with the correct MIME type. It uses a fixed encoded pace; the response declares the
requested client playback rate, which is retained for cached replays. Local
WAV speech keeps its encoded pace. Recognition validates bounded PCM WAV input
before invoking the provider; recordings are neither written to disk nor saved
in learning storage. Both AI paths have an additional 80-call instance daily cap.
Provider errors remain errors, rather than fabricated transcripts or scores.

New Shadowing link imports remain unavailable until an appropriate hosted media
processing service is configured. Existing public videos and their validated
sentence transcripts remain available. Azure pronunciation scoring and the
optional conversation model are unconfigured unless their separate server
credentials are provided. `AI_INSTANCE_DAILY_LIMIT=0` and
`SPEECH_INSTANCE_DAILY_LIMIT=0` keep those paid external integrations disabled.
