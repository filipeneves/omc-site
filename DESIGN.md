---
name: Open Manga Chapters
description: The home of the .omc format, printed as a manga tone sheet in indigo ink on slate.
colors:
  slate: "#0f1115"
  slate-2: "#151826"
  slate-3: "#1c2033"
  code-slate: "#0b0d14"
  rule: "#353b62"
  indigo: "#6366f1"
  indigo-deep: "#4f46e5"
  indigo-press: "#4338ca"
  indigo-hi: "#a5b4fc"
  indigo-pale: "#c7d2fe"
  paper: "#eff1f8"
  paper-2: "#e3e6f2"
  paper-hairline: "#cfd3e4"
  paper-ink: "#12141d"
  paper-edge: "#0b0c12"
  paper-mute: "#4a5068"
  text: "#e8eaf4"
  mute: "#a1a8c3"
  destructive: "#f87171"
typography:
  display:
    fontFamily: "RocknRoll One, IBM Plex Sans, sans-serif"
    fontSize: "clamp(2.3rem, 1.3rem + 2.6vw, 3.7rem)"
    fontWeight: 400
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  headline:
    fontFamily: "RocknRoll One, IBM Plex Sans, sans-serif"
    fontSize: "clamp(1.6rem, 1.2rem + 1.3vw, 2.4rem)"
    fontWeight: 400
    lineHeight: 1.1
  title:
    fontFamily: "RocknRoll One, IBM Plex Sans, sans-serif"
    fontSize: "1.5rem"
    fontWeight: 400
    lineHeight: 1.25
  body:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.65
  body-paper:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "16.5px"
    fontWeight: 400
    lineHeight: 1.7
  label:
    fontFamily: "IBM Plex Sans, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 600
    lineHeight: 1.2
  code:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.6
  caption-mono:
    fontFamily: "IBM Plex Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 600
    lineHeight: 1
    letterSpacing: "0.06em"
rounded:
  none: "0px"
spacing:
  line: "1.5px"
  gutter: "10px"
  page-inset: "max(3vw, 14px)"
  panel: "24px"
  panel-lg: "28px"
  section: "clamp(56px, 8vw, 112px)"
  container: "90rem"
components:
  button-primary:
    backgroundColor: "{colors.indigo-deep}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-primary-hover:
    backgroundColor: "{colors.indigo-press}"
  button-outline:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  button-ghost:
    textColor: "{colors.indigo-pale}"
    rounded: "{rounded.none}"
    padding: "0 20px"
    height: "44px"
  toggle:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.mute}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "44px"
  toggle-on:
    backgroundColor: "{colors.slate-3}"
    textColor: "#ffffff"
  nav-item-current:
    backgroundColor: "{colors.slate-3}"
    textColor: "#ffffff"
    rounded: "{rounded.none}"
    padding: "0 16px"
    height: "44px"
  panel:
    backgroundColor: "{colors.slate}"
    textColor: "{colors.text}"
    rounded: "{rounded.none}"
    padding: "{spacing.panel}"
  paper-window:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "48px"
  code-panel:
    backgroundColor: "{colors.code-slate}"
    textColor: "#dfe3f5"
    typography: "{typography.code}"
    rounded: "{rounded.none}"
    padding: "14px 16px 16px"
  copy-chip:
    backgroundColor: "{colors.slate-2}"
    textColor: "{colors.indigo-pale}"
    rounded: "{rounded.none}"
    padding: "0 12px"
    height: "32px"
  tooltip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "6px 12px"
  dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.paper-ink}"
    rounded: "{rounded.none}"
    padding: "24px"
---

# Design System: Open Manga Chapters

## Overview

**Creative North Star: "The Screentone Sheet"**

The site is printed, not rendered: a manga manuscript page laid out in inked panels on a slate ground, with indigo ink applied as halftone dot screens. Every surface is a panel with one inked edge, panels sit on a 10px gutter, and the page reads as tiers of unequal panels rather than a hero over a card row. Rank is carried by tone density, not by size or hue: a bare panel, a light screen, a heavier screen, and a graded, burnished tone painted dot by dot.

