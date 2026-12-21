# Handwriting library

The library now indexes all **14,393 Han-script characters/symbols** occurring in
this project's HSK vocabulary, course and 125,208-entry CC-CEDICT dictionary,
including simplified, traditional and supplied alias forms. Coverage is explicit:

- **14,333** have stroke outlines and medians for animation and guided tracing.
  This includes **4,550 automatically composed references**, described below.
- **49** still have only five-category sequences, without a compatible complete
  geometric model. The rejected numbered stroke-list UI has been removed. These
  characters offer a freehand reference pad, with animation disabled and an explicit
  message that individual strokes are not assessed. They never report a graded completion.
- **11** are Suzhou numeral/iteration symbols without suitable imported writing data:
  `〡〢〣〤〥〦〧〨〩〸〻`. They open a readable symbol/dictionary state.
  No unified ideograph in the current dictionary is missing both forms of data.

The previous 3,039-character HSK set remains covered by animation. The expanded
14,382 supported entries are not all animated and are not an official HSK character
syllabus. Characters with no supplied HSK occurrence have no invented HSK level.

Search accepts Hanzi, whole words, pinyin (including nǚ / nv3 / nu:3), and meanings.
Filters use source vocabulary bands HSK 1–6 and 7–9, an extended-dictionary group,
and stroke counts. Responses are paged in groups of 28; the full lexical/stroke
catalog is kept on the server. Only selected animated characters fetch a stroke JSON.
Freehand-only characters never trigger a missing geometry request. Unknown characters
and data/network failures keep a visible character and disabled tracing controls.

The dictionary now offers HSK or full-dictionary search and separate Simplified /
Traditional views. Traditional entries use CC-CEDICT’s original traditional field,
not a guessed conversion of the HSK course. Character buttons show only the active
form and pass it into the writing view. The writing library separately filters forms;
shared characters naturally belong to both sets. There are 10,776 supported simplified
characters and 11,688 supported traditional characters, with overlap.
Selected writing characters show word examples. Dictionary-only examples retain
original English meanings, marked as such; they are not invented Vietnamese glosses.
HSK readings and authored polyphone/neutral-tone overrides remain unchanged.

## Sources, licenses and reproduction

- [Hanzi Writer Data](https://github.com/chanind/hanzi-writer-data), **2.0.1**:
  9,431 unchanged geometry files needed by this dictionary, Arphic Public License.
- [AnimCJK](https://github.com/parsimonhi/animCJK), pinned commit in
  `data/writing-source-lock.json`: 352 additional geometry records, preferring
  `graphicsZhHans`, with eight Taiwan forms from `graphicsZhHant`. Only selected
  Chinese geometry is imported; Japanese/Korean stroke conventions are not substituted.
  Records retain their paths/medians and are serialized as per-character JSON.
  Arphic Public License and AnimCJK copyright notice are preserved.
- [Han Ideographs Stroke Order](https://github.com/takushun-wu/han-ideographs-stroke-order):
  primary fallback stroke sequences, CC0-1.0. The TSV's primary sequence is retained.
- [Rime Stroke](https://github.com/rime/rime-stroke): rare-character fallback,
  LGPL-3.0. Selected `hspnz` rows are converted to equivalent `12345` categories.
  This conversion does not invent exact hook shapes, positions or animation paths.
- Lexical examples/readings retain existing CC-CEDICT CC BY-SA 4.0 attribution.
  Source vocabulary attribution stays in `data/hsk-vocabulary-sources.json`.

### Supplemental geometry and its limits

The 2026-10-25 [GlyphWiki dump](https://glyphwiki.org/dump.tar.gz) is retained as
a selected, approximately 2 MB pure-data snapshot in `data/writing-glyphs.json`.
The snapshot records the archive SHA-256 and exact historical component versions;
`@version` references are resolved from the archive's all-versions table. They are
not silently replaced by newer components. The data license is copied from that
archive into `public/hanzi/GLYPHWIKI-LICENSE.txt`.

`scripts/writing-geometry.ts` uses the pinned KAGE engine as a build tool to apply
nested component positioning. Existing Chinese stroke templates are fitted to
component geometry; remaining supported font fragments are rendered to contours
and sampled median paths. Connected font fragments are joined into one
writing stroke. No-op font metadata is ignored. Positional variants use their actual
font fragments when a full-character template does not fit. Enclosing closures are
deferred, and whole component blocks are kept together when the sequence allows it; stroke count and the supplied
Chinese five-category sequence must match before a model is accepted. Original
Hanzi Writer Data and AnimCJK files remain unchanged.

This is a geometric conversion, **not independent teacher certification**. Five
categories alone cannot prove that every same-category stroke has the correct
pedagogical position, and component fitting can retain regional/style differences.
The derived set needs editorial review. Do not describe it as 4,550 newly verified
official stroke-order models. `data/writing-geometry-review.json` records each
derived character, root glyph and sequence, plus all 49 unresolved characters.
Incomplete or unsupported models remain freehand-only rather than fabricating
strokes or enabling an empty quiz. The examples 匞 (5), 𠮶 (6), and 龘 (48) now use
real local outlines and medians, not a font reveal or spoken stroke-name list.

Run `npm run prepare:writing` to rebuild from the checked-in snapshot. Updating
the source snapshot is a separate, explicit operation using
`scripts/import-writing-glyphs.mjs` with the source archive and newest-only table
in `.cache/writing-sources/`. It reads only pure glyph data and preserves source
licenses; it does not execute downloaded scripts.

`public/hanzi/SOURCE.json` records source revisions/hashes, lexical corpus hashes,
coverage and unresolved symbols. Adjacent license/author notices remain mandatory. Source/license panels are omitted
from the study UI at the owner’s request; attribution is preserved in the project.
`data/writing-asset-manifest.json` records per-asset source and SHA-256. The imported
assets total **61,041,975 bytes**, fetched individually rather than in the initial bundle.

Run `npm ci` and `npm run prepare:writing`. The maintained generator is
`scripts/prepare-strokes.ts`; it reads the locked npm dependency and pinned upstream
text datasets. Missing source-cache files are downloaded from the locked revisions
and SHA-256 checked before processing. It does not execute downloaded code. Cache
files remain ignored; source hashes, derived assets, manifests and notices are local
project content. No learner data or personal recordings are read by this generator.

## Verification

`npm run test:writing` checks the union of all lexical corpora, every geometry asset,
source hashes, source licenses, median integrity, sequence syntax/counts, rare Unicode,
examples, HSK bands, searches and exhaustive pagination. `npm run test:speech-reading`
keeps the original HSK reading requirements and distinguishes unsupported rare lexical
TTS hints instead of fabricating aligned readings.

Point `STUDY_TEST_ORIGIN` at an isolated QA server and run `npm run test:writing-api`
to check both languages, API validation, counts, local geometry, sequence-only and
unavailable-symbol responses. Browser checks cover added animation/tracing,
freehand-only behavior, a traditional dictionary link and a symbol without writing data.
A failed geometry load never enables tracing or reports a completed attempt.
