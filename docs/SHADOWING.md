# Shadowing

Open `/shadowing` from the sidebar. The library contains 52 Mandarin videos:
30 full online videos from their original channels, 12 original animated dialogues
and ten archival excerpts. The 22 local videos have 124 timed sentences, pinyin and
Vietnamese/English meanings. Cards have real video thumbnails, descriptive
levels (beginner/intermediate/advanced), topic folders, accent-insensitive
Vietnamese/Chinese/English search and duration/title sorting. There are no age
labels or age filters. These are editorial difficulty estimates for the selected
excerpts, not official HSK or age classifications.
Local video and audio are served from the app. Attribution and original publication links appear under
the player, with full details in `public/shadowing/SOURCES.md`. The nine new
excerpts preserve source speech and branding under CC BY 3.0; the existing VOA
weather video remains public-domain material. The app's MIT license does not
relicense these media assets. Twelve original conversations add games, bubble tea,
comics, concerts, study groups, vlogging, camping, cooking, online friendships,
internships, photography and metro travel. Find them under “Animation & dialogues”.
They use original SVG characters/scenery and explicitly labeled synthetic
Xiaoxiao/Yunxi speech. They are limited animation, not licensed cartoon episodes
or actor recordings. Their scripts, editable generator, CC BY 4.0 attribution,
voice provenance and teaching-draft status are documented in
`content/shadowing-originals/` and `public/shadowing/ORIGINALS.md`.

The 30 online videos add more than 4.5 hours from Little Fox Chinese (12 animations),
Mandarin Click (8 stories) and Blabla Chinese (10 vlogs/stories, including gaming,
comics, room tours, clothing, hobbies and travel). They are ordinary public videos,
not members-only resources. Metadata, creator identity and embedding availability
were checked on 2026-10-24. See `public/shadowing/ONLINE_SOURCES.md` for each link.
They stream through the official YouTube privacy-enhanced embed after the learner
selects “Load YouTube video”; the library itself does not load video players.
The application does not distribute/revoice/relicense these videos or creator transcripts.
Availability and playable quality/rates remain controlled by YouTube and creators.

Every video in this local library has a right-hand subtitle column. All 30 online
videos have matching private study sidecars with 4,897 timed lines (5,021 including
the 22 local videos). The twelve newly completed Little Fox videos add 1,623 lines;
1,610 lines were additionally compared with readable source text in the picture.
Ten Blabla videos use the publisher's
Chinese captions; eight Mandarin Click stories and twelve Little Fox videos use
local recognition of the original Mandarin audio. Little Fox captions use word
timings and short phrases, with an additional comparison against burned-in Chinese
text in the original picture. Conservative OCR corrections retain unmatched spoken
narration and reject unrelated captions. Intro music/logo artifacts are excluded.
Pinyin and Vietnamese/English meanings remain machine-assisted drafts, explicitly
labeled in the player; obvious mother/father pronoun and number errors in My Home
were corrected. Source comparison is not a teacher or full acoustic review.

The online pane follows the active sentence without scrolling the page, can hide
pinyin/meanings or disable auto-follow, and seeks/plays/stops at a selected sentence.
Previous/next and sentence repeat use the same YouTube player. The secondary
“Repeat & source” tab has editable A/B times, mark-current-position buttons, repeat with a
1.2-second speaking gap, playback speed and an original-source fallback link.
Invalid/reversed/out-of-video ranges disable repeating. Changing bounds, stopping
or leaving the player cancels pending replay; playback respects the shared speech
capture lock. The IFrame API is loaded only after activation, and its player,
timers/callbacks and playback ownership are cleaned up on navigation.

The document CSP allows only `www.youtube-nocookie.com` for frames and
`i.ytimg.com` for thumbnails; scripts retain their existing nonce/strict-dynamic
policy. This same provider allowlist applies across the shell, because client-side
navigation into Shadowing retains the original document policy. API/script URLs
and video IDs come from the checked catalog or a validated personal YouTube import. The embed keeps
an origin parameter and strict-origin-when-cross-origin referrer identity.

Each card opens `/shadowing/[id]`; the back arrow returns to the library.
Unknown IDs return a 404. The library loads posters, not video streams.

Choose a subtitle line to play only that segment. Previous/next select another
line. Repeat adds a 1.2-second pause between plays; speed options preserve pitch.
The native video controls can play the full clip. Pinyin, meanings and subtitles
can be hidden, and transcript auto-scroll can be disabled.

