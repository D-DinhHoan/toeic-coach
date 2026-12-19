---
version: 1
slug: "index-html"
primary_target: "index.html"
related_targets: []
---

Scope: app shell + "Học nhanh" home (index.html), all later views inherit it. Mode: Operate.
Audience/job: one learner, phone outdoors in sun and in class breaks, laptop for long sessions; open → start a ~5 min unit in one tap.
Constraints: Vietnamese UI copy, friendly-buddy voice; 44px targets; no horizontal scroll at 390px; offline PWA; laptop gets its own layout.
Memorable moment: a word's ink weight is its mastery; answering "Nhớ" visibly thickens the word.
Open: exact desktop rail labels finalize in T7+.

## Direction contract

THESIS: The weight of a word is how well you know it. Refuses the category default: mascot gamification (streak flames, chunky green buttons, gems) and the grey SaaS card list.

OWN-WORLD: Type-foundry specimen. Paper #FAFAF8, ink #0D0D0D, foundry blue #1E40AF, surface #F0F0EE, divider #D8D8D6, muted #B7BEC8; wrong-meaning red #C8281E only on struck everyday meanings. Roboto Flex variable (wght/wdth/opsz) for display and body; JetBrains Mono uppercase 11–12px for labels, codes and readouts ("HỘP 2/6", "WGHT 380"). 1px ink rules, corners ≤ 2px, faint column hairlines on wide screens, glyph-cell grids.

STORY: Learner opens the app, sees the next unit and its key word set huge, reads the office meaning, taps Học ngay, and over days watches words thicken from hairline to black as they are mastered.

FIRST VIEWPORT: Phone 390: 1px-ruled header (name left, mono "168 NGÀY · 600+" right); the next word at ~150px, wght from its Leitner box; read-only mastery axis under it with numeric ends (150 / 900); mono readout row (code · box · wght · due count) under the axis; office-meaning line with the everyday meaning struck in red; full-width primary bar "Học ngay · 4 phút →"; 3×2 glyph-cell grid of today's words weighted by box, done ones struck blue; bottom 5-tab nav with blue active bar. Desktop 1440: left mono nav rail; centre stage with giant word and vertical axis; right "axis controls" panel holding the three scores as readout sliders and the pending-grading count; full-width word grid below.

FORM: variable-font-specimen, challenger leading the bolder re-roll (round 2, lead by deal order); seed: seed:611d61db6d045c1e. Signature move: font-variation wght mapped from mastery (new 150, box 0→200 … box 5→900; wdth condenses long words before size shrinks), animated on answer with damped 400ms interpolation; reduced motion snaps.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance


DEVIATIONS (recorded after finish review 1): the mono readout row sits under the axis, not above the word, because the craft floor bans an eyebrow above a heading. Phone bottom-tab labels stay in Roboto Flex at 11.5px for Vietnamese diacritic legibility in sun; the desktop rail uses mono caps as contracted.
