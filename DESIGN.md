---
name: Juan's TOEIC Coach
description: A variable-font specimen where a word's ink weight is how well you know it.
colors:
  paper: "#FAFAF8"
  ink: "#0D0D0D"
  ink-2: "#4A4A47"
  foundry-blue: "#1E40AF"
  foundry-blue-deep: "#17338C"
  surface: "#F0F0EE"
  divider: "#D8D8D6"
  muted: "#B7BEC8"
  struck-red: "#C8281E"
typography:
  display:
    fontFamily: "Roboto Flex, system-ui, sans-serif"
    fontSize: "min(156px, fit-to-width)"
    fontWeight: 400
    lineHeight: 0.84
    letterSpacing: "-0.04em"
    fontVariation: "\"wght\" 150..900 (from mastery), \"wdth\" 75..125 (from word length), \"opsz\" 144"
  headline:
    fontFamily: "Roboto Flex, system-ui, sans-serif"
    fontSize: "22px"
    lineHeight: 1.2
    letterSpacing: "-0.01em"
    fontVariation: "\"wght\" 760, \"wdth\" 100, \"opsz\" 22"
  title:
    fontFamily: "Roboto Flex, system-ui, sans-serif"
    fontSize: "20px"
    lineHeight: 1.35
    fontVariation: "\"wght\" 440, \"opsz\" 20"
  body:
    fontFamily: "Roboto Flex, system-ui, sans-serif"
    fontSize: "17px"
    lineHeight: 1.5
    fontVariation: "\"wght\" 420, \"opsz\" 17"
    fontFeature: "tnum"
  brand:
    fontFamily: "Roboto Flex, system-ui, sans-serif"
    fontSize: "16px"
    letterSpacing: "-0.01em"
    fontVariation: "\"wght\" 780, \"wdth\" 112, \"opsz\" 16"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "11.5px"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.06em"
  readout-value:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "26px"
    fontWeight: 600
    letterSpacing: "-0.02em"
rounded:
  hairline: "1px"
  sm: "2px"
  knob: "50%"
spacing:
  pad-phone: "20px"
  pad-tablet: "32px"
  pad-desktop: "40px"
  nav-height: "68px"
  rail-width: "240px"
  rail-nav-offset: "168px"
  panel-width: "380px"
components:
  button-primary:
    backgroundColor: "{colors.foundry-blue}"
    textColor: "{colors.paper}"
    rounded: "{rounded.sm}"
    padding: "0 18px 0 20px"
    height: "58px"
  button-primary-hover:
    backgroundColor: "{colors.foundry-blue-deep}"
  button-primary-active:
    backgroundColor: "{colors.ink}"
  nav-tab:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink-2}"
    height: "{spacing.nav-height}"
  nav-tab-active:
    textColor: "{colors.ink}"
  glyph-cell:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "12px 10px 10px"
    height: "92px"
  glyph-cell-hover:
    backgroundColor: "{colors.surface}"
  demo-tag:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    typography: "{typography.label}"
    padding: "2px 6px"
  pending-card:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    padding: "16px"
---

# Design System: Juan's TOEIC Coach

## Overview

**Creative North Star: "The Type Specimen"**

The app is a foundry specimen sheet for one learner's vocabulary. Every word is set in Roboto Flex, and its weight axis carries its mastery: a new word is a 150 hairline, a word in Leitner box 5 is 900 black. The hero word is set huge, the day's words sit in a ruled glyph-cell grid, and scores read like axis sliders on a type tester. Mastery is shown by the type itself, not by badges or streak flames.

The material is paper and ink: flat warm-white paper, near-black 1px rules, a single foundry blue for action and progress, and JetBrains Mono uppercase for every code, count and readout. Density is calm on the phone (one word, one action, one grid) and spreads on the laptop into a left mono rail, a centre stage with a vertical axis, and a right readout panel over faint 12-column hairlines.

Motion has one job: when a view settles, the hero word's `wght` interpolates from 100 to its mastery value and the axis knob travels with it, over 0.9s on a long damped ease. Reduced motion snaps.

Everything else is quick ink on still paper, 0.25–0.4s on the same ease: a tab slides in from its side while the blue nav mark travels to it; the next question enters from the right; a chosen or right answer fills with blue ink; a wrong one takes a heavy red strike that thins to 2px; explanations settle 10px upward. Paper rules never move, nothing bounces, and no input waits for motion. Shared code lives in `js/motion.js` and the keyframes above the reduced-motion block in `css/style.css`.

**Key Characteristics:**
- Variable-font axes as data: `wght` from mastery, `wdth` from word length, `opsz` from size.
- Paper, ink and one blue; red only for a struck wrong meaning.
- 1px ink rules and ≤2px corners; no shadows.
- Mono uppercase readouts for every number, code and state label.
- Glyph-cell grids instead of card lists.

## Colors