Paper white appears only where the page is cut open: the live sample page, reading columns (specification, library docs), dialogs and tooltips. Code panels go the other way, cut back through to a deeper slate. State is a mark, never a new color: the current item loses a corner to one diagonal stroke, and unreleased items are hatched out. The one moment of motion that belongs to the world is the dissolve: when a language track changes, the old lettering breaks up through a growing dot mask.

The palette is fixed by the product: indigo on slate, matching the apps' Tailwind preset. Everything else (type, line, tone) is in service of reading manga pages and a dense specification comfortably at length.

**Key Characteristics:**
- One inked line weight (1.5px) on every border and panel edge; square corners everywhere.
- Indigo halftone screens at three fixed densities plus a canvas-painted graded tone.
- Paper only inside cut windows; code is a window back to deep slate.
- State marked by a cut corner or by hatching, not by a new hue.
- RocknRoll One lettering over IBM Plex Sans text and IBM Plex Mono code.

## Colors

A cold two-world palette: slate and indigo for the sheet, cool paper and near-black ink for the windows cut into it.

### Primary
- **Screen Indigo** (indigo): the ink of every halftone screen, the graded canvas tone, text selection and the hover border of outlined controls. It is laid as dots far more often than as a flat fill.
- **Press Indigo** (indigo-deep): the single flat fill, reserved for the primary action, the note markers on the sample page, and links, list markers and section numbers on paper. Pressed and hovered, it deepens to **Burnished Indigo** (indigo-press).
- **Highlight Indigo** (indigo-hi): focus outlines, the cut-corner stroke, text links on slate and the one accented line of a display hook.
- **Pale Indigo** (indigo-pale): the inked edge of the primary button, ghost and copy-chip text, inline code on slate.

### Neutral
- **Slate Ground** (slate): page background and the default panel fill.
- **Raised Slate** (slate-2): cards, the copy chip, the "pages" tone swatch.
- **Tone Slate** (slate-3): under a light tone on current or toggled-on items; secondary and muted roles.
- **Code Slate** (code-slate): code panels and the install chip, one step darker than the ground.
- **Ink Rule** (rule): every inked line on slate: panel edges, gutters, dividers, input borders, the hatch stroke.
- **Sheet Text** (text) and **Muted Text** (mute): body copy and secondary text on slate.
- **Paper** (paper) and **Paper Shade** (paper-2): cut windows; paper-2 holds inline code and character strips inside them.
- **Paper Ink** (paper-ink), **Paper Mute** (paper-mute), **Paper Hairline** (paper-hairline): text, secondary text and table hairlines on paper.
- **Window Edge** (paper-edge): the near-black inked edge on every paper window, dialog and tooltip.

### Named Rules
**The Density Rule.** Tone density, not hue or size, ranks a surface: bare, then 10% screen, then 30%, then 60%, then a graded painted tone. A new emphasis level means a denser screen, never a new color.

**The Paper Window Rule.** Paper white appears only as a window cut through the slate (sample page, reading column, dialog, tooltip). It is never a page background or a decorative card fill.

## Typography

**Display Font:** RocknRoll One (with IBM Plex Sans, sans-serif)
**Body Font:** IBM Plex Sans (with system-ui, sans-serif)
**Label/Mono Font:** IBM Plex Mono (with ui-monospace, monospace)

**Character:** RocknRoll One is a rounded, hand-lettered face from the Japanese sign and manga tradition, set at a single weight (400); Plex Sans carries all reading and controls with a technical, even color; Plex Mono carries code, file names and track tags.

### Hierarchy
- **Display** (400, clamp(2.3rem–3.7rem), 1.02, -0.02em): the home hook and page titles (page titles run to 3.8rem at 1.05 / -0.015em), set one sentence per line when it is a statement.
- **Headline** (400, clamp(1.6rem–2.4rem), 1.1): section heads on slate; on paper, h2 runs clamp(1.6rem–2.1rem) at 1.15.
- **Title** (400, 1.5rem): panel titles; smaller panel heads drop to 1.125rem (text-lg).
- **Body** (Plex Sans 400, 16px, 1.65): text on slate; ledes cap at 60ch.
- **Body on paper** (16.5px, 1.7, 64ch measure): the reading column; h3 on paper is Plex Sans 700 at 1.15rem.
- **Label** (Plex Sans 600, 14–15px): nav items, buttons (14px), toggles.
- **Code** (Plex Mono 400, 13.5px, 1.6): code panels and the install line.
- **Caption** (Plex Mono 600, 12px, 0.06em, uppercase): code panel captions and table column heads only.

