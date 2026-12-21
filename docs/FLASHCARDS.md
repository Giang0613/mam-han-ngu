# Vocabulary flashcards

Open `/flashcards` from the sidebar. The library uses all 11,715 existing HSK
vocabulary records: nine app-level decks and 19 topic decks. Topics can be
filtered by HSK level and searched by their displayed English or Vietnamese name.
HSK 7–9 share an advanced source; the app's split is a study allocation, not
three separate official vocabulary lists. Existing source data and notices stay
unchanged.

Choose **Browse in order** (the default) to view a deck from its first card to
its last. Previous/Next controls work across internal page boundaries without
ending a round after 20 cards. Enter a card number to jump to a position, or
return to the first card. Browsing does not require a recall rating or mark a
word as learned. The player fetches bounded pages rather than loading the entire
corpus into the browser.

Choose **Random 20 cards** for a short recall round. A new random order is created
when entering this mode; the shuffle control starts another 20-card sample.
Both modes are available for HSK decks and topics, and the `study` query parameter
identifies the selected mode inside a deck. The library opens individual decks
in sequential mode and keeps mode controls inside the player. **Shuffle all**
opens a random round from the entire 11,715-record corpus, regardless of topic
search or HSK filters in the library.

The physical two-sided card rotates 180 degrees
when selected (or activated with Enter/Space). Its front shows Hanzi and an
optional pinyin hint; the reverse shows Hanzi, pinyin and the meaning together.
Both faces share one grid cell, keeping the height stable for longer meanings;
only the active face is exposed to assistive technology. Reduced-motion settings
switch faces instantly. Recall the meaning before revealing it, play
the existing pronunciation control, and optionally enable pinyin hints. The
rating buttons in random mode activate only after reveal. Round completion offers difficult-card
retries, another round or a different deck. A seeded full-deck shuffle preserves
the order across pages without repeating or omitting records. Different readings
of the same Hanzi retain their original vocabulary IDs.

Round ratings are temporary practice feedback, not mastery scores, XP or changes
to SM-2. Use **Save for review** to persist an individual card with the existing
owner-bound, idempotent `POST /api/study` operation. Saved cards and their review
schedule are available in `/learn` after reload. Reloading the flashcard player
starts the selected deck again; it does not restore an unfinished round.

`GET /api/flashcards/catalog` validates and bounds filters, shares the public
catalog quota/origin guard, localizes display data and returns no learner data.
It allocates no profile. The old `/api/flashcards` and `/api/flashcards/review`
mutation endpoints stay retired. No database migration, new dependency or paid
service is required for browsing, revealing or rating flashcards. Pronunciation
uses the app's existing speech path.

## Checks

- `npm run test:flashcards`: corpus conservation, all levels/topics and their
  intersections, ordered page boundaries, full shuffled pagination, pronunciation
  identity, input validation, mode controls and rendered navigation boundaries.
- `npm run test:flashcards-api`: read-only live HTTP checks against the current
  development server. Set `STUDY_TEST_ORIGIN` to select another server.
- `npm run test:english-ui`, `npm run test:i18n`, TypeScript, lint and build.
- Existing `test:study`, `test:backend` and `test:security` protect the reused
  scheduler, profile boundaries, public quota and CSP configuration.

Production HTTP testing remains deferred at the user's request. No GitHub
publication is part of this local change.

## Local verification on 23 October 2026

The unit/render regression, read-only live API suite, English UI/i18n suites,
study/backend/security suites, scoped ESLint and production build passed.
The existing broad `.cache/mandarin-audio` tracing warning remains in the build.
An optional full-project unused-symbol check still reports pre-existing issues
in older scripts/course/catalog code; none originate in the new flashcard files.
The unused review-page icon import was removed during the affected-area cleanup.

Browser checks covered a complete 20-card Vietnamese round, retrying exactly its
one difficult card, level/topic intersection and topic search, English labels and
meanings, keyboard reveal, pinyin hints, HSK 9 shuffle/completion and the next
20-card page. At a 390px viewport override, both library and player had matching
content/viewport widths (no horizontal overflow). The override and original
Vietnamese language preference were restored afterward. No application runtime
error was observed; development Fast Refresh logged a full reload during edits.
No test saved cards into the real learner profile or called a speech provider.
New live HTTP tests were read-only; progress tests used isolated databases.

The later flip update passed the flashcard/render and English suites, scoped
lint, TypeScript and build. Browser inspection confirmed a running intermediate
3D rotation, the final 180-degree matrix, correct active-face ARIA state,
keyboard reversal, a new card starting on its front and the English back face
at a 390px viewport without horizontal overflow. No browser application error
was logged. The old one-face reveal styles were removed.

The two-mode update also passed the unit/render, read-only API, English UI/i18n,
TypeScript, scoped lint and build checks. Browser checks crossed cards 20/21 in
both directions, reached HSK 1 card 499 and topic card 205, completed a random
20-card round, retried its one difficult card, and opened the next random round.
English navigation and topic decks worked at 320px and 390px viewport
overrides without horizontal overflow. No cards or ratings were saved to a real
learner profile during these checks.
