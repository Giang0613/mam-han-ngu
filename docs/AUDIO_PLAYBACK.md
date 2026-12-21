# Mandarin sample playback

The reference reader uses `zh-CN-XiaoxiaoNeural` through the isolated Python
runtime. Install or update it with `python scripts/setup-mandarin-audio.py`.
The manifests and lock pin `edge-tts==7.3.1`. Version 7.2.8 returned HTTP 403
in the local reproduction; the updated runtime generated the same words again.
See the [upstream release](https://github.com/rany2/edge-tts/releases/tag/7.3.1).
New reference clips require Internet. Microphone recordings are not sent to TTS.
The unused Kokoro worker and its installation-only dependencies have been removed;
the lock now contains only the current reader's dependency tree. Existing local
model files and generated audio remain untouched.

Clip revision `mandarin-xiaoxiao-reference-v7` and the matching client URL avoid
reusing the old processed audio. WAVs remain 24 kHz mono PCM16. Processing keeps
the full provider waveform, including quiet onsets/finals and internal pauses,
normalizes with peak headroom, and adds 120 ms of leading and 180 ms of trailing
silence. It applies no noise gate, pitch shifting or energy-based edge trimming.
Existing aligned carrier excerpts still select alternate standalone readings.
Playback stays at 1x; the provider renders the requested reading speed.

A bounded in-tab cache retains up to 32 clips / 8 MiB for quick replay. Each
playback still owns and releases its object URL. A decoder failure evicts the
cached clip. Switching cards stops the previous playback and aborts its download;
late responses/callbacks cannot start over the current word. Server jobs retain
their existing bounded FIFO, timeout and identical-request deduplication. Empty
streams and connection timeouts get one fresh retry; authentication, quota and
pronunciation-alignment failures do not enter a retry loop.

If reference playback fails, a Mandarin device voice is eligible only when its
default reading matches the supplied pinyin. An alternate polyphonic reading is
not silently replaced. The interface announces when a device voice is used;
device voice quality depends on the browser's installed voices.

## Verification

- `npm run test:speech`: playback lifecycle, replay cache, switching players,
  late responses, safe fallback readings, recording and capture cleanup.
- `npm run test:audio-queue`: bounded backlog, errors, timeout and worker restart.
- `npm run test:speech-reading`: authored pinyin and lexical alignment.
- Run `scripts/verify-mandarin-waveform.py` with the isolated TTS Python:
  quiet signal retention, padding, headroom, invalid waveform rejection and retry.
- `node scripts/verify-audio-api.mjs`: actual synthesis, concurrent requests,
  cached replay, speeds, polyphones and invalid input.

Local checks on 23 October 2026 also generated ten real requests including 包,
杯子, 谢谢, 学校, 吃饭, 朋友, 的, 行 and 啊, with no clipped PCM samples. Browser checks
played 包 repeatedly and switched through 包子 to 杯 during playback, using the
reference source without an error toast. These checks establish signal integrity
and playback behavior; they are not a human pronunciation/voice-quality review.