On desktop viewports at least 1100px wide and 680px tall, the study surface fits
below the app header. Video, current sentence and transport stay visible while
the transcript scrolls independently. Recording/dictation use the right column;
checking dictation reveals the original sentence inside its exercise panel.
Long practice content scrolls inside
its panel. Source details open above the footer without extending the page.
Smaller screens use a flowing layout so text and controls remain reachable.

The player uses the full available content width. One compact heading row holds
the back button and mode/panel switches; repeated video-title, provider and duration
blocks no longer sit above the player. YouTube source details, including the full
video title and creator attribution, remain in “Repeat & source”; local source
and license details remain in the footer disclosure. Both columns start together,
with a shorter transcript heading so more sentence rows remain visible.

Both local and YouTube players have Shadowing, Pronunciation and Dictation tabs.
The exercise panel has a numbered sentence strip, previous/next and reference
replay. Switching sentence/mode cancels capture and pending transcription.
Pronunciation uses the real microphone, with a 30-second limit, replay, a live browser
transcript when supported, and automatic local-server Whisper transcription on Stop.
The latter needs no API key; browser recognition can use an online service. Both
readings remain visible when they differ. Text comparison to the reference offers self-comparison, not an automatic
pronunciation grade. Dictation supports Hanzi and pinyin, three progressive hints
and checked answers. Hanzi ignores punctuation/spacing; pinyin accepts marked or
numbered tones and ü/v/u: spellings, while rejecting wrong tones and missing/extra
syllables. Pinyin is unavailable for cues without a valid per-character reading.
Chinese IME composition is not submitted by Enter. Exercise video is initially
blurred and can be revealed; answers do not leak through the current-caption bar.
There is no automatic XP, completion or pronunciation assessment for these modes.
Recording, hints and answers stay transient. See [voice practice](VOICE_PRACTICE.md)
for microphone privacy, recognition limits and the optional runtime.

Content is in `src/lib/shadowing/weather.json`, `lessons.json`, `originals.json` and `online.json`, collected by
`catalog.ts`. Local records have matching WebVTT captions and MP4/poster files;
online records have checked YouTube IDs/creator links, with empty distributable transcripts. Excerpt
offsets refer to the original publication; cue times refer to the local clip.
Small trailing pauses are kept where available to avoid cutting final sounds.
Transcription/timing were bootstrapped locally and edited for names/obvious ASR
errors; pinyin and translations are learning aids and still need teacher/acoustic
review. Keep the draft disclosure visible.
Do not label these videos as official HSK lessons. Synthetic speech and AI-authored
originals have not received human pronunciation/teacher review.

Private online study drafts live at `storage/shadowing-transcripts/<catalog-id>.json`,
outside Git and the public directory. They remain local while publishing is paused.
They are not learner recordings and are not licensed as MIT/CC content. The server
only reads known online catalog IDs, bounds file size (2 MiB) and cue count (3,000),
and checks the matching video ID, draft provenance, text lengths, finite times,
duration and nonoverlap before sending display fields. Missing/invalid files leave
the original embedded video usable. Caption text is rendered as React text, never
HTML; sidecars cannot introduce fetch URLs, script tags or iframe hosts. This curated
sidecar loader does not accept user URLs or uploads. Public
builds do not automatically include these private resources. Preserve attribution;
obtain suitable rights before redistributing full creator transcripts.

Before distributing a local source: verify its individual public-domain/open-license status,
creator, original URL and reuse terms; check that both audio and video are present;
add local media/poster/captions plus a source notice. Check timings against the
actual media, authored pinyin and both translations. Do not scrape arbitrary URLs
or assume a whole channel/site has the same license as one file.
For online embeds, verify the original channel, public viewing and embedding
availability, retain attribution/branding and keep membership-only content out.
An embeddable public video does not acquire an open distribution license.

Verification: `npm run test:shadowing`, security policy, speech lifecycle/English UI tests,
TypeScript and production build; browser checks cover cue seeking/stopping,
repeat/cancel, speed, dictation, mode changes and responsive light/dark layouts.
Do not claim real microphone or human pronunciation review from fixture checks.

With private sidecars installed, `npm run test:shadowing` fails if even one online
video lacks a valid transcript or any Chinese/pinyin/Vietnamese/English field is
empty. Use `npx tsx scripts/verify-shadowing.ts --require-all-transcripts` to require
private coverage explicitly in a fresh checkout. Against the local running app,
`npx tsx scripts/verify-shadowing-pages.ts` checks all 52 actual pages in both
Vietnamese and English, including the complete last subtitle and the online
subtitle-count badges in the library. It does not play providers or mutate learner
data. These read-only checks prevent another partial import from passing as complete.

## Personal video links

