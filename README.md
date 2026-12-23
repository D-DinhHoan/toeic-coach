# Juan's TOEIC Coach

A personal TOEIC trainer that turns my own mistakes into the syllabus. The type itself carries the data: the weight of each word on screen is how well I know it. New words are hairline-thin, mastered words are set in black.

**Live:** https://d-dinhhoan.github.io/toeic-coach/ (add `?demo` to explore with sample data)

![Quick view on a laptop](docs/screenshots/quick.png)

## Why

A placement test (50 sentences, translated English → Vietnamese) scored me at vocabulary 5/10, grammar 6.5/10, adapting to context 5/10, and showed four recurring errors: missing office vocabulary, picking the everyday meaning of words like *board* or *meet*, mixing up active and passive voice, and not recognising fronted structures (*Had I known…*, *Should you…*). Off-the-shelf apps drill generic word lists. This one is built around those four weaknesses, with a target of 600+ before summer 2027.

## What it does

| | |
|---|---|
| **Quick view** | One tap to the next useful thing, chosen by a pure `pickNext` function: due cards → new words → the error tag I miss most (a drill with only that kind of question) → the least practised part, alternating Reading and Listening. |
| **Spaced repetition** | Leitner boxes at 1/2/4/7/15/30 days. Words with an office meaning and an everyday meaning become a multiple-choice card where the everyday meaning is the trap. |
| **Drill** | Short rounds after the daily review: hear the word and pick its meaning, type the word from its meaning, fill the gap in the example sentence with audio. A miss brings the card back tomorrow; a hit changes nothing, because same-day cramming does not help long-term memory. |
| **Grammar** | 16 topics chosen from the placement test, each a three-minute lesson (idea, timeline or contrasting pair, patterns, clues, examples with audio, traps taken from my own mistakes) and 12 exercises that climb from choosing to typing to finding and fixing the error. A miss in Part 5 or 6 links back to the matching lesson. |
| **Reading** | Part 5 (100 sentences), Part 6 (8 passages) and Part 7 (12 sets, single and double documents), each with a Vietnamese translation and an explanation tied to the error tags. |
| **Listening** | Part 2/3/4 read aloud by the device's own voices through the Web Speech API: a different voice per speaker, speed 0.8× / 1× / 1.2×, transcript only after answering. Works offline. |
| **Translation & Writing** | Answers saved on the phone, graded later on the laptop by a local LLM, with a verdict, three scores and a list of errors tagged by type. |
| **Exam room** | A 100-question half test, or a full 200-question test built from two half tests I have not taken yet. Listening plays each recording once in the US or UK voice I pick beforehand (pre-rendered neural speech), shows the time left, and Enter skips the wait once you have answered, Reading runs on a clock (37:30 or 75:00) with the passage and questions side by side. Answers stay hidden until submission, then every question opens with its explanation, translation and audio, next to weak spots by question type and time spent per part. |
| **Mock test sheet** | A timed 200-question answer sheet for tests taken outside the app. It survives a reload, submits itself when time runs out, grades a pasted key, then asks why each miss happened and links to the matching drill. Only letters are stored, never test content. |
| **Progress** | Weekly scores from the baseline, accuracy per part, top error tags, words mastered against a 1,500-word goal, and a Markdown report to hand back to an LLM for the next batch of content. |

| | | |
|---|---|---|
| ![Card review with the everyday-meaning trap](docs/screenshots/review.png) | ![Part 6 passage with filled gaps](docs/screenshots/reading.png) | ![Part 3 transcript after answering](docs/screenshots/listening.png) |
| ![Local AI grading a translation](docs/screenshots/grading.png) | ![Progress dashboard](docs/screenshots/progress.png) | ![Quick view on a phone](docs/screenshots/phone.png) |

## Architecture

```
            phone (PWA, offline)                         laptop (Chrome)
   ┌──────────────────────────────────┐      ┌──────────────────────────────────┐
   │ views/*  ──>  pure modules       │      │ same app + grading queue         │
   │ (DOM)         srs, practice,     │      │      │                           │
   │               quick, drill,      │      │      ▼                           │
   │               report, grader     │      │ Ollama on localhost:11434        │
   │      │                           │      │ (qwen3.5:4b, JSON-schema output) │
   │      ▼                           │      └──────────────┬───────────────────┘
   │ Firestore offline cache ◄────────┼──── sync ───────────┘
   └──────────────────────────────────┘     users/{uid}/cards | attempts | days | meta
```

- **No build step.** Plain HTML, CSS and ES modules, served as static files from GitHub Pages.
- **Offline first.** A service worker precaches the app shell, fonts and all content JSON (cache-first, bumped by `CACHE_VERSION`). Firestore's persistent local cache queues writes while offline and syncs when the network returns.
- **Pure logic, thin views.** Scheduling, set building, next-lesson choice, drill scoring, grading rules and the report live in DOM-free modules with unit tests. Views only render and handle input.
- **Local AI, verified by code.** The model returns JSON constrained by a schema. Code then does what a 4B model cannot be trusted to do:
  - words the learner marks with `?`, or leaves in English, become errors;
  - errors that quote text not in the source are dropped;
  - errors where the learner's wording already matches the reference are dropped;
  - scores are capped by the verdict;
  - for writing, the verdict is computed from a per-task requirement checklist.
- **Data.** Only my own account can read or write `users/{uid}/…` (see `firestore.rules`). The Firebase web config in `config.js` is public by design; security lives in the rules.

## Design

A "variable-font specimen" world: warm paper, near-black ink, one foundry blue for action and progress, and red only to strike a wrong meaning. Roboto Flex's `wght` axis encodes mastery, `wdth` follows word length. Every number and state label is set in JetBrains Mono. Rules are 1px lines, with no cards and no shadows. The phone gets one column; the laptop gets its own layout with a left rail and side panels, not a stretched phone screen. Full system in [DESIGN.md](DESIGN.md).

## Run locally

```
python -m http.server 8000
```

Open http://localhost:8000 (add `?demo` for sample data), or double-click `run.bat` on Windows.

AI grading needs [Ollama](https://ollama.com) on the laptop with `qwen3.5:4b` pulled, and `OLLAMA_ORIGINS` allowing the page's origin. Firebase and Ollama setup are in [docs/setup.md](docs/setup.md) (Vietnamese).

## Test

```
node --test
```

Node's built-in test runner, no dependencies. The tests cover the scheduler, content checks (counts, ids, tags, answers), set building, next-lesson priority, drill scoring, grading rules against invented or nitpicking model output, voice casting and the report.

## Project layout

```
index.html  sw.js  config.js      shell, service worker, app config
css/style.css                     the whole design system in one file
js/                               pure modules (tested) + app.js, store.js
js/views/                         one module per screen
content/                          vocab, grammar, part2–7, translate, writing (JSON)
content/exams/                    half tests, photos, photo sources and audio packs, loaded on demand
scripts/exam-audio.py             renders the exam audio with Kokoro-82M (Apache 2.0), needs Python 3.12, misaki and ffmpeg
scripts/letters/                  the spoken A, B, C, D for each voice, cut from full sentences
tests/                            node --test
spec/  tasks/                     spec, delta specs, plan and task list
```

## Content

All questions, passages, conversations and writing tasks are original, written for this app in the TOEIC formats. None come from ETS material. Part 1 photos are CC0 images from Wikimedia Commons, credited in [photos.json](content/exams/photos.json).

## License

Code: personal project, shared for reference. Fonts: Roboto Flex and JetBrains Mono, both under the SIL Open Font License 1.1.
