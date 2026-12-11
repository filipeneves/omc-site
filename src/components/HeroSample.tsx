import { useEffect, useMemo, useRef, useState } from "react";
import * as omc from "@/vendor/omc.js";
import { getSample, type Sample } from "@/lib/sample";
import { highlight } from "@/lib/highlight";
import PageStage from "@/components/PageStage";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

const TRACKS = [
  { id: "raw", label: "Raw", sub: "the scan alone" },
  { id: "en", label: "English", sub: "en" },
  { id: "pt-BR", label: "Português", sub: "pt-BR" },
  { id: "fr", label: "Français", sub: "fr" },
  { id: "learner", label: "Learner view", sub: "Japanese + readings" },
];

const SAY: Record<string, React.ReactNode> = {
  raw: <>The <b>raw</b> track: the page image alone, with no masks and no text. Every reader offers it.</>,
  en: <>Each bubble with English text gets its mask filled, then lettering laid out by §5, in reading order.</>,
  "pt-BR": <>Chosen by its exact tag. Longer lines shrink in 7% steps until they fit; text is never cut.</>,
  fr: <>A bubble with no French text stays exactly as drawn, outlined here. Readers never borrow another language.</>,
  learner: <>The original <code>sourceText</code> lettered back in, with readings from its ruby markup. It is not a translation track.</>,
};

/** The manifest fields the current track reads on the current page, exactly as stored. */
function excerpt(file: any, page: number, track: string): { json: string; missing: any[] } {
  const pg = file.manifest.pages[page];
  if (track === "raw") {
    return { json: JSON.stringify({ imagePath: pg.imagePath, width: pg.width, height: pg.height, grayscale: pg.grayscale }, null, 2), missing: [] };
  }
  const missing: any[] = [];
  const bubbles = pg.bubbles.map((b: any) => {
    const out: Record<string, unknown> = { id: b.id, shape: b.shape };
    if (track === "learner") out.sourceText = b.sourceText;
    else {
      const t: Record<string, string> = {};
      if (b.translations[track] !== undefined) t[track] = b.translations[track];
      else missing.push(b);
      out.translations = t;
      if (b.notes?.[track]) out.notes = { [track]: b.notes[track] };
    }
    return out;
  });
  return { json: JSON.stringify({ bubbles }, null, 2), missing };
}

/** Small raw renders of every page, for the page strip. */
function useThumbs(sample: Sample | null) {
  const [thumbs, setThumbs] = useState<string[]>([]);
  useEffect(() => {
    if (!sample) return;
    let live = true;
    (async () => {
      const out: string[] = [];
      for (let i = 0; i < sample.file.manifest.pages.length; i++) {
        const c = document.createElement("canvas");
        await omc.renderPageToCanvas(sample.file, i, { canvas: c, track: omc.RAW_TRACK, scale: 0.16 });
        out.push(c.toDataURL("image/png"));
      }
      if (live) setThumbs(out);
    })().catch(() => {});
    return () => {
      live = false;
    };
  }, [sample]);
  return thumbs;
}

type Props = { children?: React.ReactNode; lede?: React.ReactNode; facts?: React.ReactNode };

/**
 * The home page's first viewport as one manga page: the hook across the top left, the track list and the
 * manifest under it, and the live sample page as the tall panel down the right side.
 */
