// The sample chapter: three pages drawn as SVG, lettered and packed into a real .omc by the library,
// in the visitor's browser. Bubble geometry is in image space, exactly twice the SVG coordinates.
import * as omc from "@/vendor/omc.js";
import { esc } from "@/lib/highlight";

export type Sample = { bytes: Uint8Array; file: any };

const DEFS = `<defs>
<pattern id="tone" width="5" height="5" patternUnits="userSpaceOnUse"><circle cx="2.5" cy="2.5" r="1.15" fill="#111"/></pattern>
<pattern id="toneL" width="4" height="4" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".6" fill="#111"/></pattern>
<pattern id="hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="4" stroke="#111" stroke-width="1.1"/></pattern>
<pattern id="grain" width="6" height="6" patternUnits="userSpaceOnUse"><line x1="1" y1="0" x2="1" y2="6" stroke="#111" stroke-width=".5"/><line x1="4" y1="0" x2="4" y2="3" stroke="#111" stroke-width=".5"/></pattern>
<radialGradient id="glow"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<g id="lan"><path d="M0-14 C11-14 13-6 13 0 C13 6 11 14 0 14 C-11 14 -13 6 -13 0 C-13-6 -11-14 0-14Z" fill="#fff" stroke="#111" stroke-width="1.6"/><path d="M0-14 C6-14 7-6 7 0 C7 6 6 14 0 14 C9 14 13 6 13 0 C13-6 9-14 0-14Z" fill="url(#toneL)"/><rect x="-6" y="-18" width="12" height="4" fill="#111"/><rect x="-6" y="14" width="12" height="4" fill="#111"/><path d="M-12-5H12M-12 5H12" stroke="#111" stroke-width=".8"/></g>
</defs>`;
const svgPage = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="1020" viewBox="0 0 360 510">${DEFS}<rect width="360" height="510" fill="#fff"/>${body}</svg>`;
const panel = (id: string, x: number, y: number, w: number, h: number, inner: string) =>
  `<clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#${id})">${inner}</g><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="none" stroke="#111" stroke-width="3"/>`;
/** Seeded radiating speed lines around (cx, cy). */
function burst(cx: number, cy: number, n: number, r0: number, r1: number, seed: number) {
  let s = seed,
    out = "";
  for (let i = 0; i < n; i++) {
    s = (s * 16807) % 2147483647;
    const a = ((s % 1000) / 1000) * Math.PI * 2,
      r = r0 + (s % 37);
    out += `<line x1="${cx + Math.cos(a) * r}" y1="${cy + Math.sin(a) * r}" x2="${cx + Math.cos(a) * r1}" y2="${cy + Math.sin(a) * r1}"/>`;
  }
  return `<g stroke="#111" stroke-width=".9" opacity=".85">${out}</g>`;
}
const balloon = (cx: number, cy: number, rx: number, ry: number, tail: string | null) =>
  `${tail ? `<path d="${tail}" fill="#fff" stroke="#111" stroke-width="2" stroke-linejoin="round"/>` : ""}<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#fff" stroke="#111" stroke-width="2"/>${
    tail ? `<path d="${tail.replace(/^M(\S+ \S+) L\S+ \S+ L(\S+ \S+)$/, "M$1 L$2")}" stroke="#fff" stroke-width="3"/>` : ""
  }`;

// Page 3's shout: a starburst outline (absolute image-space points) with an explicit text box.
const STAR = (() => {
  const pts = [];
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const out = i % 2 === 0;
    pts.push([Math.round(360 + Math.cos(a) * (out ? 236 : 178)), Math.round(196 + Math.sin(a) * (out ? 138 : 98))]);
  }
  const xs = pts.map((p) => p[0]),
    ys = pts.map((p) => p[1]);
  return { points: pts, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
})();

