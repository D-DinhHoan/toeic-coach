# Juan's TOEIC Coach

A personal TOEIC trainer that turns my own mistakes into the syllabus. The weight of each word on screen is how well I know it: new words are hairline-thin, mastered words are set in black.

**Live:** https://d-dinhhoan.github.io/toeic-coach/

- Installable PWA, works offline on the phone.
- Progress syncs between phone and laptop through Firebase (Google sign-in, Firestore offline cache).
- Translations are graded on the laptop by a local LLM (Ollama, `qwen3.5:4b`), with errors tagged by type.
- Plain HTML, CSS and JavaScript modules. No build step.

## Run locally

Double-click `run.bat`, or:

```
python -m http.server 8000
```

Open http://localhost:8000 (add `?demo` for sample data).

## Test

```
node --test
```

Setup details (Firebase, Ollama) are in [docs/setup.md](docs/setup.md). The spec and plan live in [spec/](spec/) and [tasks/](tasks/).

Work in progress.

Fonts: Roboto Flex and JetBrains Mono, both under the SIL Open Font License 1.1.
