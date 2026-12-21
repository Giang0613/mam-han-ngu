# Conversation practice catalog

Revision: 2026-10-25. There are 32 original practice scenarios and 122 prompted
exchanges. Each scenario has a communication goal, setting, Chinese prompts,
contextual pinyin, Vietnamese/English meanings and example Chinese replies.
The six original IDs and prompts are retained so existing tutor history remains
addressable. The unused answer-fragment fields were removed: guided replies are
open practice, not keyword-graded answers, and do not award completion/XP.

`src/lib/conversation-scenarios.json` is the single content catalog, shared by the
picker, guided player, tutor API and authored pronunciation lookup. The small
typed module provides accent-insensitive search across titles, settings, goals,
Chinese/pinyin and sample replies, plus filtering by the app's eight stages.
Filtering the catalog does not reset an ongoing conversation or microphone draft.
Changing scenario explicitly resets the transient practice session as before.

## Pedagogical progression

These are internal practice stages, not an official HSK mapping. Suggested
prerequisites are cumulative and are guidance, not locked access or placement.

| Stage | Suggested prerequisites | Communication tasks and reusable language |
| --- | --- | --- |
| 1 | Pronouns, basic questions, numbers/time | Introductions, classmates, family and daily routines; 是、有没有、几点 |
| 2 | Stage 1 questions and simple preferences | Café, bubble tea, clothing and fruit; 要、还是、多少、量词 |
| 3 | Locations, prices and times | Directions, lunch, weekend plans and taxi rides; 在、离、如果 |
| 4 | Preferences, scheduling and requests | Student clubs, cinema, gaming and food delivery; 想、需要、分工 |
| 5 | Describing a problem and asking follow-up questions | Travel changes, hotel stays, exchanges and booking an appointment; 预订、换、确认 |
| 6 | Reasons and linked multi-clause replies | Internships, group projects, apartment viewings and misunderstandings; 先…再、如果、调整 |
| 7 | Expressing opinions and comparing alternatives | Study advice, social media, travel budgets and green events; 关键是、考虑、建议 |
| 8 | Qualified opinions and clarifying assumptions | Remote work, AI-assisted learning, collaboration and cross-cultural communication; 根据、是否、共识 |

Each prompt is followed by a model reply the learner may listen to, reuse or
replace with a personal response. The goal is to perform the named communication
task; completing the chat sequence does not establish independent mastery.
Appointment/financial/workplace scenarios are fictional language practice, without
clinical, legal or investment advice. Cross-cultural examples focus on clarifying
individual meaning rather than assigning traits to nationalities.

## Editorial status and verification

AI-assisted original drafts, structurally and linguistically inspected by the
coding agent on 2026-10-25; no human teacher or acoustic review is claimed. The
interface displays that status. Retain it until a reviewer checks naturalness,
scope, pinyin, translations and actual generated audio. Pinyin keeps lexical
tones; connected-speech tone changes belong to the audio/coaching layer.

`npm run test:conversation` checks all fields, stable original IDs, unique IDs,
four scenarios per stage, NFC text, per-character pinyin parsing and multilingual
search/filter behavior. English UI checks cover labels and bilingual fields.
Browser checks cover searching, stage filtering, switching scenarios, suggested
replies, reaching the end of a new conversation and resetting it in Vietnamese
and English. See `VOICE_PRACTICE.md` for unchanged recording/transcription limits.
No new AI provider or learner-storage migration is required.
