# Third-party sources and licenses

The root MIT license covers code and original content that Mandarin Sprout
contributors are entitled to license. It does not relicense third-party data,
fonts, libraries, teaching materials, or services. The product name does not
imply ownership of these components.

| Component | Source | License and scope |
| --- | --- | --- |
| CC-CEDICT Chinese–English dictionary | [MDBG](https://www.mdbg.net/chinese/dictionary?page=cedict) | CC BY-SA 4.0. Retain provenance and transformation notes in `data/cedict-meta.json` and `data/cedict-source.txt`. The JSON conversion preserves original English meanings. This data is not MIT licensed. |
| Hanzi Writer stroke data | [hanzi-writer-data](https://github.com/chanind/hanzi-writer-data) | Arphic Public License. Retain `public/hanzi/LICENSE.txt` and `SOURCE.json`. |
| Additional stroke geometry | [AnimCJK](https://github.com/parsimonhi/animCJK) | Arphic Public License for the imported `graphicsZhHans`/`graphicsZhHant` data. Retain `public/hanzi/ANIMCJK-NOTICE.txt`, the Arphic license, and pinned source hashes. Per-character JSON extraction only; no Japanese/Korean stroke conventions substituted. |
| Five-category stroke sequences | [Han Ideographs Stroke Order](https://github.com/takushun-wu/han-ideographs-stroke-order) | CC0-1.0; retain `public/hanzi/STROKE-ORDER-CC0.txt`. The selected sequence is extracted from the pinned TSV, without inventing geometric paths. |
| Rare-character stroke sequences | [Rime Stroke](https://github.com/rime/rime-stroke) | LGPL-3.0; selected character/sequence rows are converted from `hspnz` to `12345`. Retain `public/hanzi/RIME-LGPL-3.0.txt`, `RIME-AUTHORS.txt` and `GPL-3.0.txt`. These data are separately licensed from app code. |
| Supplemental character geometry | [GlyphWiki data dump](https://glyphwiki.org/dump.tar.gz), snapshot 2026-10-25 | GlyphWiki's unlimited data reuse grant, retained in `public/hanzi/GLYPHWIKI-LICENSE.txt`. Chinese stroke templates retain the Arphic Public License; component positioning, fragment conversion and ordering are derived app transformations. See `docs/HANDWRITING.md` for limits and the snapshot hash. |
| Glyph conversion tool | [KAGE engine](https://github.com/kurgm/kage-engine), `@kurgm/kage-engine` 0.7.0 | GPL-3.0 build-time dependency, installed from the pinned npm lockfile. The complete GPL notice is retained in `public/hanzi/GPL-3.0.txt`; this does not relicense the separately licensed glyph data or original templates. |
| Manrope font | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/manrope) | SIL Open Font License. Retain `public/fonts/OFL-Manrope.txt`. |
| Newsreader font | [Google Fonts](https://github.com/google/fonts/tree/main/ofl/newsreader) | SIL Open Font License. Retain `public/fonts/OFL-Newsreader.txt`. |
| Three.js 0.186.1 | [Three.js](https://threejs.org/) | MIT. Retain the complete notice in `docs/three-LICENSE.txt`. The garden geometry and textures are original app content. |
| JavaScript libraries | Dependencies pinned in `package-lock.json` | Each package retains its own license. `npm ci` installs the locked versions. |
| Optional audio tools | License copies in `docs/mandarin-audio-licenses` | Python `edge-tts` is GPLv3. A library license does not grant permission to use Microsoft's services. Tools are installed separately; Python environments and audio caches are excluded. |

The dictionary UI separates lexical definitions, measure words, and spelling or
usage notes, and converts inline numeric pinyin references to tone marks. These
display transformations do not replace original records in `data/cedict.json`.
CC-CEDICT attribution and CC BY-SA 4.0 still apply.

## Withdrawn book materials

The supplied HSK 1 books, page images, OCR, book translations, answer keys and
recordings are no longer included in the current development checkout. Their
original rights remain unchanged. The independently sourced vocabulary corpus
retains its CGE and Mandarin Bean references. See [resource scope](docs/RESOURCE_SOURCES.md).

Personal learner data, credentials, recordings, private Git history, caches,
generated builds and downloaded model environments remain excluded.

## Shadowing video

`public/shadowing/weather.mp4` and its poster derive from the VOA Chinese report
台湾准备迎战强台风 (12 July 2013), identified as public-domain VOA material on its
[reviewed Commons file page](https://commons.wikimedia.org/wiki/File:台湾准备迎战强台风.webm).
See [the source and changes notice](public/shadowing/SOURCES.md) for publication,
copyright information, conversion details and draft caption provenance. No VOA
endorsement is implied; this does not relicense unrelated third-party reporting.

## Additional Shadowing excerpts

Nine additional video excerpts and their posters in `public/shadowing/` are by
中国新闻网 / China News Service and retain their
[Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/)
license. Each comes from a different published video. The application code's MIT
license does not relicense these media assets. Creator, source and original
publication links, excerpt offsets and conversion changes are recorded per asset
in [SOURCES.md](public/shadowing/SOURCES.md) and exposed in the player. Draft
captions, pinyin and translations are learning aids; no creator endorsement or
teacher review is claimed.

### Original Shadowing animation series

The twelve original animated conversations in `public/shadowing/` are published separately under CC BY 4.0 by Mandarin Sprout. They contain original SVG artwork and dialogue, plus explicitly labeled synthetic Xiaoxiao/Yunxi speech from the existing edge-tts workflow. They are teaching drafts, not actor recordings or third-party cartoon episodes. See `public/shadowing/ORIGINALS.md` for attribution and editorial status. Rendering tools and speech services are not included in or relicensed by the app.

### Original-channel YouTube videos

Thirty public videos from Little Fox Chinese, Mandarin Click and Blabla Chinese are streamed with the official YouTube player. Copyright in videos, audio, subtitles and thumbnails remains with the creators. The app does not distribute or relicense these resources under the MIT app license or the separate original-animation CC BY notice. See `public/shadowing/ONLINE_SOURCES.md` for per-video attribution, source URLs and the metadata check date. Membership-only videos are excluded.

### Personal video-link imports

Learner-added video/audio, extracted captions and machine study drafts remain in
private local storage, outside the public source catalog and source control.
Importing a video does not grant redistribution rights or change its author's
license. Optional yt-dlp/EJS, Whisper/CTranslate2, translation models, SentencePiece,
NumPy and FFmpeg/FFprobe runtimes are installed separately and retain their own
licenses. They are not bundled or relicensed by the application. See
`docs/SHADOWING_IMPORT_SETUP.md` for the local runtime layout and limitations.
