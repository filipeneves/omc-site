// Code examples shared by the tooling and mobile pages, kept as plain source.
export const ex1 = "import { readOmc, loadFonts, renderPageToCanvas, tracksOf } from \"@nelen/omc-js\";\n\nconst file = await readOmc(input.files[0]); // File, Blob, ArrayBuffer or Uint8Array\nawait loadFonts(file);                      // embedded fonts, scoped to this file\nconsole.log(file.warnings);                 // what a reader should tolerate\n\ntracksOf(file.manifest);                    // [\"raw\", \"en\", \"pt-BR\", ...]\nconst { result } = await renderPageToCanvas(file, 0, {\n  canvas: document.querySelector(\"canvas\"),\n  track: \"en\",                              // a language, \"raw\" or \"learner\"\n  scale: 0.5,\n});\nresult.bubbles;                             // outlines, notes and fitted text";
export const ex2 = "import { layoutBubbleText } from \"@nelen/omc-js\";\n\nconst layout = layoutBubbleText(bubble, \"Senpai... is it really here?\", \"en\", {\n  measurer: { measure: (text, cssFont) => myFont.advance(text, cssFont) },\n});\nlayout.size;    // em size after shrink-to-fit\nlayout.pieces;  // glyph runs with positions in image space\nlayout.fits;    // false if it overflowed even at 6 px";
export const ex3 = "import { writeOmc, validateManifest } from \"@nelen/omc-js\";\n\nvalidateManifest(manifest);   // [{ level: \"error\" | \"warning\", path, message }]\nconst { bytes } = writeOmc(manifest, {\n  \"pages/001.webp\": page1,\n  \"fonts/anime-ace.woff2\": font,\n});";
export const and1 = "dependencies {\n    implementation(\"io.github.filipeneves:omc-android:1.0.0\")   // brings omc-core\n}";
export const and2 = "// Off the main thread: opening, font loading and rendering all do I/O.\nval file = readOmc(File(path))                  // read in place, never loaded whole\nval fonts = OmcFonts.load(context, file)        // embedded fonts, for this file only\nval renderer = OmcRenderer(file, fonts)\n\ntracksOf(file.manifest)                         // [\"raw\", \"en\", \"pt-BR\", ...]\nval page = renderer.renderPageToBitmap(0, RenderOptions(track = \"en\", scale = 0.5))\npage.bitmap                                     // the page, lettered in English\npage.result.overflow                            // bubbles whose text did not fit even at 6 px";
export const and3 = "val view = OmcPageView(context)\nview.listener = object : OmcPageView.Listener {\n    override fun onBubbleTap(bubble: OmcBubble) = showBubble(bubble.sourceText, bubble.translations)\n    override fun onNoteTap(bubble: OmcBubble, note: String) = showNote(note)\n}\nview.setPage(renderer, pageIndex = 0, options = RenderOptions(track = \"en\"))";
export const ios1 = "dependencies: [\n    .package(url: \"https://github.com/filipeneves/omc-swift.git\", from: \"1.0.0\"),\n],\ntargets: [\n    .target(name: \"MyReader\", dependencies: [\n        .product(name: \"OMCUI\", package: \"omc-swift\"),   // or \"OMC\" for the core only\n    ]),\n]";
export const ios2 = "import OMCUI\n\nlet file = try OMCFile(contentsOf: url)           // read in place, never loaded whole\nlet renderer = OMCRenderer(file: file)            // loads the embedded fonts, for this file only\n\ntracksOf(file.manifest)                           // [\"raw\", \"en\", \"pt-BR\", ...]\nlet page = try renderer.render(pageIndex: 0, options: RenderOptions(track: \"en\", scale: 0.5))\npage.image                                        // CGImage of the page, lettered in English\npage.result.overflow                              // bubbles whose text did not fit even at 6 px";
export const ios3 = "OMCPageView(renderer: renderer, pageIndex: index, options: RenderOptions(track: track))\n    .onBubbleTap { bubble in selected = bubble }\n    .onNoteTap { bubble, note in shownNote = note }";

export const API: [string, string][] = [
  ["readOmc(input)", "Opens a File, Blob, ArrayBuffer or Uint8Array. Rejects what §7.1 and §8 reject with an OmcError; collects the rest in warnings."],
  ["OmcFile", "manifest, warnings, entries (with offsets), images (header sizes), read(path), blob(path)."],
  ["writeOmc(manifest, files)", "Packs a conforming archive and returns its bytes and validation issues."],
  ["validateManifest(manifest)", "Writer rules as a list of errors and warnings with JSON paths."],
  ["renderPage(ctx, file, page, options)", "Draws a page in a track: image, masks, lettering. Returns bubble outlines, notes and overflow. Options include furiganaLevel, eink and sfxHalo, as in the desktop reader."],
  ["renderPageToCanvas(file, page, options)", "Sizes a canvas (or an OffscreenCanvas) and renders into it."],
  ["loadFonts(file)", "Loads embedded fonts through FontFace under names unique to the file; returns a function that unloads them."],
  ["layoutBubbleText(bubble, text, lang, options)", "The §5 layout: fitted size and positioned glyph runs. Takes a custom measurer."],
  ["tracksOf, letteringFor, hasLearnerView", "Tracks a reader offers, the text a bubble shows in one (never a substitute), and whether the learner view applies."],
  ["spreadsOf(manifest)", "Pages grouped for a two-page view, with left and right sides from the reading direction."],
  ["bubbleAt(bubbles, x, y)", "The bubble under a tap or click, for showing its text and notes."],
  ["rubyForLevel, addReadings", "Learner furigana: hide readings of kanji a reader knows (by school grade), or add readings with a kuromoji-style tokenizer you pass in."],
  ["chapterKey(manifest)", "A stable key for reading progress, the same one the desktop reader uses."],
  ["requiredFeatures(manifest)", "The §7.3 feature names the language tracks use."],
  ["parseRich, serializeRich, plainText", "The §2.1 markup: bold, italic, ruby and escapes."],
  ["resolveFontId, textColorOf, textBoxOf, maskPath", "Font choice, text colour, text box and mask outline."],
  ["OMC_SPEC_VERSION, OMC_MIMETYPE, OMC_LIMITS, OMC_FEATURES", "Constants from the spec."],
];
