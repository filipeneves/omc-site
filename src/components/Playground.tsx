import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, FileUp } from "lucide-react";
import * as omc from "@/vendor/omc.js";
import { fmtBytes, getSample, type Sample } from "@/lib/sample";
import PageStage from "@/components/PageStage";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { cn } from "@/lib/utils";

type Msg = { kind: "note" | "warn" | "err"; text: string };

const trackLabel = (t: string) => (t === "raw" ? "Raw" : t === "learner" ? "Learner view" : t);

export default function Playground() {
  const [sample, setSample] = useState<Sample | null>(null);
  const [file, setFile] = useState<any>(null);
  const [page, setPage] = useState(0);
  const [track, setTrack] = useState("en");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [overflow, setOverflow] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [dl, setDl] = useState<string | null>(null);
  const dispose = useRef<() => void>(() => {});
  const input = useRef<HTMLInputElement>(null);

  const open = useCallback(async (f: any, label: string | null) => {
    dispose.current();
    dispose.current = await omc.loadFonts(f);
    const list = tracksFor(f);
    setTrack((t) => (list.includes(t) ? t : list.includes(f.manifest.chapter.defaultLanguage) ? f.manifest.chapter.defaultLanguage : list[0]));
    setPage(0);
    setMsgs([...(label ? [{ kind: "note" as const, text: label }] : []), ...f.warnings.map((w: string) => ({ kind: "warn" as const, text: w }))]);
    setFile(f);
  }, []);

  useEffect(() => {
    getSample().then(
      (s) => {
        setSample(s);
        void open(s.file, null);
        if (window.self === window.top) setDl(URL.createObjectURL(new Blob([s.bytes as BlobPart], { type: omc.OMC_MIMETYPE })));
      },
      (e) => setMsgs([{ kind: "err", text: `The sample could not be built: ${e.message}` }]),
    );
    return () => dispose.current();
  }, [open]);

  const openInput = async (blob: File) => {
    try {
      const f = await omc.readOmc(blob);
      await open(f, `Opened ${blob.name || "file"} (${fmtBytes(f.bytes.length)}).`);
    } catch (e: any) {
      setMsgs([{ kind: "err", text: e instanceof omc.OmcError ? `Rejected (${e.code}): ${e.message}` : `Could not open the file: ${e.message}` }]);
    }
  };

  const onRendered = useCallback((result: any) => setOverflow(result.overflow.length), []);

  const m = file?.manifest;
  const pages = m?.pages.length ?? 0;
  const credits = m ? omc.creditsFor(m, track).map((c: any) => `${c.name} (${c.role})`).join(", ") : "";
  const info: [string, string][] = m
    ? [
        ["Series", m.series.title],
        ["Chapter", `${m.chapter.number}${m.chapter.title ? ` · ${m.chapter.title}` : ""}`],
        ["Reading", m.series.readingDirection === "rtl" ? "Right to left" : "Left to right"],
        ["Languages", m.chapter.availableLanguages.join(", ") || "none"],
        ["Source", m.chapter.sourceLanguage || "not stated"],
        ["Requires", (m.requires || []).join(", ") || "nothing optional"],
        ["Credits", credits || "none stated"],
        ["Spec", m.specVersion],
      ]
    : [];
  const shown: Msg[] = [...msgs, ...(overflow ? [{ kind: "warn" as const, text: `${overflow} bubble(s) overflow even at 6 px.` }] : [])];

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-[var(--gutter)] lg:grid-cols-[minmax(0,30rem)_minmax(0,1fr)]">
      <div className="panel flex flex-col bg-[#0b0c12] p-[var(--gutter)]">
        {file ? (
          <PageStage file={file} page={page} track={track} label={`Page ${page + 1} of the open chapter, ${trackLabel(track)} track`} onRendered={onRendered} />
        ) : (
          <div className="flex aspect-[720/1020] w-full items-center justify-center bg-paper text-sm text-paper-mute" role="status">
            Packing a sample chapter in your browser…
          </div>
        )}
        <div className="mt-[var(--gutter)] flex items-center justify-between gap-2">
          <Button variant="outline" size="icon" aria-label="Previous page" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
            <ChevronLeft />
          </Button>
          <span className="font-mono text-sm text-mute tabular-nums">{pages ? `Page ${page + 1} of ${pages}` : "No chapter"}</span>
          <Button variant="outline" size="icon" aria-label="Next page" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
            <ChevronRight />
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-[var(--gutter)]">
        <div
          className={cn("panel flex flex-col gap-4 p-5 transition-colors", dragging ? "tone-30 border-indigo-ink" : "tone-10")}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            const f = e.dataTransfer.files[0];
            if (f) void openInput(f);
          }}
        >
          <div>
            <h2 className="font-display text-2xl leading-tight text-white">Playground</h2>
            <p className="mt-1 max-w-[60ch] text-[15px] text-foreground">
              Open any <code className="font-mono text-[13.5px] text-indigo-pale">.omc</code> file, or drop one on this panel. It is read in this tab and never uploaded.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <input
              ref={input}
              type="file"
              accept=".omc,application/vnd.open-manga-chapter+zip"
              className="sr-only"
              tabIndex={-1}
              aria-hidden="true"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) void openInput(f);
                e.target.value = "";
              }}
            />
            <Button onClick={() => input.current?.click()}>
              <FileUp /> Open .omc
            </Button>
            <Button variant="outline" disabled={!sample} onClick={() => sample && void open(sample.file, "Sample chapter loaded.")}>
              Load sample
            </Button>
            {dl && (
              <Button variant="ghost" asChild>
                <a href={dl} download="sample.omc">
                  <Download /> Download sample
                </a>
              </Button>
            )}
          </div>
          {file && (
            <ToggleGroup type="single" value={track} onValueChange={(v) => v && setTrack(v)} aria-label="Track" className="flex flex-wrap gap-2">
              {tracksFor(file).map((t) => (
                <ToggleGroupItem key={t} value={t} className="font-mono text-[13px]" style={{ ["--cut-ground" as string]: "var(--slate)" }}>
                  {trackLabel(t)}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          )}
          <ul aria-live="polite" className="space-y-1 text-[14px] empty:hidden">
            {shown.map((x, i) => (
              <li
                key={i}
                className={cn(
                  "border-[1.5px] px-3 py-2",
                  x.kind === "err" ? "border-destructive text-[#fecaca]" : x.kind === "warn" ? "border-rule text-[#fde68a]" : "border-rule text-indigo-pale",
                )}
              >
                {x.text}
              </li>
            ))}
          </ul>
        </div>

        {file && (
          <div className="grid gap-[var(--gutter)] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <dl className="panel grid grid-cols-[max-content_minmax(0,1fr)] gap-x-5 gap-y-1.5 p-5 text-[14px]">
              {info.map(([k, v]) => (
                <div key={k} className="contents">
                  <dt className="text-mute">{k}</dt>
                  <dd className="text-foreground [overflow-wrap:anywhere]">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="panel overflow-x-auto">
              <table className="w-full border-collapse text-[13px] tabular-nums">
                <caption className="sr-only">Entries of the open archive</caption>
                <thead>
                  <tr className="border-b-[1.5px] border-rule text-left text-xs tracking-[0.06em] text-mute uppercase">
                    <th className="px-4 py-2 font-semibold">Entry</th>
                    <th className="px-4 py-2 text-right font-semibold">Offset</th>
                    <th className="px-4 py-2 text-right font-semibold">Size</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {file.entries.slice(0, 14).map((e: any) => (
                    <tr key={e.name} className="border-b border-rule/60 last:border-0">
                      <td className="px-4 py-1.5 text-foreground [overflow-wrap:anywhere]">{e.name}</td>
                      <td className="px-4 py-1.5 text-right text-mute">{e.offset.toLocaleString("en")}</td>
                      <td className="px-4 py-1.5 text-right whitespace-nowrap text-mute">{fmtBytes(e.size)}</td>
                    </tr>
                  ))}
                  {file.entries.length > 14 && (
                    <tr>
                      <td colSpan={3} className="px-4 py-1.5 font-sans text-mute">
                        and {file.entries.length - 14} more entries
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function tracksFor(f: any): string[] {
  return [...omc.tracksOf(f.manifest), ...(omc.hasLearnerView(f.manifest) ? [omc.LEARNER_VIEW] : [])];
}
