import { useEffect, useState } from "react";
import { getSample, fmtBytes, type Sample } from "@/lib/sample";

const kindOf = (name: string) =>
  name === "mimetype" ? "mimetype" : name === "manifest.json" ? "manifest" : name.startsWith("pages/") ? "page" : "other";

const FILL: Record<string, string> = {
  mimetype: "bg-white",
  manifest: "tone-60 bg-[#1c2033]",
  page: "tone-30 bg-[#151826]",
  other: "tone-10",
};

/** The sample archive drawn to scale from its own central directory. */
export default function ArchiveStrip() {
  const [sample, setSample] = useState<Sample | null>(null);
  useEffect(() => {
    getSample().then(setSample, () => {});
  }, []);

  if (!sample) {
    return (
      <div className="panel flex h-24 items-center px-5 text-sm text-mute" role="status">
        Reading the sample archive…
      </div>
    );
  }
  const total = sample.bytes.length;
  const entries: any[] = sample.file.entries;
  const mime = entries.find((e) => e.name === "mimetype");

  return (
    <div className="space-y-[var(--gutter)]">
      <figure className="panel p-4 md:p-5">
        <div className="relative h-16 border-[1.5px] border-rule bg-[#0b0c12]" aria-hidden="true">
          {entries.map((e) => (
            <div
              key={e.name}
              title={`${e.name}: ${fmtBytes(e.size)} at byte ${e.offset.toLocaleString("en")}`}
              className={`absolute inset-y-0 border-x border-[#0b0c12] ${FILL[kindOf(e.name)]}`}
              style={{ left: `${(e.offset / total) * 100}%`, width: `max(3px, ${(e.size / total) * 100}%)` }}
            />
          ))}
        </div>
        <div className="mt-2 flex justify-between font-mono text-xs text-mute tabular-nums" aria-hidden="true">
          <span>byte 0</span>
          <span>{total.toLocaleString("en")}</span>
        </div>
        <figcaption className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px] text-mute">
          <span className="flex items-center gap-2">
            <i className="inline-block size-3.5 border border-rule bg-white" /> mimetype, data at byte {mime?.offset ?? 38}
          </span>
          <span className="flex items-center gap-2">
            <i className="tone-60 inline-block size-3.5 border border-rule bg-[#1c2033]" /> manifest.json
          </span>
          <span className="flex items-center gap-2">
            <i className="tone-30 inline-block size-3.5 border border-rule bg-[#151826]" /> page images
          </span>
          <span className="ml-auto">Gaps are ZIP headers and the central directory.</span>
        </figcaption>
      </figure>

      <div className="panel overflow-x-auto">
        <table className="w-full border-collapse text-[14px] tabular-nums">
          <caption className="sr-only">Entries of the sample archive</caption>
          <thead>
            <tr className="border-b-[1.5px] border-rule text-left text-xs tracking-[0.06em] text-mute uppercase">
              <th className="px-4 py-2.5 font-semibold">Entry</th>
              <th className="px-4 py-2.5 text-right font-semibold">Data offset</th>
              <th className="px-4 py-2.5 text-right font-semibold">Size</th>
              <th className="px-4 py-2.5 font-semibold">Stored</th>
            </tr>
          </thead>
          <tbody className="font-mono">
            {entries.map((e) => (
              <tr key={e.name} className="border-b border-rule/60 last:border-0">
                <td className="px-4 py-2 text-foreground">{e.name}</td>
                <td className="px-4 py-2 text-right text-mute">{e.offset.toLocaleString("en")}</td>
                <td className="px-4 py-2 text-right text-mute">{fmtBytes(e.size)}</td>
                <td className="px-4 py-2 text-mute">STORE</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
