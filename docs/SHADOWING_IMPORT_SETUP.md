# Optional local video-import runtime

The current development machine has this runtime installed. Normal `npm run dev`
uses it automatically; restart Next after changing runtime paths. No API key or
provider login is needed. Without the optional runtime, the existing curated
Shadowing library still works and the import form displays an unavailable status.

For another machine, provision a Python 3.12 virtual environment and a private
package directory outside `public/`. The verified tools are yt-dlp 2026.10.21,
yt-dlp-ejs 0.8.0, faster-whisper 1.2.1, CTranslate2 4.8.3, numpy 2.5.4,
imageio-ffmpeg 0.6.0 and the existing environment's sentencepiece package. These optional packages and
their models retain their own licenses; they are not relicensed by the app.

`SHADOWING_IMPORT_PYTHON` points to the Python executable. `SHADOWING_TOOLS_ROOT`
points to the package directory added to Python's import path, containing
`yt_dlp/`, `yt_dlp_ejs/`, `faster_whisper/`, `ctranslate2/`, `sentencepiece/`,
`numpy/` and `imageio_ffmpeg/`. It must also contain the locally cached
`models/models--Systran--faster-whisper-small/` model. Models are loaded with
`local_files_only=True`; the worker never downloads a missing model automatically.
yt-dlp's YouTube JavaScript support uses the installed Node executable and EJS.

`SHADOWING_ZHVI_ROOT` contains the existing zh→vi OPUS translation model at
`ct2/model.bin` and its `source.spm` / `target.spm` files. `SHADOWING_VIEN_ROOT`
contains the vi→en CTranslate2 model and its two SentencePiece files directly.
The default model directories are `.cache/hsk1-translator` and `.cache/i18n/ct2`.
Use trusted model sources and preserve their individual license notices.

`SHADOWING_FFPROBE` can select an installed FFprobe executable. On Windows the
default reuses `.cache/shadowing-tools/node/node_modules/ffprobe-static/bin/win32/x64/ffprobe.exe`;
on other systems it uses FFprobe from PATH. Imageio's packaged FFmpeg is used for
local audio extraction and MP4 encoding. Direct-file import requires FFprobe;
an unavailable binary produces a clear runtime error.

`SHADOWING_IMPORT_ROOT` defaults to `storage/shadowing-imports`. Put it on persistent,
private disk with space for learner media. Exclude it, packages and models from
source control, public hosting and source/build archives. The current local queue
assumes one long-running Node process. Do not deploy it unchanged across several
workers or an ephemeral/serverless runtime.

See `SHADOWING.md` for supported sources, resource limits and privacy behavior.
Provider blocks, inaccessible formats or unavailable source content are reported;
the importer does not use account cookies, bypass restrictions or remove branding.
