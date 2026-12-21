# Learning resource scope

**Experimental preview · Bản thử nghiệm.**

## Retained resources

The independent vocabulary corpus contains 11,715 records in 812 lessons.
CGE and Mandarin Bean references remain in data/hsk-vocabulary-sources.json.
App levels 7–9 are study subdivisions of the shared advanced source band.
Dictionary, handwriting, foundation lessons, grammar and Shadowing remain available.

## Withdrawn book content

At the owner's request, the supplied HSK 1 book content was removed from this
development checkout on 2026-10-27: PDF books and publisher references, page images,
OCR, book lessons, translations, answer keys, textbook/workbook recordings and
book-specific processing tools. The old book pages, API and static media URLs
return 404. The source exporter excludes these paths if they are reintroduced.
Learner answers and progress already in private storage are preserved.

Vocabulary example translations use data/i18n-private.en.json locally and
data/vocabulary-examples.en.json in source exports; these no longer include
book-only translation entries. Other content retains its separate license notices.

## Handwriting stroke data

The practice library covers 14,382 dictionary characters: 14,333 animated and 49
with a freehand reference pad, in separate simplified/traditional views.
Sources include Hanzi Writer Data, AnimCJK, GlyphWiki component geometry,
Han Ideographs Stroke Order and Rime Stroke under their separate data licenses.
Of the animated records, 4,550 are automatically composed references that need
editorial review; they are not independently certified Chinese stroke models.
Eleven numeric/iteration symbols remain
explicitly unavailable. See [handwriting provenance and checks](HANDWRITING.md).

## Private and generated files excluded

Learner databases, saved personal answers/drafts/history, personal recordings,
credentials, filled .env files, private Git history, caches, installed packages,
generated builds, and downloaded Python/model runtimes are excluded. Source
setup tools and dependency lockfiles remain available.
