// One small tokenizer for JavaScript, JSON with comments, shell, Kotlin and Swift.
// Runs at build time, so pages ship highlighted HTML and no highlighter.

export const esc = (t: unknown) =>
  String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export const unesc = (t: string) =>
  t.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

const KW = new Set(
  "import from export const let var await async function return new if else for of in typeof class extends throw try catch val fun object override interface struct func guard self".split(" "),
);
const LIT = new Set(["true", "false", "null", "undefined"]);

export function highlight(src: string, lang: string): string {
  const span = (cls: string, t: string) => `<span class="t-${cls}">${esc(t)}</span>`;
  if (lang === "sh") {
    return src
      .split("\n")
      .map((line) =>
        line.replace(/(<[^>]*>)|(--?[\w-]+)|^(\S+)|([^<\-\s]+|\s+|.)/g, (m, ph, flag, cmd) =>
          ph ? span("ph", ph) : flag ? span("flag", flag) : cmd ? span("cmd", cmd) : esc(m),
        ),
      )
      .join("\n");
  }
  const re = /(\/\/[^\n]*)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d[\d_]*(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)|(\s+)|([\s\S])/g;
  let out = "";
  let m: RegExpExecArray | null;
  let prev = "";
  while ((m = re.exec(src))) {
    const [t, com, str, num, id, ws, punct] = m;
    const rest = src.slice(re.lastIndex);
    if (com) out += span("c", com);
    else if (str) out += span(/^\s*:/.test(rest) ? "key" : "s", str);
    else if (num) out += span("n", num);
    else if (id)
      out += KW.has(id)
        ? span("k", id)
        : LIT.has(id)
          ? span("b", id)
          : /^\s*\(/.test(rest)
            ? span("f", id)
            : prev === "."
              ? span("pr", id)
              : /^\s*:/.test(rest) && lang === "js"
                ? span("key", id)
                : esc(id);
    else if (ws) out += ws;
    else out += span("p", punct);
    if (!ws) prev = t;
  }
  return out;
}

export const LANG_LABEL: Record<string, string> = {
  js: "JavaScript",
  jsonc: "manifest.json",
  sh: "Shell",
  kotlin: "Kotlin",
  swift: "Swift",
};

/** A code panel: a label strip with a copy action over a cut window of highlighted code. */
export function codePanel(src: string, lang: string, copy = src, label = LANG_LABEL[lang] ?? lang): string {
  return `<figure class="code" data-lang="${esc(lang)}"><figcaption><span>${esc(label)}</span><button type="button" class="copy" data-text="${esc(copy)}">Copy</button></figcaption><pre><code>${highlight(src, lang)}</code></pre></figure>`;
}

/** Turns the spec's legacy code boxes into code panels. */
export function upgradeCodeboxes(html: string): string {
  return html.replace(
    /<div class="codebox"><button class="copy"[^>]*>Copy<\/button><pre><code id="([^"]+)" data-lang="([^"]+)">([\s\S]*?)<\/code><\/pre><\/div>/g,
    (_m, id: string, lang: string, body: string) => {
      const src = unesc(body);
      // The manifest example is explanation: copying it gives plain JSON, without the comments.
      const copy = id === "mf" ? src.replace(/\s*\/\/[^\n]*/g, "") : src;
      return codePanel(src, lang, copy);
    },
  );
}