const base: any = { fillColor: "#FFFFFF", fontId: null, align: "center", notes: {} };
const PAGES: any[] = [
  {
    svg: svgPage(
      panel("a1", 8, 8, 344, 180,
        `<rect x="8" y="8" width="344" height="180" fill="url(#tone)"/><circle cx="70" cy="58" r="30" fill="#fff" stroke="#111" stroke-width="1.5"/>
        <path d="M8 150 L40 132 L40 188 L8 188Z M40 140 L88 140 L88 188 L40 188Z M88 128 L118 112 L148 128 L148 188 L88 188Z" fill="#111"/>
        <path d="M0 70 Q180 128 360 64" fill="none" stroke="#111" stroke-width="1.4"/>
        ${[[34, 78, 0.62], [96, 96, 0.7], [160, 106, 0.78], [224, 104, 0.74], [288, 90, 0.66], [340, 74, 0.58]]
          .map(([x, y, k]) => `<circle cx="${x}" cy="${y + 16 * k}" r="${26 * k}" fill="url(#glow)"/><use href="#lan" transform="translate(${x} ${y + 16 * k}) scale(${k})"/>`)
          .join("")}`) +
      panel("a2", 186, 196, 166, 306,
        `${burst(296, 430, 34, 96, 260, 7)}<circle cx="282" cy="430" r="78" fill="url(#glow)"/><use href="#lan" transform="translate(296 430) scale(3.1)"/><path d="M296 376 V196" stroke="#111" stroke-width="2"/>`) +
      panel("a3", 8, 196, 170, 306,
        `<rect x="8" y="196" width="170" height="306" fill="url(#hatch)" opacity=".55"/><path d="M8 196 L66 300 L66 502 L8 502Z" fill="#111"/>
        <path d="M178 196 L118 300 L118 502 L178 502Z" fill="#fff" stroke="#111" stroke-width="1.5"/>
        <path d="M178 230 L118 318 M178 290 L118 350 M178 350 L118 384 M178 410 L118 420" stroke="#111" stroke-width="1"/>
        <path d="M66 300 H118 V502 H66Z" fill="url(#tone)"/><use href="#lan" transform="translate(92 352) scale(.9)"/><use href="#lan" transform="translate(104 322) scale(.6)"/>`) +
      balloon(292, 101, 46, 73, "M262 160 L236 186 L276 166") +
      balloon(249, 285, 49, 75, "M262 352 L282 384 L276 350"),
    ),
    bubbles: [
      { ...base, id: "p1-senpai", order: 1, role: "dialogue", shape: "ellipse", x: 492, y: 56, w: 184, h: 292, fontSize: 26,
        sourceText: "{先輩|せんぱい}…{本当|ほんとう}にここですか？",
        translations: { en: "Senpai... is it really here?", "pt-BR": "Senpai... é mesmo aqui?", fr: "Senpai… c’est ici, vraiment ?" },
        notes: { en: "Senpai (先輩): what you call an older student or colleague.", "pt-BR": "Senpai (先輩): como se chama um colega mais velho." } },
      { ...base, id: "p1-lanterns", order: 2, role: "dialogue", shape: "ellipse", x: 400, y: 420, w: 196, h: 300, fontSize: 26,
        sourceText: "{灯|あか}りが{勝手|かって}に{点|つ}いた…",
        translations: { en: "The lanterns lit *themselves*...", "pt-BR": "As lanternas se acenderam *sozinhas*..." } },
    ],
  },
  {
    svg: svgPage(
      panel("b1", 8, 8, 344, 150,
        `<rect x="8" y="8" width="344" height="150" fill="url(#tone)"/><circle cx="60" cy="54" r="24" fill="#fff" stroke="#111" stroke-width="1.5"/>
        <path d="M8 158 L8 122 L58 98 L108 122 L108 158Z M98 158 L98 112 L170 82 L242 112 L242 158Z M230 158 L230 126 L292 106 L352 126 L352 158Z" fill="#111"/>
        <path d="M98 112 L170 82 L242 112" fill="none" stroke="#fff" stroke-width="1"/>
        ${[[130, 124], [170, 120], [210, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="12" fill="url(#glow)"/><use href="#lan" transform="translate(${x} ${y}) scale(.45)"/>`).join("")}`) +
      `<rect x="196" y="18" width="148" height="40" fill="#fff" stroke="#111" stroke-width="2"/>` +
      panel("b2", 8, 166, 170, 180,
        `<rect x="8" y="166" width="170" height="180" fill="url(#hatch)" opacity=".5"/>
        ${[0, 1, 2, 3, 4, 5, 6].map((i) => `<rect x="${14 + i * 23}" y="186" width="19" height="160" fill="#fff" stroke="#111" stroke-width="1.2"/><rect x="${14 + i * 23}" y="186" width="19" height="160" fill="url(#grain)" opacity=".5"/>`).join("")}
        <rect x="8" y="222" width="170" height="10" fill="#111"/><rect x="8" y="300" width="170" height="10" fill="#111"/>`) +
      panel("b3", 186, 166, 166, 180,
        `${burst(262, 300, 26, 40, 200, 11)}<path d="M268 166 L250 262" stroke="#111" stroke-width="2"/>
        <circle cx="248" cy="286" r="44" fill="url(#glow)"/><use href="#lan" transform="translate(248 286) rotate(14) scale(1.7)"/>
        <path d="M206 262 Q196 290 210 318 M292 254 Q306 282 296 312" fill="none" stroke="#111" stroke-width="1.6"/>`) +
      panel("b4", 8, 354, 344, 148,
        `<rect x="8" y="354" width="344" height="148" fill="url(#toneL)" opacity=".5"/>
        <path d="M8 354 L120 420 L120 502 L8 502Z M352 354 L240 420 L240 502 L352 502Z" fill="#111"/>
        <path d="M120 420 L240 420 L300 502 L60 502Z" fill="#fff" stroke="#111" stroke-width="1"/>
        <path d="M150 420 L120 502 M180 420 L180 502 M210 420 L240 502" stroke="#111" stroke-width=".7"/>
        <circle cx="178" cy="452" r="8" fill="#111"/><path d="M166 500 L170 464 Q178 458 186 464 L190 500Z" fill="#111"/>` ) +
      `<circle cx="196" cy="446" r="4" fill="#fff" stroke="#111" stroke-width="1.5"/><circle cx="206" cy="432" r="6" fill="#fff" stroke="#111" stroke-width="1.5"/>` +
      balloon(262, 392, 78, 30, null),
    ),
    bubbles: [
      { ...base, id: "p2-narration", order: 1, role: "narration", shape: "rect", x: 392, y: 36, w: 296, h: 80, fontSize: 24,
        sourceText: "{夜回|よまわ}りの{夜|よる}は、いつも{静|しず}かだった。",
        translations: { en: "The night watch was always quiet.", "pt-BR": "A ronda noturna era sempre tranquila.", fr: "Les rondes de nuit étaient toujours calmes." } },
      { ...base, id: "p2-sfx", order: 2, role: "sfx", shape: "rect", x: 392, y: 356, w: 300, h: 96, fontSize: 44, maskMode: "none",
        stroke: { color: "#FFFFFF", width: 5 }, rotation: -8, writingMode: "horizontal",
        sourceText: "カタッ カタッ",
        translations: { en: "Clack clack", "pt-BR": "Tac tac", fr: "Clac clac" },
        notes: { en: "カタッ (kata'): the rattle of something light and wooden." } },
      { ...base, id: "p2-thought", order: 3, role: "thought", shape: "ellipse", x: 368, y: 724, w: 312, h: 120, fontSize: 26,
        sourceText: "{誰|だれ}かいるのか…？",
        translations: { en: "Is someone there...?", "pt-BR": "Tem alguém aí...?" } },
    ],
  },
  {
    svg: svgPage(
      panel("c1", 8, 8, 344, 494,
        `${burst(180, 330, 70, 60, 420, 23)}<circle cx="180" cy="340" r="150" fill="url(#glow)"/>
        <use href="#lan" transform="translate(180 344) scale(5.2)"/>
        <path d="M180 250 V8" stroke="#111" stroke-width="3"/>`) +
      `<path d="M${STAR.points.map(([x, y]) => `${x / 2} ${y / 2}`).join(" L")}Z" fill="#fff" stroke="#111" stroke-width="2.5" stroke-linejoin="round"/>` +
      `<rect x="250" y="464" width="94" height="30" fill="#fff" stroke="#111" stroke-width="2"/>`,
    ),
    bubbles: [
      { ...base, id: "p3-shout", order: 1, role: "shout", shape: "polygon", ...STAR, textBox: { x: 236, y: 128, w: 248, h: 136 }, fontSize: 40,
        sourceText: "うわっ、{灯|あか}りが！",
        translations: { en: "Whoa, the lights!", "pt-BR": "Uau, as luzes!" } },
      { ...base, id: "p3-next", order: 2, role: "narration", shape: "rect", x: 500, y: 928, w: 188, h: 60, fontSize: 22,
        sourceText: "つづく",
        translations: { en: "To be continued", "pt-BR": "Continua", fr: "À suivre" } },
    ],
  },
];

async function drawArt(page: any) {
  const img = new Image();
  const url = URL.createObjectURL(new Blob([page.svg], { type: "image/svg+xml" }));
  await new Promise((ok, fail) => {
    img.onload = ok;
    img.onerror = () => fail(new Error("Could not draw a sample page."));
    img.src = url;
  });
  const c = document.createElement("canvas");
  c.width = 720;
  c.height = 1020;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0, 720, 1020);
  URL.revokeObjectURL(url);
  // The original Japanese lettering is part of the scan: lay it out with the library and bake it in.
  const artFont = [{ id: "art", name: "Noto Sans JP", role: "general", langCodes: [], filePath: "x", format: "woff2" }];
  for (const b of page.bubbles) {
    const layout = omc.layoutBubbleText({ ...b, fontId: "art" }, b.sourceText, "ja", { ruby: false, fonts: artFont, families: { art: "Noto Sans JP" } });
    omc.drawTextLayout(ctx, b, layout, "#111111");
  }
  const blob = await new Promise((ok) => c.toBlob(ok, "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

async function buildSample(): Promise<Sample> {
  const bubbles = PAGES.flatMap((p) => p.bubbles);
  const jp = bubbles.map((b: any) => omc.plainText(b.sourceText) + omc.parseRich(b.sourceText).map((r: any) => (r.ruby || []).join("")).join("")).join("");
  const latin = bubbles.flatMap((b: any) => Object.values(b.translations)).join("");
  await Promise.all([
    document.fonts.load('700 26px "Noto Sans JP"', jp).catch(() => {}),
    document.fonts.load('700 26px "Comic Neue"', latin).catch(() => {}),
  ]);
  const images = await Promise.all(PAGES.map(drawArt));
  const files: Record<string, Uint8Array> = {};
  const pages = PAGES.map((p, i) => {
    const path = `pages/${String(i + 1).padStart(3, "0")}.png`;
    files[path] = images[i];
    return { index: i + 1, imagePath: path, width: 720, height: 1020, isSpread: false, grayscale: true, bubbles: p.bubbles };
  });
  const manifest = {
    specVersion: omc.OMC_SPEC_VERSION,
    series: {
      id: "lanterns-of-the-night-ward", title: "Lanterns of the Night Ward", originalTitle: "夜回りの灯", author: "", artist: "", publisher: "",
      genres: ["supernatural", "folklore"], synopsis: "", readingDirection: "rtl", coverPath: null,
    },
    chapter: {
      number: 1, volume: 1, title: "The Lanterns Light Themselves", releaseDate: "", coverPath: null,
      defaultLanguage: "en", availableLanguages: ["en", "pt-BR", "fr"], sourceLanguage: "ja",
    },
    fonts: [],
    pages,
    credits: [{ role: "letterer", name: "Open Manga Chapters sample", language: null }],
    rights: { artwork: { holder: "Sample artwork drawn for this site", license: "CC0-1.0" } },
  };
  const { bytes } = omc.writeOmc(manifest, files);
  return { bytes, file: await omc.readOmc(bytes) };
}

let pending: Promise<Sample> | null = null;
/** Built once per page load and shared by every island. */
export const getSample = () => (pending ??= buildSample());

/* ---------- text helpers for dialogs ---------- */
let displayNames: Intl.DisplayNames | null = null;
try {
  displayNames = new Intl.DisplayNames(["en"], { type: "language" });
} catch {}
export const langName = (tag: string) => {
  try {
    return displayNames?.of(tag) || tag;
  } catch {
    return tag;
  }
};

/** Lettering markup (§2.1) as HTML: bold, italic and ruby. Every piece of text is escaped. */
export function richHTML(text: string): string {
  return omc
    .parseRich(text)
    .map((r: any) => {
      let h = esc(r.text);
      if (r.ruby) {
        const chars = omc.textChars(r.text);
        h =
          r.ruby.length > 1 && r.ruby.length === chars.length
            ? chars.map((c: string, k: number) => `<ruby>${esc(c)}<rt>${esc(r.ruby[k])}</rt></ruby>`).join("")
            : `<ruby>${esc(r.text)}<rt>${esc(r.ruby.join(""))}</rt></ruby>`;
      }
      if (r.bold) h = `<strong>${h}</strong>`;
      if (r.italic) h = `<em>${h}</em>`;
      return h;
    })
    .join("");
}

export const fmtBytes = (n: number) => (n < 1024 ? `${n} B` : n < 1048576 ? `${(n / 1024).toFixed(1)} KB` : `${(n / 1048576).toFixed(1)} MB`);

/** Draws a page in a track. Bubbles with no text in a language track are outlined (spec §4 allows marking them). */
export async function draw(canvas: HTMLCanvasElement, file: any, pageIndex: number, track: string, scale: number) {
  const { result } = await omc.renderPageToCanvas(file, pageIndex, { canvas, track, scale });
  if (track !== omc.RAW_TRACK && track !== omc.LEARNER_VIEW) {
    const ctx = canvas.getContext("2d")!;
    ctx.save();
    ctx.scale(scale, scale);
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#6366f1";
    for (const b of result.bubbles) if (!b.lettered) ctx.stroke(new Path2D(b.path));
    ctx.restore();
  }
  return result;
}
