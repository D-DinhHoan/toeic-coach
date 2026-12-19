# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Static HTML/CSS/JavaScript (ES modules), no build step, no framework. Installable PWA hosted on GitHub Pages. Firebase Auth + Firestore (CDN ES modules) for sync with offline persistence. Local Ollama (`qwen3.5:4b`) at `http://localhost:11434`, laptop only, for grading. Tests via `node --test`. Decided in spec/SPEC.md (approved 2026-12-19).

## Users

One learner: the owner, a Vietnamese speaker with solid B1 reading, at the edge of B1+. Studies in short, unplanned windows during the day. Aims for TOEIC 600+ by mid-2027 and wants practical workplace English.

## Product Purpose

A personal TOEIC trainer that turns the learner's own mistakes into the curriculum. Success: the three tracked scores (Vocabulary, Grammar, Context-flexibility; baseline 5 / 6.5 / 5) rise week over week, and the learner passes TOEIC at 600+ before summer 2027.

## Positioning

Built around one person's diagnosed weaknesses, not a generic course: office-vocabulary gaps, picking the everyday meaning instead of the office meaning (meet, board, decline, recall), active/passive confusion with "be", and disguised sentence openers (Were it not for, Had…, Provided that, Given, Following). Translation answers are graded by a local AI that explains each error in Vietnamese, like a tutor's marked paper.

## Operating Context

- **Phone, anywhere, often offline:** waiting outdoors in bright sun, class breaks. Opens the app and starts a ~5-minute unit with one tap: flashcard review, new words, sentence structures, a quick read, a short listening item, a few Part 5 questions.
- **Laptop, long sessions at a desk:** Part 6/7 passages, translation with AI grading (including items done on the phone and queued as pending), Writing (optional), progress dashboard.
- Browser: Chrome on both devices.
- Periodic review: learner exports a Markdown progress report; Claude reads it and authors the next content batch.

## Capabilities and Constraints

- Reading (Part 5/6/7 + translation) and Listening (Part 2/3/4, browser speech synthesis with voice and rate choice) are primary; Writing is optional/advanced; no Speaking.
- Leitner spaced repetition, 6 boxes, default 10 new words per day, new words pause when more than 50 cards are due.
- AI grading only on the laptop; on the phone, translations are saved as pending and the reference translation shows immediately. Never lose an answer.
- UI text in Vietnamese; English learning content.
- Install anything locally on drive D, not C.
- Deferred: real exam audio, Part 1 photos, full timed mock test, push notifications.

## Brand Commitments

- Name: **Juan's TOEIC Coach**.
- Voice: a friendly study buddy. Warm and encouraging, but still names the exact mistake and the office meaning. Example: "Gần đúng rồi! *meet* ở đây nghĩa là đáp ứng nha."
- The interface must not look plain or ordinary, on phone or laptop; the laptop gets its own layout, not a stretched phone screen.

## Evidence on Hand

- Placement test and graded result: `docs/placement/bai-test-dau-vao.md`, `docs/placement/ket-qua-cham-bai.md` (22 correct / 15 partial / 13 wrong of 50).
- No logo or brand assets exist yet.

## Product Principles

1. Open and learn in one tap: every unit fits about 5 minutes and survives being interrupted.
2. The learner's own mistakes are the syllabus: weak tags drive what comes next.
3. Office meaning first: every word shows its workplace sense before its everyday sense.
4. Works offline, never loses work.
5. Honest feedback, kindly delivered.

## Accessibility & Inclusion

- Readable in direct sunlight on a phone: high contrast, generous text size.
- Touch targets at least 44px; no horizontal scrolling at 390px.
- Comfortable for long laptop reading sessions.