### Named Rules
**The Single Lettering Weight Rule.** RocknRoll One is used at 400 only, on slate or paper headings; it never sets body text, buttons or labels.

**The Margin Numbers Rule.** Specification sections are numbered §1–§10 in Press Indigo with tabular figures; from 1280px the numbers hang in the margin column, right-aligned against the heading.

## Layout

The page is a 90rem manuscript sheet inset by max(3vw, 14px). Panels sit on a 10px gutter (`--gutter`), and sections are separated by clamp(56px, 8vw, 112px). Panels pad 24px, 28px from md up.

Composition is tiers of unequal panels (for example a 7/5 split on a 12-column grid), not rows of equal cards. Two panels in one tier may share a slanted gutter: from 1024px they are clipped on a 48px diagonal with the rule color showing through as the gutter line. Below 1024px the slant flattens to straight panels.

The home first viewport is one manga page: from 768px the sample page panel takes the full fold height (clamp(38rem, 100svh - 81px, 62rem)) on the right, width derived from the page aspect ratio (720:1020), with stacked panels on the left. From 768px to 1023px it rebalances to two equal columns; on phones it stacks hook, sample page, track chips.

Long pages (spec, tooling, mobile) pair a sticky "On this page" contents panel with a paper reading column padded 20px / 32px / 48px across breakpoints. The header is sticky at 76px scroll padding, with a 95% slate fill and a 6px backdrop blur. Narrow screens (≤640px) restack paper tables into labelled rows.

## Elevation & Depth

The sheet is flat. Depth is conveyed by ink and tone: an inked edge separates panels, a denser screen raises emphasis, and paper windows read as cut openings rather than lifted cards. Code panels sink one step darker than the ground.

### Shadow Vocabulary
- **Dialog drop** (`box-shadow: 0 24px 48px -16px rgb(0 0 0 / 0.75)`): the paper dialog only, so a window lifted off the sheet separates from the dimmed page beneath.
- **Marker lift** (`box-shadow: 0 2px 6px rgb(0 0 0 / 0.45)`): note markers placed over the sample page artwork only, for legibility against busy art.

### Named Rules
**The Flat Sheet Rule.** Panels, buttons, toggles and chips carry no shadow at rest or on hover. Emphasis is a tone step; only the modal dialog, and markers sitting on page artwork, cast a shadow.

## Shapes

Every corner is square (`--radius` and every Tailwind radius token resolve to 0px). Every border is one inked line, 1.5px (`--line-w`), in Ink Rule on slate and Window Edge or Paper Ink on paper; 1px appears only as the hairline inside paper (table rows, inline code, note boxes).

Three recurring marks carry state and structure:
- **The cut corner:** a 14px corner removed from the top-right by one 1.5px diagonal stroke in Highlight Indigo, its ground color matched to the surface beneath (`--cut-ground`). It marks "you are here": the current nav item, the current page thumbnail, the on state of a toggle, the current tooling tab.
- **The hatch:** -45° lines in Ink Rule every 6px over a muted label. It marks unreleased items (none at present) and is paired with a "Soon" tag and `aria-disabled`.
- **The slanted gutter:** a 48px diagonal clip shared by two panels of one tier.

The only round forms are the note markers placed on the sample page artwork, which follow the manga page's own convention for annotation.

## Components

### Buttons
Inked panels: square, 1.5px edge, 44px minimum height.
- **Shape:** square (0px), 1.5px border.
- **Primary:** Press Indigo fill, white 14px/600 label, Pale Indigo edge, 20px inline padding; large size 48px tall, 24px padding, 16px label. One per panel.
- **Hover / Focus:** primary deepens to Burnished Indigo and presses 1px down on active; focus is a 2px Highlight Indigo outline offset 2px. Transitions are 150ms ease-out on background, border and color only.
- **Outline:** slate fill, Ink Rule edge; hover turns the edge Screen Indigo and lays a 10% screen.
- **Ghost:** transparent edge, Pale Indigo text; hover draws the Ink Rule edge and a 10% screen.
- **Link:** Highlight Indigo, underlined at 4px offset; hover goes white.