A specimen-sheet palette: warm paper, near-black ink, one saturated foundry blue, and a single red reserved for the meaning you must not use.

### Primary
- **Foundry Blue** (foundry-blue): the one action and progress color. Used on the primary bar, axis fills and knobs, the active nav bar and icon, the blue strike on done words, selection, focus rings and caret, and the due-count in the readout.
- **Deep Foundry Blue** (foundry-blue-deep): hover state of the primary bar only.

### Tertiary
- **Struck Red** (struck-red): only on the struck everyday meaning inside the office-meaning line ("Không phải ~~gặp~~ nha"). Nowhere else.

### Neutral
- **Specimen Paper** (paper): page, header, nav, cells; also text on blue.
- **Press Ink** (ink): text, structural 1px rules (header, nav, cell grid, stage divider, rail edge), active-press state of the primary bar, the demo-data chip.
- **Proof Grey** (ink-2): secondary text, mono readouts, inactive nav labels.
- **Tester Surface** (surface): hover fill on cells and desktop rail links.
- **Hairline** (divider): soft section dividers, axis track, desktop column hairlines.
- **Muted Steel** (muted): scrollbar thumb only.

### Named Rules
**The Two Worlds Rule.** The paper world above is the base and must stay intact when the custom look is off. With `html[data-look]` on, `js/look.js` rewrites the same variables from the two colors the user picked: main and the nav become edge-to-edge sheets of glass over a wallpaper, split by the same 1px line, with no gaps or rounded corners; guide lines go away, text sits directly on the sheet. Accent, secondary text and glass opacity are computed for at least 4.5:1, so never hard-code a color, never set opacity on text, and use `--on-blue`, `--on-ink`, `--knock`, `--bar`, `--line`, `--hint` instead of reusing `--paper` or `--ink` for those jobs. No effects in the exam room.

**The One Blue Rule.** Foundry Blue is the only accent of the paper world; anything interactive or progressing is blue, nothing decorative is.

**The Red Strike Rule.** Red appears only as a struck-through wrong meaning. It is never a warning color, badge or button.

## Typography

**Display Font:** Roboto Flex (with system-ui, sans-serif), self-hosted, `wght` 100–1000, `wdth` 25–151.
**Body Font:** Roboto Flex, same file.
**Label/Mono Font:** JetBrains Mono (with ui-monospace), 400–700.

**Character:** One variable family does everything by moving its axes; the mono is the specimen sheet's annotation hand. Body numerals are tabular.

### Hierarchy
- **Display** (wght 150–900 from mastery, phone up to 156px, desktop up to 232px, coming-soon titles 120/180px; line-height 0.84; -0.04em): the hero word and view titles. Size fits the word to the column: `min(cap, available width / (len × fit × wdth))`, where `fit` grows with `wght` (bold glyphs are wider). `wdth` never goes below 75: narrower hairline words were unreadable. English words use -0.02em tracking.
- **Headline** (wght 760, 22px): section heads ("Từ hôm nay", "Điểm của bạn").
- **Title** (wght 440, 20px phone / 24px desktop, line-height 1.35, max 34ch): the office-meaning line; bold runs at wght 760.
- **Body** (wght 420, 17px, line-height 1.5): running text; supporting copy at 15–18px in Proof Grey, max 52ch.
- **Brand** (wght 780, wdth 112, 16px phone / 19px desktop): app name only.
- **Label** (JetBrains Mono 500, 11.5px, 0.06em, uppercase): readouts, codes, cell states, section-head annotations, desktop rail links (12.5px). Cell states at 10.5px.
- **Readout value** (JetBrains Mono 600, 26px): score numbers.

### Named Rules
**The Weight Is Data Rule.** Display weight is never chosen for style: it comes from the mastery map (new 150; box 0–5 → 200, 340, 480, 620, 760, 900). Width condenses long words before size shrinks (`wdth = clamp(25, 155 − 11 × length, 125)`).

**The Mono Readout Rule.** Every number, code, count and state label is mono uppercase. Readouts sit beside or below what they annotate, never as an eyebrow above a heading.

**The Diacritic Rule.** Phone tab labels stay in Roboto Flex (11.5px, wght 480, wdth 92) rather than mono caps so Vietnamese diacritics stay legible in sun.

## Layout

Single column on phone: sticky ruled header (brand left, mono countdown right), stage, word grid, score panel, then a fixed 5-tab bottom nav (68px plus safe area). Side padding 20px, 32px from 640px, 40px from 1024px.

From 1024px the shell becomes a fixed 240px left rail: the header pins to its top, the nav fills it below with 168px top padding, and a full-height fixed 1px ink line at x=239 separates it from the content (which is offset by 240px padding). Only `<main>` carries the faint 12-column hairlines (Hairline, 1px). The home view splits into a stage (giant word plus a 56px vertical axis) beside a 380px readout panel, with the full-width word grid below behind a 1px ink rule.

