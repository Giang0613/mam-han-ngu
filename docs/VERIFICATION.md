# Verification record — updated 27 October 2026

This record describes the checked community source. It is an experimental preview,
not a claim that all content, deployment scenarios or long-term behavior are correct.
See [review follow-up](CODE_REVIEW_2026-10-22.md) for remaining problems.

## Source and resources

- The independent corpus retains 11,715 vocabulary records in 812 lessons.
- Supplied book pages, PDFs, OCR, translations, answer keys and recordings were
  withdrawn from the current development checkout on 2026-10-27.
- Source exports exclude withdrawn book paths, learner data, credentials and caches.
  Existing public repository contents and historical export manifests have not
  been updated while GitHub publishing is paused.

## Checks passed locally

- `test:study`: grading, hints, duplicate XP, content versions, date boundaries,
  weakness recovery, empty/invalid progress totals, bounded percentages,
  empty-lesson completion and SM-2.
- `test:speech`: recording signal/WAV checks plus execution of the maintained
  hooks and speaking component with deterministic hook/media adapters. Checks
  cover replaced/revoked URLs, delayed permission/decode/fetch results, effect
  cleanup/replay, stale events, recorder/recognizer/SDK failures, tracks, timers,
  capture locks and AudioContext close after decode failure. These tests do not
  open a real microphone, run React in a browser or call a cloud provider.
- `test:writing`: all 14,393 dictionary character/symbol records, animation/sequence coverage, stroke-file
  hashes, readings, examples, band/stroke filters and exhaustive pagination.
  `test:speech-reading` covers the expanded library and explicitly rejects an
  unsupported nasal speech hint. See [handwriting details](HANDWRITING.md).
- `test:hsk`, `test:vocabulary`: all 9 app levels, 812 lessons, 23,430 generated
  vocabulary questions, stable IDs, different readings and grading.
- `test:i18n`, `test:english-ui`, `test:dictionary-format`: translation mappings,
  Hanzi/pinyin preservation, learner-text preservation and readable definitions.
- test:reading-alignment: compact pinyin, names, neutral tones and mixed text.
- test:resources: withdrawn book readers, files and translations are absent;
  the 11,715-word / 812-lesson corpus and remaining notices are retained.
- `build`: optimized production build and TypeScript passed. Translation catalog
  paths are scoped to `data/` to avoid tracing the whole checkout into the output.

The production server was run on a separate loopback port with the community
checkout's test database. The existing API suites passed: `test:api`, `test:hsk-api`,
`test:vocabulary-api` and `test:i18n-api`. These cover server grading, repeat submissions, revision
conflicts, reload persistence, profile isolation, CSRF rejection, language cache
isolation and retained learning routes. They do not use the
original learner database or configured paid providers.

The added `test:writing-api` also passed against the production server in both
languages, including invalid input, missing characters and local stroke files.

CI now runs these integration suites after a production build and database
migration. Its GitHub Actions result must be checked for the published commit;
a local pass alone does not establish that a remote run succeeded.

## Limits

English coverage checks are structural and cannot certify translation quality.
They do not replace teacher review, live paid-provider tests, recovery/backup
testing, large-history benchmarks or a deployment-specific security review.
Historical response growth remains open work. The unused legacy store/component/API chain and Drizzle schema/configuration have been removed after an import audit. Recovery, backup, quota/proxy and audio scheduling changes have dedicated regression suites; see [runtime safeguards](BACKEND_RELIABILITY.md).

New checks: test:backend, test:audio-queue, test:recovery-api, plus a Node 22/24 matrix and Docker build/restart/persistence job. Check the published commit's CI result before claiming those remote jobs passed.

Legacy cleanup adds test:legacy for one-time adoption and rollback; the API suite now checks retired endpoint 404s and unchanged progress. See [cleanup details](CODE_CLEANUP.md).

Progress meters share one finite 0–100 calculation. The vocabulary API checks
missing, fractional, non-finite, duplicated and noncanonical HSK levels in both
languages. Maintenance instructions require checking imports/callers and removing
code made unused by each change before committing.
An isolated check temporarily withheld the community checkout's vocabulary file:
the active API returned JSON 503 in both languages, exposed no file path or stack,
and returned 200 after restoring the file with its original SHA-256 hash.


## Extended writing UI verification — 2026-10-25

All 4,599 former stroke-list entries were scanned. 4,550 now have derived local
geometry, bringing animation coverage to 14,333. The 49 conflicting/incomplete
models remain freehand-only; no graded completion or fabricated animation is shown.
The list UI, its stroke-name lookup and CSS were removed. Simplified/traditional
filters and all original upstream geometry remain intact.

The complete geometry/coverage suite, targeted ESLint and TypeScript checks, English
UI coverage, and read-only bilingual writing API checks passed. Browser input
confirmed the first correct stroke for 匞; empty/freehand states remain distinct
from guided quizzes. The source snapshot, conversion limits and unresolved list are
documented in HANDWRITING.md. Build verification is local; this does not establish
production-server or remote CI success. GitHub publication remains paused.

## Book withdrawal checks (2026-10-27)

Run npm run test:book-removal-api against the running app. It checks 404 responses
for old book pages, PDF, images, recordings, answer text and API, while HSK practice,
vocabulary, flashcards, grammar and writing stay available. No learner profile is created.
