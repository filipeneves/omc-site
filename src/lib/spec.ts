import raw from "@/content/spec.html?raw";
import { upgradeCodeboxes } from "@/lib/highlight";

export type SpecSection = { id: string; n: string | null; title: string; subs: { id: string; title: string }[] };

const strip = (h: string) =>
  h
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();

/** Labels each cell of a stacking table with its column head, for the narrow-screen layout. */
export function labelStackTables(html: string): string {
  return html.replace(/<table class="([^"]*\bstack\b[^"]*)">([\s\S]*?)<\/table>/g, (_m, cls: string, inner: string) => {
    const heads = [...(inner.match(/<thead>([\s\S]*?)<\/thead>/)?.[1] ?? "").matchAll(/<th[^>]*>([\s\S]*?)<\/th>/g)].map(([, t]) => strip(t));
    const body = inner.replace(/<tr>([\s\S]*?)<\/tr>/g, (row: string, cells: string) => {
      if (cells.includes("<th")) return row;
      let i = 0;
      return `<tr>${cells.replace(/<td(?![^>]*data-l)([^>]*)>/g, (_t: string, attrs: string) => {
        const span = Number(attrs.match(/colspan="(\d+)"/)?.[1] ?? 1);
        const label = heads[i] ?? "";
        i += span;
        return `<td data-l="${label.replace(/"/g, "&quot;")}"${attrs}>`;
      })}</tr>`;
    });
    return `<table class="${cls}">${body}</table>`;
  });
}

/** The spec body, with code boxes turned into highlighted code panels. */
export const specHTML = labelStackTables(upgradeCodeboxes(raw.replace(/<nav class="jump"[^>]*><\/nav>\s*/, "")));

/** Sections and their subsections, read from the spec's own headings. */
export const specSections: SpecSection[] = [...specHTML.matchAll(/<section id="([^"]+)"(?: data-n="(\d+)")?>([\s\S]*?)<\/section>/g)].map(
  ([, id, n, body]) => {
    const h2 = body.match(/<h2>([\s\S]*?)<\/h2>/)?.[1] ?? id;
    return {
      id,
      n: n ?? null,
      title: n ? strip(h2.replace(/<span class="n">\d+<\/span>/, "")) : "Overview",
      subs: [...body.matchAll(/<h3 id="([^"]+)">([\s\S]*?)<\/h3>/g)].map(([, sid, t]) => ({ id: sid, title: strip(t) })),
    };
  },
);