The glyph-cell grid runs 3 columns on phone, 4 from 640px, 6 from 1024px, and is padded with empty ruled cells so the last row is always complete. Cells are 92px tall on phone, 120px on desktop. Targets are at least 44px. No horizontal scroll at 390px.

## Elevation & Depth

Flat. There are no shadows; depth comes from 1px rules (ink for structure, Hairline for soft dividers) and the Tester Surface fill on hover. The only `box-shadow` in the build is the 1px blue ring around axis knobs, which is a stroke, not elevation.

### Named Rules
**The Ruled-Not-Lifted Rule.** Separate things with a 1px rule, never with a shadow or a floating card.

**The Knockout Rule.** Text never sits on a column hairline. Text blocks over `<main>` carry a paper fill so the hairlines stop at them: the readout and meaning line shrink to their text (`width: fit-content`), section-head children, score rows, the pending card and the coming-soon copy and list are all paper-backed.

## Shapes

Square. Corners are 0 except the primary bar (2px) and focus outlines (1px). The only round shapes are axis knobs: 16px circles in blue with a 3px paper border and a 1px blue ring. Grids are drawn as shared 1px ink borders (top/left on the grid, right/bottom on each cell) so lines never double. Icons are 24-grid line SVGs at 22px, 1.6 stroke, round caps; active icons go to 2.2 stroke.

## Components

### Buttons
Confident and flat, like a specimen's call-out bar.
- **Shape:** nearly square (2px).
- **Primary:** Foundry Blue bar, paper text at 18px wght 720 wdth 104, min 58px tall, label left, mono card count and arrow right. Full width on phone; inline, min 360px on desktop.
- **Hover / Active:** Deep Foundry Blue on hover, Press Ink on press; 0.2s background transition. Focus is the global 2px blue outline at 3px offset.

### Glyph Cells
The signature grid of today's words.
- **Style:** ruled 1px ink cells on paper; the word set at its mastery weight and length-derived width (23px phone, 30px desktop). Width condenses first (floor `wdth` 25); only then is the size measured down 1px at a time until it fits (floor 12px). A mono state label ("HỘP 2", "MỚI", "XONG") sits at the bottom.
- **State:** hover fills Tester Surface; done words go Proof Grey with a 2px Foundry Blue strike.

### Mastery Axis
A read-only slider with ends labelled "Mảnh 150" and "900 Thuộc" (mono caps): 2px Hairline track, blue fill and blue knob at the word's real weight, `(wght − 150) / 750`, so a box-0 word (200) already sits a notch off the hairline end. Horizontal under the word on phone; vertical beside it on desktop (fill rises from the bottom). Fill and knob move with the word's weight on the same 0.9s ease.

### Score Readouts
Three rows ruled at the top (first rule ink, the rest Hairline): label left, mono value right, a full-width axis track with a 1px ink tick at the baseline score, and a mono note with the delta (positive delta in blue).

### Cards / Containers
- **Pending card:** 1px ink border, 16px padding, 0 radius, headline at 18px wght 740 and supporting text in Proof Grey 15px. The empty state drops the border to Hairline.

### Status Tags
- **Demo tag:** a static mono label in the header ("Dữ liệu mẫu"), Press Ink fill, paper text, 10px, 2px 6px padding, no radius. Shown only when demo data is loaded.
- **Coming-soon rows:** ruled list rows with the item left and a Proof Grey mono status right ("Sắp có · bước N").

### Navigation
- **Phone:** fixed bottom bar, 5 equal tabs, 1px ink top rule; icon over label; inactive Proof Grey, active Press Ink at wght 820 with a blue icon and a 3px blue bar on the top edge that scales in over 0.35s.
- **Desktop:** fixed left rail of mono uppercase links (12.5px, 52px tall), hover fills Tester Surface, active gets a 3px blue bar on the left edge.

## Do's and Don'ts

### Do:
- **Do** drive display `wght` from the mastery map (150, then 200–900 by box) and `wdth` from word length; never pick a weight by taste.
- **Do** use 1px ink rules for structure and Hairline for soft division.
- **Do** set every number, code and state in JetBrains Mono uppercase at 10.5–12.5px.
- **Do** keep corners at 0–2px and grids ruled with shared borders.
- **Do** give any text block placed over the column hairlines a paper fill, sized to its text where it is a single line.
- **Do** animate weight changes with `cubic-bezier(.16, 1, .3, 1)` over 0.9s and snap under reduced motion.

### Don't:
- **Don't** add shadows, floating cards or rounded pill buttons.
- **Don't** use a second accent; red is only for a struck wrong meaning.
- **Don't** add mascot gamification: streak flames, gems, chunky green buttons.
- **Don't** fall back to a grey SaaS card list for words; use glyph cells.
- **Don't** put a mono label above a heading as an eyebrow.