The library's “Video của bạn” form accepts a single public Mandarin video link.
YouTube, Bilibili and Vimeo URLs are canonicalized to a supported video ID; direct
public HTTPS MP4/WebM files are also accepted. Playlists, live/member-only/DRM
content, login cookies, private network addresses and arbitrary page URLs are not
supported. Source restrictions still apply: Bilibili returned HTTP 412 in the local
verification environment; Vimeo import depends on a publicly accessible direct
format and has not received a successful live-provider verification here. Verified
examples cover YouTube publisher captions, YouTube without a Chinese track (local
speech recognition), and a direct public Mandarin WebM.

After submission a YouTube lesson opens immediately, without waiting for speech
recognition/translation. The official player loads for the learner's own import;
playback still requires Play. The right pane shows progress and Cancel; completed
captions refresh without replacing the running iframe. A failed job shows its
error while retaining the source player. Curated videos still require the explicit
“Load YouTube video” action, after which the embed and control API load in parallel.
Non-YouTube imports open after their local media and captions are ready.
YouTube plays via its official embed;
other supported sources use a private, authenticated local MP4. Prefer Chinese
caption tracks; otherwise use local Whisper small with Chinese language detection
and word timestamps. Pinyin and Vietnamese/English meanings are generated locally.
All generated captions/meanings are unreviewed study aids and can be wrong, especially
for names, numbers, music or unclear speech. They are not teacher-reviewed transcripts.

Jobs and results persist under `storage/shadowing-imports/<profile-hash>/<uuid>/`,
outside the public directory and Git. An authenticated learner session owns every
job, page, caption and media request. The list shows the latest 20 visible jobs.
Hiding a completed video is reversible with Undo; submitting the same link can
restore its saved result. Cancelling unfinished work prevents publication of late
results. A server restart marks unfinished jobs as interrupted so they can be
retried; completed lessons remain available. Keep persistent storage and the
learner session/recovery information together. Do not redistribute creator media
or transcripts without appropriate rights; importing them does not grant a license.

Limits: 5 seconds–20 minutes, 100 MiB input/output media, 2 MiB transcript, 2,000
sentences, one active job per learner and one worker per Node process, four waiting
jobs, eight new imports per learner/day and 30 per instance/day. The total processing
deadline is 15 minutes. Cached results do not consume a new import allowance.
A YouTube ID already in the curated library reuses its validated local transcript
without another download/model pass. A new owned copy still consumes one daily
import allowance; concurrent requests share that copy. Other learners' private
imports are never shared as a cache. Duplicate lookup checks 100 recent owned
jobs rather than only the 20 displayed history rows. Translation reuses exact
Chinese phrases and identical Vietnamese→English meanings within each job,
retaining every cue/time and the same models and beam settings.
This queue targets this single-process local Node app, not a multi-instance or
ephemeral/serverless deployment. Production deployment verification is deferred.

The worker uses an HTTPS provider/CDN allowlist, validates redirects and checks the
actual DNS results used by the connection against private/reserved addresses. A
direct-file job permits only its exact source hostname in addition to those CDNs.
Proxy, provider login cookies and remote downloaders are disabled. FFmpeg receives
local filenames with a file/pipe-only protocol whitelist. Requests never pass through
a shell; private provider URLs/captions are not echoed into worker logs. Media is
streamed in bounded chunks with owned Range/HEAD access and private/no-store headers.

The optional runtime is server-local Python 3.12 with `yt-dlp`, `yt-dlp-ejs`,
`faster-whisper`, `ctranslate2`, `sentencepiece`, `numpy`, `imageio-ffmpeg`, FFprobe,
cached Whisper small and the existing local zh→vi / vi→en translation models.
No paid service key is required. Defaults reuse `.cache/shadowing-tools`,
`.cache/mandarin-audio/venv` and the app's existing translation caches. These tools
and models are optional local runtime assets, not bundled application source.
The form reports unavailable until the required local runtime is present. Optional
absolute paths are documented in `.env.example`; see `SHADOWING_IMPORT_SETUP.md`.

Regression checks: `npx tsx scripts/verify-shadowing-import.ts`,
`python scripts/verify-shadowing-import-network.py`,
`python scripts/verify-shadowing-import-media.py`, plus the opt-in
`scripts/verify-shadowing-import-api.mjs` against an isolated DB/storage server.
That API test creates disposable profiles/jobs, checks validated-library reuse,
concurrent copies, older-history reuse, private processing previews, ownership,
CSRF, cancel/hide/undo, captions, ranges and HEAD responses. A separate
`python scripts/verify-shadowing-import-translations.py` checks phrase reuse across
batches, retained cue timing/order, unchanged beam settings and cancellation.
Never run its mutations against learner storage.
