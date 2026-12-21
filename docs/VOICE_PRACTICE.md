# Microphone practice

Conversation records real audio with the shared MediaRecorder hook. While recording,
supported browsers stream Mandarin interim text into a draft chat bubble. Interim
updates replace the preview, not append duplicate turns. After Stop, cached local
Whisper AI listens to the actual recording with a five-beam search. No API key is
needed for this second reading. The learner can edit the final text before sending;
if the two readings differ, the browser reading remains available as an alternative.
Each clip is submitted once; retrying recognition does not create a second conversation
turn. A failed local request preserves the browser draft for manual review. Typing
remains available. In AI tutor mode,
the learner bubble appears before waiting for the configured tutor. Replay and re-record
remain available. “Read replies aloud” controls automatic speech for the next
authored guided prompt and successful AI replies. Guided practice works without
an AI provider; the existing optional AI configuration is unchanged.

Shadowing Pronunciation uses the same live preview, recorder and replay controls.
Local AI transcription starts automatically on Stop and shows the recognized Chinese
below the reference, with an alternative browser reading when they differ.
Feedback compares text only, never pronunciation or tone quality. The replay controls
and “Listen to my voice” stay visible while recognition is pending. Automatic
replies do not interrupt an active self-replay.
Live recognition uses `SpeechRecognition`/`webkitSpeechRecognition` with `zh-CN`,
`continuous` and `interimResults`. It may send audio to the browser vendor's speech
service and uses the browser's default microphone, which can differ from a device
chosen for MediaRecorder. The UI discloses this. Unsupported browsers or network/
permission errors retain capture and local AI recognition on Stop. Restarts are
bounded, preserve committed segments, and never outlive the 30-second capture window.
Cancellation detaches callbacks and aborts the recognizer and restart/deadline timers.
References: [interim results](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/interimResults)
and [continuous recognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition/continuous).

Browser microphone permission and a secure context (HTTPS or loopback localhost)
are required. If access is denied or recording is unavailable, typing/reference
playback remain usable. Pending permission can be cancelled. All tracks, timers,
temporary replay URLs and pending requests are released on navigation or reset.

After microphone permission, the learner can choose an available input device.
The input analyser shows activity without routing microphone audio to the speakers.
An unavailable/suspended analyser is labeled separately from an actual zero input
signal. Silent recordings show a microphone warning and skip recognition. Contexts
and animation frames close with capture. Explicit device selection survives the
audio-constraint fallback.

Audio stays in the browser session until transcription starts automatically
after stopping a recording in Conversation or Shadowing. The private authenticated
`POST /api/speech/transcribe` processes it on the application server, then deletes
its temporary directory. No external speech API or model download is used. The
transcript is machine-generated text; guided turns stay transient, while AI text follows
the existing private learner-history rules. Audio is not attached to chat history.

The worker reuses the optional [local import runtime](SHADOWING_IMPORT_SETUP.md):
Python, numpy, faster-whisper, imageio-ffmpeg and cached Whisper small. The default
paths and `SHADOWING_IMPORT_PYTHON` / `SHADOWING_TOOLS_ROOT` overrides are shared.
Translation models, yt-dlp and FFprobe are not needed for microphone transcription.
Missing runtime/model returns an unavailable response; recording/replay/typing
still work. Input is limited to 30 seconds and 8 MiB, one active worker per Node
process, 120 attempts per learner/day and 480 per instance/day. The recognizer is explicitly configured for Mandarin, so short learner phrases
are not rejected by automatic language detection. VAD and no-speech/log-probability
guards reject silent and low-quality segments. Recognition can
mishear short words, names, tones, noise or overlapping speakers. It does not
measure pronunciation, fluency, tone accuracy or the learner's ability.

Checks: `npm run test:speech`, `npx tsx scripts/verify-shadowing-practice.ts`,
`npm run test:backend`, English UI/TypeScript/lint and production build.
`scripts/verify-voice-api.mjs` requires `STUDY_TEST_ORIGIN`,
`SECURITY_QA_CONFIRM_ISOLATED=1` and the optional runtime. It prepares disposable
WAV fixtures under `.cache/voice-practice-qa/` from public original media.
It was run against the isolated database/server using
audio extracted from the project's public original `game-night.mp4`, plus silence
and a 31-second fixture. It covers authentication/CSRF, type/magic/size/duration,
worker exclusion, real Mandarin recognition and completion/cancellation deletion.
Unit/media adapters do not establish actual microphone hardware or human speech
quality. Real hardware permission/input must still be confirmed on the learner's
browser. Production HTTP verification remains deferred.