export default function HeroSample({ children, lede, facts }: Props) {
  const [sample, setSample] = useState<Sample | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [track, setTrack] = useState("en");
  const [page, setPage] = useState(0);
  const thumbs = useThumbs(sample);

  useEffect(() => {
    getSample().then(setSample, (e) => setError(`The sample could not be built: ${e.message}`));
  }, []);

  const pages = sample?.file.manifest.pages.length ?? 3;
  const ex = useMemo(() => (sample ? excerpt(sample.file, page, track) : null), [sample, page, track]);
  const code = useMemo(() => (ex ? highlight(ex.json, "jsonc") : ""), [ex]);
  const current = TRACKS.find((t) => t.id === track)!;
  const pre = useRef<HTMLPreElement>(null);

  // Bring the lines this track reads into view whenever they change.
  useEffect(() => {
    const el = pre.current;
    if (!el || !code) return;
    const want = track === "raw" ? '"imagePath"' : track === "learner" ? '"sourceText"' : '"translations"';
    const hit = [...el.querySelectorAll<HTMLElement>(".t-key")].find((k) => k.textContent === want);
    if (!hit) return;
    const top = hit.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 24;
    el.scrollTo({ top: Math.max(0, top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [code, track]);

  return (
    <div className="hero-page grid grid-cols-[minmax(0,1fr)] gap-[var(--gutter)]">
      {/* Hook */}
      <section className="panel [grid-area:hook] px-5 pt-6 pb-5 md:px-8 md:pt-8" aria-labelledby="hook">
        <canvas data-tone="r" data-seed="7" aria-hidden="true" className="tone-canvas" />
        {children}
      </section>

      {/* Lede and actions */}
      <div className="panel [grid-area:lede] px-5 py-4 md:px-8">{lede}</div>

      {/* Track switcher */}
      <div className="panel tone-10 flex flex-col gap-3 p-4 [grid-area:tracks] md:px-5">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4">
          <h2 className="font-display text-lg leading-tight text-white">Pick a track</h2>
          <p className="text-[13px] text-[#c9cde2]">The scan never changes. Each language is a layer over it.</p>
        </div>
        <ToggleGroup
          type="single"
          value={track}
          onValueChange={(v) => v && setTrack(v)}
          aria-label="Language track"
          className="-mx-1 flex w-auto flex-nowrap gap-2 overflow-x-auto px-1 pt-px pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
        >
          {TRACKS.map((t) => (
            <ToggleGroupItem key={t.id} value={t.id} className="h-auto shrink-0 flex-col items-start gap-0 px-3 py-1.5 text-left">
              <span className="text-[15px] leading-tight">{t.label}</span>
              <span className="font-mono text-[11.5px] font-normal tracking-wide opacity-80">{t.sub}</span>
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
        <p className="text-[14.5px] leading-relaxed text-foreground [&_code]:font-mono [&_code]:text-[13px] [&_code]:text-indigo-pale" aria-live="polite">
          {SAY[track]}
        </p>
      </div>

      {/* The page, as tall as the fold allows. */}
      <div className="panel flex flex-col bg-[#0b0c12] p-[var(--gutter)] [grid-area:stage]">
        <div className="relative">
          {sample ? (
            <PageStage file={sample.file} page={page} track={track} label={`Sample manga page ${page + 1}, ${current.label} track`} />
          ) : (
            <div className="flex aspect-[720/1020] w-full items-center justify-center bg-paper text-sm text-paper-mute" role="status">
              {error ?? "Packing a sample chapter in your browser…"}
            </div>
          )}
        </div>
        <nav aria-label="Pages of the sample chapter" className="mt-[var(--gutter)] flex items-end gap-[var(--gutter)]">
          {Array.from({ length: pages }, (_, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Page ${i + 1}`}
              aria-current={i === page ? "page" : undefined}
              onClick={() => setPage(i)}
              style={{ ["--cut-ground" as string]: "#0b0c12" }}
              className={cn(
                "flex min-h-11 flex-1 items-center gap-2 border-[1.5px] p-1 pr-2 text-left transition-colors duration-150",
                i === page ? "cut border-indigo-ink bg-[#1c2033] tone-10 text-white" : "border-rule text-mute hover:border-indigo-ink hover:text-foreground",
              )}
            >
              {thumbs[i] ? <img src={thumbs[i]} alt="" className="h-9 w-auto shrink-0 border border-[#0b0c12] bg-white" /> : <span className="h-9 w-[25px] shrink-0 bg-paper" />}
              <span className="font-mono text-[12.5px] tabular-nums">p.{i + 1}</span>
            </button>
          ))}
        </nav>
        <p className="mt-2 text-[13px] text-[#c9cde2]">
          Tap a balloon for its original text and every translation. A <b className="text-indigo-pale">*</b> opens a translator note.
        </p>
      </div>

      {/* What the reader just read from the file. */}
      <div className="panel flex min-h-0 flex-col overflow-hidden [grid-area:manifest]">
        <div className="flex items-center justify-between gap-3 border-b-[1.5px] border-rule px-4 py-2.5">
          <h2 className="font-display text-lg leading-tight text-white">Read from manifest.json</h2>
          <span className="font-mono text-xs text-mute">{sample ? `${sample.bytes.length.toLocaleString("en")} bytes · ` : ""}pages[{page}]</span>
        </div>
        {/* The excerpt never sets the panel's height: it fills what the row gives it, and at least 13rem. */}
        <div className="relative h-[20rem] bg-[#0b0d14] md:h-auto md:min-h-[13rem] md:flex-1">
          <pre ref={pre} className="absolute inset-0 overflow-auto px-4 py-3 text-[12.5px] leading-[1.6] text-[#dfe3f5] [scrollbar-width:thin]">
            <code dangerouslySetInnerHTML={{ __html: code || "…" }} />
          </pre>
        </div>
        {ex && ex.missing.length > 0 && (
          <p className="border-t-[1.5px] border-rule bg-[#151826] px-4 py-2 text-[13px] text-[#c9cde2]">
            {ex.missing.map((b: any) => `Balloon ${b.order}`).join(", ")} {ex.missing.length > 1 ? "have" : "has"} no {current.label} text, so {ex.missing.length > 1 ? "they stay" : "it stays"} as drawn.
          </p>
        )}
      </div>
    </div>
  );
}
