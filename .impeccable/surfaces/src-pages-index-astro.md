---
version: 1
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/pages/spec.astro","src/pages/tooling.astro","src/pages/mobile.astro"]
---

# Home (src/pages/index.astro) and docs routes

Mode: Persuade on the home page; Read on /spec; Read/Operate on /tooling and /mobile.
Audience: scanlators and translators, app developers, manga readers, publishers. Job: understand that one .omc file carries a raw page plus every language track and renders the same everywhere, then take their route: read the spec, try the JS library, or pick a mobile SDK.
Proof: the live sample chapter, generated in the browser by @nelen/omc-js, with track switching, note markers, tap-to-read dialogs and the learner view. No invented adoption, users or quotes.
Constraints: shadcn/ui components on Astro + React islands + Tailwind, static output for GitHub Pages; indigo #6366f1 on slate #0f1115; full spec §1–§10 with stable anchors; playground with local files only.

## Direction contract

THESIS: The site is a cut-and-burnished manga tone sheet: the page *is* a manuscript page with panel gutters, never a split hero over a card row. The live sample page is the largest panel on screen, read at reading scale.

OWN-WORLD: Slate #0f1115 ground. Indigo ink laid as halftone dot screens at three densities (10 / 30 / 60 %); tone density, not size or hue, ranks surfaces. Paper white only inside cut windows: the sample page and the reading columns (spec, library docs); code panels are windows cut back through to deep slate. One inked line weight (1.5px) for every border and panel edge, square corners, 10px gutters. shadcn atoms are re-skinned in this vocabulary: buttons are inked panels filled with tone, tabs step in tone density, the active item carries a cut corner over a light tone.

STORY: A visitor sees a real chapter page, flips English / Raw / Learner, taps a note, and watches the matching manifest lines change beside it. They believe one file carries every language without substitution, and leave through Spec, JavaScript, or Mobile.

FIRST VIEWPORT: One manga page filling the fold. Down the right, a tall panel holds the live sample page at the full height of the viewport, with a strip of page thumbnails under it (the current one marked with the cut corner). On the left, stacked panels: the hook set one sentence per line, "One chapter. / Every language. / One file.", over a burnished graded tone; the lede with Read the spec (primary), the install copy chip and Open your own file; the track chips in one row; and the live manifest excerpt for the current track and page, with the spec facts in its footer. On phones: hook, then the sample page, then the track chips.

FORM: Screentone print, candidate 5 of 7 on the ordered list; seed:b662a5d9c1febd92. Raises: spec sections numbered §1–§10 in a strict margin column (from the folding-sequence world); state is a mark not a hue (the current item has a cut corner, unreleased items are hatched out) (from the cutting bench); one ink weight everywhere (from the j-card). Signature interaction: switching tracks dissolves the lettering layer through a growing dot mask.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
