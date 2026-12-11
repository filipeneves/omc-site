import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import * as omc from "@/vendor/omc.js";
import { draw, langName, richHTML } from "@/lib/sample";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = {
  file: any;
  page: number;
  track: string;
  label: string;
  className?: string;
  onRendered?: (result: any) => void;
};

type Open = { kind: "balloon" | "note"; bubble: any } | null;

const READINGS_KEY = "omc-hide-readings";

/** A rendered page with note markers and tap-to-read dialogs, as in the desktop reader. */
export default function PageStage({ file, page, track, label, className, onRendered }: Props) {
  const wrap = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const ghost = useRef<HTMLCanvasElement>(null);
  const [notes, setNotes] = useState<{ bubble: any; left: number; top: number; size: number }[]>([]);
  const [open, setOpen] = useState<Open>(null);
  const [hideReadings, setHideReadings] = useState(false);
  const last = useRef<{ file: any; page: number; track: string } | null>(null);
  const seq = useRef(0);

  useEffect(() => {
    try {
      setHideReadings(localStorage.getItem(READINGS_KEY) === "1");
    } catch {}
  }, []);

  const render = useCallback(
    async (animate: boolean) => {
      const c = canvas.current;
      const g = ghost.current;
      if (!c || !file) return;
      const pg = file.manifest.pages[page];
      if (!pg) return;
      const n = ++seq.current;
      const dpr = window.devicePixelRatio || 1;
      const scale = Math.min(2, Math.max(0.25, ((c.clientWidth || 360) * dpr) / pg.width));

      // Keep the old lettering on a ghost canvas, then let it dissolve through growing dots.
      if (animate && g && c.width > 1) {
        g.width = c.width;
        g.height = c.height;
        g.getContext("2d")!.drawImage(c, 0, 0);
        g.hidden = false;
        g.classList.remove("dissolve");
      }
      const result = await draw(c, file, page, track, scale);
      if (n !== seq.current) return;
      if (animate && g && !g.hidden) {
        void g.offsetWidth;
        g.classList.add("dissolve");
      }

      const d = Math.max(30, pg.width * 0.03);
      const list = [];
      for (const rb of result.bubbles) {
        if (!rb.note) continue;
        const b = pg.bubbles.find((x: any) => x.id === rb.id);
        list.push({
          bubble: b,
          left: ((b.x + b.w - d * 0.7) / pg.width) * 100,
          top: ((b.y - d * 0.3) / pg.height) * 100,
          size: (d / pg.width) * 100,
        });
      }
      setNotes(list);
      onRendered?.(result);
    },
    [file, page, track, onRendered],
  );

  useLayoutEffect(() => {
    const prev = last.current;
    const animate = !!prev && prev.file === file && (prev.track !== track || prev.page !== page);
    if (prev && (prev.file !== file || prev.page !== page)) setOpen(null);
    last.current = { file, page, track };
    void render(animate);
  }, [file, page, track, render]);

  // Re-render sharply when the panel changes size; no dissolve for that.
  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    let t: ReturnType<typeof setTimeout> | undefined;
    let w = el.clientWidth;
    const ro = new ResizeObserver(() => {
      if (Math.abs(el.clientWidth - w) < 2) return;
      w = el.clientWidth;
      clearTimeout(t);
      t = setTimeout(() => void render(false), 150);
    });
    ro.observe(el);
    return () => {
      ro.disconnect();
      clearTimeout(t);
    };
  }, [render]);

  const hitAt = (e: React.MouseEvent) => {
    const pg = file?.manifest.pages[page];
    const c = canvas.current;
    if (!pg || !c) return null;
    const r = c.getBoundingClientRect();
    return omc.bubbleAt(pg.bubbles, ((e.clientX - r.left) / r.width) * pg.width, ((e.clientY - r.top) / r.height) * pg.height);
  };

  const toggleReadings = (v: boolean) => {
    setHideReadings(v);
    try {
      localStorage.setItem(READINGS_KEY, v ? "1" : "0");
    } catch {}
  };

  return (
    <div ref={wrap} className={cn("relative [container-type:inline-size]", className)}>
      <canvas
        ref={canvas}
        width={720}
        height={1020}
        role="img"
        aria-label={label}
        className="block aspect-[720/1020] h-auto w-full bg-white"
        onClick={(e) => {
          const b = hitAt(e);
          if (b) setOpen({ kind: "balloon", bubble: b });
        }}
        onMouseMove={(e) => {
          (e.currentTarget as HTMLCanvasElement).style.cursor = hitAt(e) ? "pointer" : "";
        }}
      />
      <canvas
        ref={ghost}
        hidden
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        onAnimationEnd={(e) => {
          e.currentTarget.hidden = true;
          e.currentTarget.classList.remove("dissolve");
        }}
      />
      {notes.map(({ bubble, left, top, size }) => (
        <button
          key={bubble.id}
          type="button"
          title="Translator note"
          aria-label={`Show translator note for balloon ${bubble.order}`}
          onClick={() => setOpen({ kind: "note", bubble })}
          className="absolute flex aspect-square items-center justify-center rounded-full border-2 border-white bg-[#4f46e5] font-bold text-white shadow-[0_2px_6px_rgb(0_0_0/0.45)] transition-transform duration-150 ease-out hover:scale-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4f46e5]"
          style={{
            left: `${left}%`,
            top: `${top}%`,
            width: `max(28px, ${size}cqw)`,
            fontSize: `max(17px, ${size * 0.6}cqw)`,
            lineHeight: 1,
          }}
        >
          <span aria-hidden="true" className="translate-y-[0.18em]">
            *
          </span>
        </button>
      ))}

      <Dialog open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
        <DialogContent className="max-h-[85vh] gap-0 overflow-y-auto p-0 sm:max-w-md">
          {open?.kind === "note" && <NoteBody bubble={open.bubble} track={track} onOriginal={() => setOpen({ kind: "balloon", bubble: open.bubble })} />}
          {open?.kind === "balloon" && (
            <BalloonBody bubble={open.bubble} file={file} track={track} hideReadings={hideReadings} onHideReadings={toggleReadings} />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Head({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-b-[1.5px] border-paper-ink py-3 pr-14 pl-5">
      <DialogTitle className="text-xs font-bold tracking-[0.08em] text-paper-mute uppercase">{children}</DialogTitle>
    </div>
  );
}

function NoteBody({ bubble, track, onOriginal }: { bubble: any; track: string; onOriginal: () => void }) {
  return (
    <>
      <Head>Translator note · {langName(track)}</Head>
      <div className="space-y-3 px-5 py-4">
        <blockquote lang={track} className="balloon-text border-l-0 font-[Comic_Neue] text-lg font-bold" dangerouslySetInnerHTML={{ __html: richHTML(omc.letteringFor(bubble, track) ?? "") }} />
        <DialogDescription lang={track} className="text-[15px] leading-relaxed text-paper-ink">
          {bubble.notes[track]}
        </DialogDescription>
        {omc.hasText(bubble.sourceText) && (
          <button type="button" onClick={onOriginal} className="min-h-11 text-sm font-semibold text-[#4338ca] underline underline-offset-4 hover:text-paper-ink">
            Show the original text
          </button>
        )}
      </div>
    </>
  );
}

function BalloonBody({
  bubble,
  file,
  track,
  hideReadings,
  onHideReadings,
}: {
  bubble: any;
  file: any;
  track: string;
  hideReadings: boolean;
  onHideReadings: (v: boolean) => void;
}) {
  const m = file.manifest;
  const src: string = m.chapter.sourceLanguage || "";
  const tracks: string[] = m.chapter.availableLanguages.filter((l: string) => omc.letteringFor(bubble, l) !== null);
  const ordered = [...tracks.filter((l) => l === track), ...tracks.filter((l) => l !== track)];
  const role = bubble.role.charAt(0).toUpperCase() + bubble.role.slice(1);
  const hasRuby = omc.hasRuby(bubble.sourceText || "");
  return (
    <>
      <Head>
        {role} · balloon {bubble.order}
      </Head>
      <DialogDescription className="sr-only">The original text of this balloon and every translation in the chapter.</DialogDescription>
      <div className={cn("px-5 py-4", hideReadings && "hide-rt")}>
        {omc.hasText(bubble.sourceText) ? (
          <div className="pb-4">
            <div className="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs font-bold tracking-[0.06em] text-paper-mute uppercase">
              <span>Original{src ? ` · ${langName(src)}` : ""}</span>
              {hasRuby && (
                <span className="flex items-center gap-2 normal-case tracking-normal">
                  <Switch id="hide-rt" checked={hideReadings} onCheckedChange={onHideReadings} />
                  <Label htmlFor="hide-rt" className="text-xs font-semibold text-paper-ink">
                    Hide readings until hovered
                  </Label>
                </span>
              )}
            </div>
            <p lang={src || undefined} className="balloon-text text-2xl leading-[2.1] font-bold" style={{ fontFamily: '"Noto Sans JP", sans-serif' }} dangerouslySetInnerHTML={{ __html: richHTML(bubble.sourceText.trim()) }} />
          </div>
        ) : (
          <p className="pb-4 text-sm text-paper-mute">The original text of this balloon was not transcribed.</p>
        )}
        <ul className="divide-y divide-[#cfd3e4] border-t-[1.5px] border-paper-ink">
          {ordered.map((l) => {
            const note = (bubble.notes[l] || "").trim();
            return (
              <li key={l} lang={l} className="py-3">
                <div className="text-xs font-bold tracking-[0.06em] text-paper-mute uppercase">
                  {langName(l)}
                  {l === track ? " · this track" : ""}
                </div>
                <p className="balloon-text text-[17px] font-bold" style={{ fontFamily: '"Comic Neue", sans-serif' }} dangerouslySetInnerHTML={{ __html: richHTML(omc.letteringFor(bubble, l)) }} />
                {note && <p className="mt-1 text-sm text-paper-mute">* {note}</p>}
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
