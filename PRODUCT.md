# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Astro with React islands, styled with Tailwind and shadcn/ui (the owner asked for shadcn for the theme and UI). Built as static files and deployed to GitHub Pages from its own repository, which the owner creates. Interactive parts (the live sample page, the playground, dialogs) are React islands; the specification is pre-rendered HTML.

## Users

The site serves four audiences, all confirmed by the owner:

- **Scanlators and translators** who letter and translate chapters and want to know what the format can hold and which tools produce `.omc` files.
- **App developers** building readers or tools, who need the specification, the JavaScript library and the Android and iOS/iPadOS SDKs.
- **Manga readers** who want to read `.omc` chapters and need to know where to get a reader.
- **Publishers** deciding whether to distribute official translations as `.omc`.

## Product Purpose

The home of Open Manga Chapter (`.omc`), a container format for one manga chapter: page scans, typeset translations in any number of languages, translator notes, covers and the fonts to render them, in a single self-describing archive that is cheap to read on low-power and E-Ink devices. The site publishes the specification (1.0.0), demonstrates the format live in the browser, and points to the libraries and apps that read and write it. Success: a visitor from any of the four audiences understands what `.omc` is for them and reaches the right next step (read the spec, try a file, install a library, get a reader).

## Positioning

- One archive carries the untouched scan plus every language as a separate layer of masks and lettering. A missing translation is never replaced by another language.
- A learner view letters the original text back into the balloons, with furigana for Japanese and readings filtered by school grade.
- The text layout profile is specified exactly, and the JavaScript, Android and Swift libraries produce bit-identical layouts and byte-identical archives, so a chapter looks the same in a browser, on Android and on an iPad.
- Open: the specification is CC BY 4.0; the libraries and SDKs are MIT.

## Operating Context

- Specification 1.0.0 is the first public release (internal versions before it are not published).
- Libraries: JavaScript `@nelen/omc-js` (npm, repo github.com/filipeneves/omc-js); Android `io.github.filipeneves:omc-core` and `omc-android` (repo github.com/filipeneves/omc-android); Swift package `omc-swift` with `OMC` and `OMCUI` (repo github.com/filipeneves/omc-swift). All tagged 1.0.0. The npm and Maven packages are not published yet.
- Apps: OMC Studio (authoring) and OMC Reader (desktop, Tauri) live in github.com/filipeneves/openmangachapter. Both are 1.0.0, for Windows, macOS and Linux, released separately. That repository is private, so the installers are published as releases of omc-site and linked from `src/lib/apps.ts`. They are not code-signed.
- Everything is under the owner's own handle (filipeneves), not an organisation.

## Capabilities and Constraints

- The site must keep: the full specification with its section numbering (§1–§10) and anchors; the live sample page with its language tracks (raw, English, Portuguese, French, learner), note markers and the bubble text dialog; the playground that opens a local `.omc` file in the browser without uploading it; the JavaScript library usage and API reference; the mobile SDKs page.
- The sample chapter is generated in the browser by the JavaScript library and must stay that way (it proves the library works).
- Static hosting only: no server, no uploads, no analytics or accounts unless the owner adds them.
- Terminology: "Open Manga Chapter" is the format, `.omc` the extension, "Open Manga Chapters" the site name; tracks, bubbles, masks, lettering, learner view, translator notes, spreads.

## Brand Commitments

- Name: Open Manga Chapters / Open Manga Chapter, extension `.omc`, media type `application/vnd.open-manga-chapter+zip`.
- The owner's binding direction: the vibe of OMC is purple/blueish; the incumbent site uses indigo #6366f1 on slate (#0f1115), matching the apps' Tailwind preset.
- Theme and UI components come from shadcn/ui.
- App icon: `app-icon.svg` in the openmangachapter repository.

## Evidence on Hand

- The specification text (1.0.0) and the three-page sample chapter drawn for the site (CC0), rendered live.
- Working code examples for JavaScript, Kotlin and Swift, and CI-verified libraries.
- No users, testimonials, adoption figures, partner publishers or download counts exist. None may be invented.

## Product Principles

1. Show the format working, not described: every claim the site makes should be demonstrable on the page.
2. The specification is the product's core; it must stay complete, precise and easy to navigate.
3. Each audience reaches its next step quickly without the others getting in the way.
4. Say only what is true today: unreleased or unsigned apps and unpublished packages are labelled as such.