### Toggles and track chips
A tone step. Off is bare slate with Muted Text; hover lays a 10% screen and lifts the text; on switches to Tone Slate under a 10% screen, a Screen Indigo edge, white text and the cut corner. 44px minimum, 12px padding; track tags set in Plex Mono 13px.

### Cards / Containers (panels)
- **Corner Style:** square.
- **Background:** Slate Ground, optionally a tone screen or a painted graded tone behind the content.
- **Shadow Strategy:** none (see The Flat Sheet Rule).
- **Border:** 1.5px Ink Rule.
- **Internal Padding:** 24px, 28px from md.

### Paper window
The reading surface: Paper fill, Paper Ink text, 1.5px Window Edge. Inside, prose holds a 64ch measure, square list markers in Press Indigo, inline code on Paper Shade with a hairline, tables with an inked header rule and hairline rows, and a definition grid ruled top and bottom in Paper Ink. Translator-style asides sit on a faint 6px dot screen inside a hairline box. Code panels inside paper keep their dark ground and take a Paper Ink edge.

### Code panel and copy chip
Code Slate ground under a 1.5px rule; a caption bar in Plex Mono 12px/600 uppercase carries the language and a copy chip. Syntax colors are cool and soft (indigo-hi keywords, amber strings, violet keys, rose numbers, sky functions, muted italic comments). The copy chip is 32px tall on Raised Slate with Pale Indigo text; hover turns its edge Screen Indigo and lays a fine 5px screen. The install chip on the home page is the same chip fused to a single-line code well.

### Navigation
Sticky header on a 95% slate fill with a 1.5px bottom rule. Wordmark in RocknRoll One 19px beside the 34px app icon. Items are 44px tall, Plex Sans 15px/600: bare at rest, Ink Rule edge plus 10% screen on hover, and the current page gets Tone Slate, a 10% screen, a Screen Indigo edge and the cut corner. Unreleased items are hatched with a "Soon" tag (11px/600 uppercase, 0.04em, Ink Rule box). On phones the nav wraps to a full-width row under the wordmark.

### Dialog, tooltip, sheet
Dialogs and tooltips are paper windows: Paper fill, Paper Ink text, 1.5px Window Edge, square. The dialog carries the only shadow in the system and a 44px close target. Tooltips are 12px/500, padding 6px 12px, with a paper arrow. Sheets stay on slate with an Ink Rule edge on their open side.

### Graded tone (signature)
A canvas painted behind a panel's content: dots on an 8px pitch set on a 45° grid, radius stepping with a ramp (top-left, right edge, bottom band, bottom-left), worn back along a noisy, burnished edge in Screen Indigo at 0.88 alpha. Used behind the hook panel, page headers and the closing statement. The ramp keeps text areas clear.

### Dissolve (signature motion)
When the language track changes, the old lettering layer is masked through a 9px dot grid whose dots grow from 0 to 7px over 520ms on cubic-bezier(0.16, 1, 0.3, 1). Under reduced motion it completes in 1ms.

## Do's and Don'ts

### Do:
- **Do** draw every border and panel edge at 1.5px, square-cornered, in Ink Rule on slate and Window Edge on paper.
- **Do** rank emphasis with tone density: bare, 10%, 30%, 60%, then a graded painted tone.
- **Do** mark the current item with the cut corner, and unreleased items with the hatch plus a "Soon" tag.
- **Do** keep paper inside cut windows (sample page, reading column, dialog, tooltip) and keep code panels dark even inside paper.
- **Do** keep controls at 44px minimum height with a 2px Highlight Indigo focus outline offset 2px.
- **Do** lay panels on the 10px gutter in unequal tiers; use the 48px slanted gutter only between two panels of one tier.

### Don't:
- **Don't** introduce rounded corners on panels, buttons, toggles, chips, dialogs or tooltips.
- **Don't** signal state with a new hue; use the cut corner, a tone step or the hatch.
- **Don't** add shadows to panels, buttons or chips; the paper dialog's drop and the marker lift over artwork are the only ones.
- **Don't** set body text, buttons or labels in RocknRoll One, or use it at any weight but 400.
- **Don't** use paper as a page background or a decorative card fill.
- **Don't** introduce colors outside the indigo-on-slate palette and its paper windows, except the code syntax colors inside code panels.
