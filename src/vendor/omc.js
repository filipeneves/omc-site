// repo/packages/omc-js/src/constants.ts
var OMC_SPEC_VERSION = "1.0.0";
var OMC_MIMETYPE = "application/vnd.open-manga-chapter+zip";
var OMC_EXTENSION = "omc";
var OMC_LIMITS = {
  archiveBytes: 2 * 1024 * 1024 * 1024,
  entries: 1e4,
  entryBytes: 256 * 1024 * 1024,
  manifestBytes: 16 * 1024 * 1024,
  pages: 2000,
  bubblesPerPage: 1000,
  imageSide: 16384,
  imagePixels: 1e8,
  fontBytes: 32 * 1024 * 1024,
  nameBytes: 255,
  jsonDepth: 64
};
var OMC_FEATURES = [
  "polygon",
  "patch",
  "rotation",
  "stroke",
  "fontIds",
  "textColor",
  "writingMode",
  "richText",
  "textBox",
  "ruby"
];
var BUBBLE_ROLES = ["dialogue", "thought", "narration", "shout", "sfx"];
var CREDIT_ROLES = [
  "author",
  "artist",
  "translator",
  "proofreader",
  "editor",
  "letterer",
  "typesetter",
  "cleaner",
  "redrawer",
  "qualityChecker",
  "publisher",
  "other"
];
var RAW_TRACK = "raw";
var LEARNER_VIEW = "learner";
// repo/packages/omc-js/src/errors.ts
class OmcError extends Error {
  code;
  constructor(code, message) {
    super(message);
    this.name = "OmcError";
    this.code = code;
  }
}
// repo/packages/omc-js/src/rich.ts
function textChars(s) {
  return s.match(/\P{M}\p{M}*|\p{M}+/gu) ?? [];
}
var ESCAPABLE = new Set(["*", "\\", "{", "}", "|"]);
function readRubyGroup(input, start) {
  const parts = [""];
  for (let i = start + 1;i < input.length; i++) {
    const c = input[i];
    if (c === "\\" && ESCAPABLE.has(input[i + 1])) {
      parts[parts.length - 1] += input[++i];
    } else if (c === "|") {
      parts.push("");
    } else if (c === "}") {
      const [base, ...readings] = parts;
      if (!base || !readings.length || readings.some((r) => !r))
        return null;
      const mono = readings.length > 1 && readings.length === textChars(base).length;
      return { base, ruby: mono ? readings : [readings.join("")], end: i };
    } else if (c === "{" || c === `
` || c === "\r") {
      return null;
    } else {
      parts[parts.length - 1] += c;
    }
  }
  return null;
}
function parseRich(input) {
  const runs = [];
  let bold = false;
  let italic = false;
  let buf = "";
  const flush = () => {
    if (buf)
      runs.push({ text: buf, bold, italic });
    buf = "";
  };
  for (let i = 0;i < input.length; i++) {
    const c = input[i];
    if (c === "\\" && ESCAPABLE.has(input[i + 1])) {
      buf += input[++i];
      continue;
    }
    if (c === "{") {
      const group = readRubyGroup(input, i);
      if (group) {
        flush();
        runs.push({ text: group.base, bold, italic, ruby: group.ruby });
        i = group.end;
        continue;
      }
    }
    if (c === "*") {
      let n = 1;
      while (input[i + n] === "*" && n < 3)
        n++;
      flush();
      if (n >= 2)
        bold = !bold;
      if (n !== 2)
        italic = !italic;
      i += n - 1;
      continue;
    }
    buf += c;
  }
  flush();
  return runs;
}
var escapeRich = (s) => s.replace(/[*\\{}|]/g, (c) => `\\${c}`);
function serializeRich(runs) {
  let out = "";
  let bold = false;
  let italic = false;
  const style = (b, i) => {
    const tb = b !== bold;
    const ti = i !== italic;
    out += tb && ti ? "***" : tb ? "**" : ti ? "*" : "";
    bold = b;
    italic = i;
  };
  for (const r of runs) {
    if (!r.text)
      continue;
    style(r.bold, r.italic);
    out += r.ruby ? `{${escapeRich(r.text)}|${r.ruby.map(escapeRich).join("|")}}` : escapeRich(r.text);
  }
  style(false, false);
  return out;
}
function plainText(input) {
  return parseRich(input).map((r) => r.text).join("");
}
function hasRuby(input) {
  return input.includes("{") && parseRich(input).some((r) => r.ruby);
}
function hasMarkup(input) {
  return input.includes("*") && parseRich(input).some((r) => r.bold || r.italic);
}
function hasText(input) {
  return !!input && /\S/u.test(input);
}

// repo/packages/omc-js/src/zip.ts
var EOCD_SIG = 101010256;
var CEN_SIG = 33639248;
var LOC_SIG = 67324752;
var ENTRY_NAME = /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/;
var MIB = 1024 * 1024;
function isValidEntryName(name) {
  return name.length > 0 && name.length <= OMC_LIMITS.nameBytes && ENTRY_NAME.test(name) && !name.split("/").some((s) => s === "." || s === "..");
}
function sameBytes(a, b) {
  if (a.length !== b.length)
    return false;
  for (let i = 0;i < a.length; i++)
    if (a[i] !== b[i])
      return false;
  return true;
}
function readZipEntries(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const len = bytes.byteLength;
  if (len > OMC_LIMITS.archiveBytes)
    throw new OmcError("limit", "The file is larger than the 2 GiB limit.");
  if (len < 22)
    throw new OmcError("not-zip", "The file is too small to be an .omc archive.");
  let eocd = -1;
  for (let i = len - 22;i >= Math.max(0, len - 22 - 65535); i--) {
    if (view.getUint32(i, true) === EOCD_SIG) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0)
    throw new OmcError("not-zip", "Not a ZIP archive (no central directory).");
  const count = view.getUint16(eocd + 10, true);
  const cdOffset = view.getUint32(eocd + 16, true);
  if (count === 65535 || cdOffset === 4294967295)
    throw new OmcError("zip64", "ZIP64 archives are not allowed.");
  if (count > OMC_LIMITS.entries)
    throw new OmcError("limit", `The archive has ${count} entries; the limit is ${OMC_LIMITS.entries}.`);
  const decoder = new TextDecoder;
  const entries = [];
  const seen = new Set;
  let p = cdOffset;
  for (let i = 0;i < count; i++) {
    if (p + 46 > len || view.getUint32(p, true) !== CEN_SIG)
      throw new OmcError("corrupt", "Corrupt central directory.");
    const madeByHost = view.getUint8(p + 5);
    const flags = view.getUint16(p + 8, true);
    const method = view.getUint16(p + 10, true);
    const compSize = view.getUint32(p + 20, true);
    const size = view.getUint32(p + 24, true);
    const nameLen = view.getUint16(p + 28, true);
    const extraLen = view.getUint16(p + 30, true);
    const commentLen = view.getUint16(p + 32, true);
    const externalAttrs = view.getUint32(p + 38, true);
    const localOffset = view.getUint32(p + 42, true);
    if (p + 46 + nameLen > len)
      throw new OmcError("corrupt", "Corrupt central directory.");
    const nameBytes = bytes.subarray(p + 46, p + 46 + nameLen);
    const name = decoder.decode(nameBytes);
    p += 46 + nameLen + extraLen + commentLen;
    const isDir = name.endsWith("/");
    if (!isValidEntryName(isDir ? name.slice(0, -1) : name))
      throw new OmcError("entry-name", `Unsafe or invalid entry name "${name}".`);
    const key = name.toLowerCase();
    if (seen.has(key))
      throw new OmcError("entry-name", `Duplicate entry "${name}".`);
    seen.add(key);
    if (flags & 1)
      throw new OmcError("encrypted", `${name} is encrypted.`);
    if (madeByHost === 3 && (externalAttrs >>> 16 & 61440) === 40960)
      throw new OmcError("symlink", `${name} is a symbolic link.`);
    if (method !== 0 || compSize !== size)
      throw new OmcError("compressed", `${name} is compressed; .omc entries must use STORE.`);
    if (size > OMC_LIMITS.entryBytes)
      throw new OmcError("limit", `${name} is larger than the ${OMC_LIMITS.entryBytes / MIB} MiB entry limit.`);
    if (isDir)
      continue;
    if (localOffset + 30 > len || view.getUint32(localOffset, true) !== LOC_SIG)
      throw new OmcError("corrupt", `${name}: bad local header.`);
    const localFlags = view.getUint16(localOffset + 6, true);
    const localMethod = view.getUint16(localOffset + 8, true);
    const localNameLen = view.getUint16(localOffset + 26, true);
    const localExtraLen = view.getUint16(localOffset + 28, true);
    if (localFlags & 1)
      throw new OmcError("encrypted", `${name} is encrypted.`);
    if (localFlags & 8)
      throw new OmcError("data-descriptor", `${name} uses a data descriptor.`);
    if (localMethod !== 0)
      throw new OmcError("compressed", `${name} is compressed; .omc entries must use STORE.`);
    if (localOffset + 30 + localNameLen > len || !sameBytes(bytes.subarray(localOffset + 30, localOffset + 30 + localNameLen), nameBytes)) {
      throw new OmcError("corrupt", `${name}: the local header names a different file.`);
    }
    const dataStart = localOffset + 30 + localNameLen + localExtraLen;
    if (dataStart + size > len)
      throw new OmcError("corrupt", `${name} runs past the end of the file.`);
    entries.push({ name, offset: dataStart, size });
  }
  return entries;
}
var crcTable = null;
function crc32(data) {
  if (!crcTable) {
    crcTable = new Uint32Array(256);
    for (let n = 0;n < 256; n++) {
      let c = n;
      for (let k = 0;k < 8; k++)
        c = c & 1 ? 3988292384 ^ c >>> 1 : c >>> 1;
      crcTable[n] = c >>> 0;
    }
  }
  let crc = 4294967295;
  for (let i = 0;i < data.length; i++)
    crc = crcTable[(crc ^ data[i]) & 255] ^ crc >>> 8;
  return (crc ^ 4294967295) >>> 0;
}
function writeZip(files) {
  const enc = new TextEncoder;
  const all = [{ name: "mimetype", data: enc.encode(OMC_MIMETYPE) }, ...files.filter((f) => f.name !== "mimetype")];
  if (all.length > OMC_LIMITS.entries)
    throw new OmcError("limit", `${all.length} entries; the limit is ${OMC_LIMITS.entries}.`);
  const seen = new Set;
  const prepared = all.map((f) => {
    if (!isValidEntryName(f.name))
      throw new OmcError("entry-name", `Invalid entry name "${f.name}".`);
    const key = f.name.toLowerCase();
    if (seen.has(key))
      throw new OmcError("entry-name", `Duplicate entry "${f.name}".`);
    seen.add(key);
    if (f.data.byteLength > OMC_LIMITS.entryBytes)
      throw new OmcError("limit", `${f.name} is larger than the 256 MiB entry limit.`);
    return { name: enc.encode(f.name), data: f.data, crc: crc32(f.data) };
  });
  const localSize = prepared.reduce((s, f) => s + 30 + f.name.length + f.data.length, 0);
  const centralSize = prepared.reduce((s, f) => s + 46 + f.name.length, 0);
  const total = localSize + centralSize + 22;
  if (total > OMC_LIMITS.archiveBytes)
    throw new OmcError("limit", "The archive would be larger than the 2 GiB limit.");
  const out = new Uint8Array(total);
  const view = new DataView(out.buffer);
  const DOS_TIME = 0;
  const DOS_DATE = 0 << 9 | 1 << 5 | 1;
  const offsets = [];
  let p = 0;
  for (const f of prepared) {
    offsets.push(p);
    view.setUint32(p, LOC_SIG, true);
    view.setUint16(p + 4, 10, true);
    view.setUint16(p + 6, 0, true);
    view.setUint16(p + 8, 0, true);
    view.setUint16(p + 10, DOS_TIME, true);
    view.setUint16(p + 12, DOS_DATE, true);
    view.setUint32(p + 14, f.crc, true);
    view.setUint32(p + 18, f.data.length, true);
    view.setUint32(p + 22, f.data.length, true);
    view.setUint16(p + 26, f.name.length, true);
    view.setUint16(p + 28, 0, true);
    out.set(f.name, p + 30);
    out.set(f.data, p + 30 + f.name.length);
    p += 30 + f.name.length + f.data.length;
  }
  const cdStart = p;
  prepared.forEach((f, i) => {
    view.setUint32(p, CEN_SIG, true);
    view.setUint16(p + 4, 20, true);
    view.setUint16(p + 6, 10, true);
    view.setUint16(p + 8, 0, true);
    view.setUint16(p + 10, 0, true);
    view.setUint16(p + 12, DOS_TIME, true);
    view.setUint16(p + 14, DOS_DATE, true);
    view.setUint32(p + 16, f.crc, true);
    view.setUint32(p + 20, f.data.length, true);
    view.setUint32(p + 24, f.data.length, true);
    view.setUint16(p + 28, f.name.length, true);
    view.setUint16(p + 30, 0, true);
    view.setUint16(p + 32, 0, true);
    view.setUint16(p + 34, 0, true);
    view.setUint16(p + 36, 0, true);
    view.setUint32(p + 38, 0, true);
    view.setUint32(p + 42, offsets[i], true);
    out.set(f.name, p + 46);
    p += 46 + f.name.length;
  });
  view.setUint32(p, EOCD_SIG, true);
  view.setUint16(p + 8, prepared.length, true);
  view.setUint16(p + 10, prepared.length, true);
  view.setUint32(p + 12, p - cdStart, true);
  view.setUint32(p + 16, cdStart, true);
  return out;
}

// repo/packages/omc-js/src/manifest.ts
function normalizeManifest(input) {
  const m = structuredClone(input);
  m.fonts = Array.isArray(m.fonts) ? m.fonts.map((f) => ({ ...f, langCodes: f.langCodes ?? [] })) : [];
  m.chapter = { ...m.chapter, availableLanguages: m.chapter?.availableLanguages ?? [] };
  m.series = { ...m.series, genres: m.series?.genres ?? [], coverPath: m.series?.coverPath ?? null };
  m.pages = (m.pages ?? []).map((p) => ({
    ...p,
    isSpread: !!p.isSpread,
    grayscale: !!p.grayscale,
    bubbles: (p.bubbles ?? []).map((b) => {
      const out = { ...b, translations: b.translations ?? {}, notes: b.notes ?? {} };
      if (!["ellipse", "rect", "polygon"].includes(out.shape))
        out.shape = "ellipse";
      if (out.shape === "polygon" && !(out.points && out.points.length >= 3))
        out.shape = "ellipse";
      if (out.maskMode !== undefined && !["fill", "patch", "none"].includes(out.maskMode))
        out.maskMode = "fill";
      if (out.writingMode !== undefined && !["auto", "horizontal", "vertical"].includes(out.writingMode))
        out.writingMode = "auto";
      if (!BUBBLE_ROLES.includes(out.role))
        out.role = "dialogue";
      if (!["left", "center", "right"].includes(out.align))
        out.align = "center";
      return out;
    })
  }));
  if (m.credits)
    m.credits = m.credits.map((c) => ({ ...c, role: CREDIT_ROLES.includes(c.role) ? c.role : "other" }));
  return m;
}
var HEX = /^#([0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
var HEX6 = /^#[0-9a-fA-F]{6}$/;
var TAG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{1,8})*$/;
var num = (v) => typeof v === "number" && Number.isFinite(v);
function validateManifest(m) {
  const issues = [];
  const err = (path, message) => issues.push({ level: "error", path, message });
  const warn = (path, message) => issues.push({ level: "warning", path, message });
  const path = (p, v, required) => {
    if (v === null || v === undefined) {
      if (required)
        err(p, "is required");
      return;
    }
    if (typeof v !== "string" || !isValidEntryName(v))
      err(p, `"${String(v)}" is not a valid archive path`);
  };
  if (!m || typeof m !== "object")
    return [{ level: "error", path: "", message: "manifest is not an object" }];
  if (typeof m.specVersion !== "string" || !/^1\.\d+\.\d+$/.test(m.specVersion))
    err("/specVersion", "must be a 1.x.y version");
  if (!m.series)
    err("/series", "is required");
  else {
    if (!String(m.series.title ?? "").trim())
      warn("/series/title", "is empty");
    if (!m.series.id || !/^[A-Za-z0-9._-]+$/.test(m.series.id))
      warn("/series/id", "should be a stable, URL-safe id");
    if (!["rtl", "ltr"].includes(m.series.readingDirection))
      err("/series/readingDirection", 'must be "rtl" or "ltr"');
    path("/series/coverPath", m.series.coverPath, false);
  }
  const ch = m.chapter;
  if (!ch)
    err("/chapter", "is required");
  else {
    if (!num(ch.number))
      err("/chapter/number", "must be a number");
    if (ch.releaseDate && !/^\d{4}-\d{2}-\d{2}$/.test(ch.releaseDate))
      err("/chapter/releaseDate", 'must be an ISO-8601 date or ""');
    path("/chapter/coverPath", ch.coverPath, false);
    const langs = ch.availableLanguages ?? [];
    langs.forEach((l, i) => TAG.test(l) || err(`/chapter/availableLanguages/${i}`, `"${l}" is not a BCP 47 tag`));
    const lower = langs.map((l) => l.toLowerCase());
    if (new Set(lower).size !== lower.length)
      err("/chapter/availableLanguages", "lists a language twice");
    if (langs.length && !lower.includes(String(ch.defaultLanguage).toLowerCase()))
      err("/chapter/defaultLanguage", "must appear in availableLanguages");
    if (ch.sourceLanguage && !TAG.test(ch.sourceLanguage))
      err("/chapter/sourceLanguage", "is not a BCP 47 tag");
    if (ch.spreadStart !== undefined && !["alone", "paired"].includes(ch.spreadStart))
      warn("/chapter/spreadStart", 'should be "alone" or "paired"');
  }
  const fontIds = new Set;
  (m.fonts ?? []).forEach((f, i) => {
    const p = `/fonts/${i}`;
    if (!f.id)
      err(`${p}/id`, "is required");
    else if (fontIds.has(f.id))
      err(`${p}/id`, `duplicate font id "${f.id}"`);
    fontIds.add(f.id);
    if (!["ttf", "otf", "woff2"].includes(f.format))
      err(`${p}/format`, 'must be "ttf", "otf" or "woff2"');
    path(`${p}/filePath`, f.filePath, true);
  });
  if (!Array.isArray(m.pages) || m.pages.length === 0)
    err("/pages", "needs at least one page");
  if ((m.pages?.length ?? 0) > OMC_LIMITS.pages)
    err("/pages", `has more than ${OMC_LIMITS.pages} pages`);
  const known = new Set((ch?.availableLanguages ?? []).map((l) => l.toLowerCase()));
  const images = new Set;
  (m.pages ?? []).forEach((pg, i) => {
    const p = `/pages/${i}`;
    path(`${p}/imagePath`, pg.imagePath, true);
    if (images.has(pg.imagePath))
      warn(`${p}/imagePath`, `reuses the image of an earlier page`);
    images.add(pg.imagePath);
    const orders = new Set;
    if (pg.index !== i + 1)
      warn(`${p}/index`, `should be ${i + 1}, its position in pages`);
    if (!(num(pg.width) && pg.width > 0 && num(pg.height) && pg.height > 0))
      err(p, "width and height must be positive numbers");
    if ((pg.bubbles?.length ?? 0) > OMC_LIMITS.bubblesPerPage)
      err(`${p}/bubbles`, `has more than ${OMC_LIMITS.bubblesPerPage} bubbles`);
    const ids = new Set;
    (pg.bubbles ?? []).forEach((b, j) => {
      const q = `${p}/bubbles/${j}`;
      if (ids.has(b.id))
        warn(`${q}/id`, `duplicate bubble id "${b.id}"`);
      ids.add(b.id);
      if (orders.has(b.order))
        warn(`${q}/order`, `repeats the reading order ${b.order}`);
      orders.add(b.order);
      if (![b.x, b.y, b.w, b.h].every(num))
        err(q, "x, y, w and h must be numbers");
      else if (b.w <= 0 || b.h <= 0)
        warn(q, "has a non-positive size");
      else if (b.x < -1 || b.y < -1 || b.x + b.w > pg.width + 1 || b.y + b.h > pg.height + 1)
        warn(q, "extends past the page edge");
      if (!num(b.fontSize) || b.fontSize <= 0)
        err(`${q}/fontSize`, "must be a positive number");
      if (!HEX.test(b.fillColor ?? ""))
        err(`${q}/fillColor`, "must be #RRGGBB or #RRGGBBAA");
      if (b.textColor !== undefined && !HEX6.test(b.textColor))
        err(`${q}/textColor`, "must be #RRGGBB");
      if (b.stroke && (!HEX.test(b.stroke.color ?? "") || !num(b.stroke.width)))
        err(`${q}/stroke`, "needs a colour and a numeric width");
      if (b.fontId && !fontIds.has(b.fontId))
        warn(`${q}/fontId`, `names no font "${b.fontId}"`);
      for (const [l, id] of Object.entries(b.fontIds ?? {}))
        if (!fontIds.has(id))
          warn(`${q}/fontIds/${l}`, `names no font "${id}"`);
      if (b.shape === "polygon") {
        if (!b.points || b.points.length < 3)
          err(`${q}/points`, "a polygon needs at least three points");
        else {
          const xs = b.points.map((pt) => pt[0]);
          const ys = b.points.map((pt) => pt[1]);
          const near = (a, z) => Math.abs(a - z) <= 0.5;
          if (!(near(b.x, Math.min(...xs)) && near(b.y, Math.min(...ys)) && near(b.x + b.w, Math.max(...xs)) && near(b.y + b.h, Math.max(...ys)))) {
            err(q, "x/y/w/h must be the bounding box of points");
          }
          if (!b.textBox)
            warn(`${q}/textBox`, "polygon bubbles should set textBox (spec §5.1)");
        }
      }
      if (b.maskMode === "patch")
        path(`${q}/patchPath`, b.patchPath, true);
      else if (b.patchPath)
        path(`${q}/patchPath`, b.patchPath, false);
      if (b.textBox && !([b.textBox.x, b.textBox.y, b.textBox.w, b.textBox.h].every(num) && b.textBox.w > 0 && b.textBox.h > 0)) {
        err(`${q}/textBox`, "needs finite x, y and positive w, h");
      }
      for (const [l, t] of Object.entries(b.translations ?? {})) {
        if (!TAG.test(l))
          err(`${q}/translations/${l}`, "key is not a BCP 47 tag");
        else if (hasText(t) && !known.has(l.toLowerCase()))
          warn(`${q}/translations/${l}`, "language is not in availableLanguages");
        if (t.includes("\r"))
          err(`${q}/translations/${l}`, "must not contain U+000D");
      }
      if (b.sourceText?.includes("\r"))
        err(`${q}/sourceText`, "must not contain U+000D");
    });
  });
  const used = requiredFeatures(m);
  for (const f of m.requires ?? []) {
    if (!OMC_FEATURES.includes(f))
      warn("/requires", `needs "${f}", a feature this library does not know; the chapter may not display as intended`);
    else if (!used.includes(f))
      err("/requires", `lists "${f}", which the file does not use`);
  }
  for (const f of used)
    if (!(m.requires ?? []).includes(f))
      warn("/requires", `should list "${f}"`);
  (m.credits ?? []).forEach((c, i) => {
    if (!c.name)
      err(`/credits/${i}/name`, "is required");
    if (!CREDIT_ROLES.includes(c.role))
      warn(`/credits/${i}/role`, `unknown role "${c.role}" is read as "other"`);
  });
  return issues;
}
function requiredFeatures(m) {
  const used = new Set;
  for (const p of m.pages ?? []) {
    for (const b of p.bubbles ?? []) {
      if (b.shape === "polygon")
        used.add("polygon");
      if (b.maskMode === "patch")
        used.add("patch");
      if (b.rotation)
        used.add("rotation");
      if (b.stroke && b.stroke.width > 0)
        used.add("stroke");
      if (b.fontIds && Object.keys(b.fontIds).length)
        used.add("fontIds");
      if (b.textColor)
        used.add("textColor");
      if (b.textBox)
        used.add("textBox");
      if (b.writingMode && b.writingMode !== "auto")
        used.add("writingMode");
      const texts = Object.values(b.translations ?? {});
      if (texts.some(hasMarkup))
        used.add("richText");
      if (texts.some(hasRuby))
        used.add("ruby");
    }
  }
  return OMC_FEATURES.filter((f) => used.has(f));
}
function referencedPaths(m) {
  const out = new Set;
  if (m.series?.coverPath)
    out.add(m.series.coverPath);
  if (m.chapter?.coverPath)
    out.add(m.chapter.coverPath);
  for (const f of m.fonts ?? [])
    out.add(f.filePath);
  for (const p of m.pages ?? []) {
    out.add(p.imagePath);
    for (const b of p.bubbles ?? [])
      if (b.patchPath)
        out.add(b.patchPath);
  }
  return [...out];
}
function tracksOf(m) {
  return [RAW_TRACK, ...m.chapter.availableLanguages];
}
function hasLearnerView(m) {
  return m.pages.some((p) => p.bubbles.some((b) => hasText(b.sourceText)));
}
function letteringFor(b, track) {
  if (track === RAW_TRACK)
    return null;
  if (track === LEARNER_VIEW)
    return hasText(b.sourceText) ? b.sourceText : null;
  const exact = b.translations[track];
  if (exact !== undefined)
    return hasText(exact) ? exact : null;
  const key = Object.keys(b.translations).find((k) => k.toLowerCase() === track.toLowerCase());
  return key && hasText(b.translations[key]) ? b.translations[key] : null;
}
function layoutLanguage(m, track) {
  return track === LEARNER_VIEW ? m.chapter.sourceLanguage || "und" : track;
}
function sortedBubbles(page) {
  return [...page.bubbles].sort((a, z) => a.order - z.order);
}
function creditsFor(m, track) {
  return (m.credits ?? []).filter((c) => !c.language || c.language.toLowerCase() === track.toLowerCase());
}
function chapterKey(m) {
  const series = m.series.id || m.series.title || "untitled";
  return `${series}#${m.chapter.volume ?? ""}#${m.chapter.number}`;
}
function spreadsOf(m) {
  const rtl = m.series.readingDirection === "rtl";
  const out = [];
  const single = (i) => out.push({ pages: [i], left: null, right: null });
  let i = 0;
  const n = m.pages.length;
  if (n && m.chapter.spreadStart !== "paired")
    single(i++);
  while (i < n) {
    if (m.pages[i].isSpread || i + 1 >= n || m.pages[i + 1].isSpread) {
      single(i++);
      continue;
    }
    out.push({ pages: [i, i + 1], left: rtl ? i + 1 : i, right: rtl ? i : i + 1 });
    i += 2;
  }
  return out;
}
var isCjk = (lang) => ["ja", "zh", "ko"].includes(lang.split("-")[0].toLowerCase());
function fontCovers(f, lang) {
  if (!f.langCodes?.length)
    return true;
  const want = lang.toLowerCase();
  const base = want.split("-")[0];
  return f.langCodes.some((c) => {
    const have = c.toLowerCase();
    return have === want || have === base;
  });
}
function resolveFontId(b, lang, fonts) {
  const known = (id) => id && fonts.some((f) => f.id === id) ? id : null;
  const exactKey = b.fontIds && Object.keys(b.fontIds).find((k) => k.toLowerCase() === lang.toLowerCase());
  return known(exactKey ? b.fontIds[exactKey] : null) ?? known(b.fontId) ?? fonts.find((f) => f.role === b.role && fontCovers(f, lang))?.id ?? fonts.find((f) => f.role === "general" && fontCovers(f, lang))?.id ?? null;
}
var FALLBACK = {
  ja: '"Hiragino Sans", "Yu Gothic", "Noto Sans JP", "Noto Sans CJK JP", Meiryo, sans-serif',
  zh: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Noto Sans CJK SC", sans-serif',
  ko: '"Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", "Noto Sans CJK KR", sans-serif',
  latin: '"Comic Neue", "Comic Sans MS", "Segoe UI", Roboto, "Helvetica Neue", sans-serif'
};
function fallbackFonts(lang) {
  return FALLBACK[lang.split("-")[0].toLowerCase()] ?? FALLBACK.latin;
}
function luminance(hex) {
  const v = /^#?([0-9a-f]{6})/i.exec(hex.trim())?.[1] ?? "ffffff";
  const lin = (i) => {
    const c = parseInt(v.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(0) + 0.7152 * lin(2) + 0.0722 * lin(4);
}
function textColorOf(b, blackAndWhite = false) {
  const c = b.textColor ?? (luminance(b.fillColor) > 0.4 ? "#000000" : "#FFFFFF");
  return blackAndWhite ? luminance(c) > 0.4 ? "#FFFFFF" : "#000000" : c;
}
function textBoxOf(b) {
  const t = b.textBox;
  if (t && [t.x, t.y, t.w, t.h].every(Number.isFinite) && t.w > 0 && t.h > 0)
    return { x: t.x, y: t.y, w: Math.max(4, t.w), h: Math.max(4, t.h) };
  const curved = b.shape !== "rect";
  const ix = curved ? b.w * 0.146 : Math.min(b.w * 0.06, 24);
  const iy = curved ? b.h * 0.146 : Math.min(b.h * 0.06, 24);
  return { x: b.x + ix, y: b.y + iy, w: Math.max(4, b.w - ix * 2), h: Math.max(4, b.h - iy * 2) };
}
function maskPath(b, grow = 0) {
  const r = (n) => Math.round(n * 100) / 100;
  if (b.shape === "polygon" && b.points && b.points.length >= 3) {
    const cx = b.points.reduce((s, p) => s + p[0], 0) / b.points.length;
    const cy = b.points.reduce((s, p) => s + p[1], 0) / b.points.length;
    const pts = grow ? b.points.map(([x, y]) => {
      const d = Math.hypot(x - cx, y - cy) || 1;
      return [x + (x - cx) / d * grow, y + (y - cy) / d * grow];
    }) : b.points;
    return `M${pts.map(([x, y]) => `${r(x)} ${r(y)}`).join("L")}Z`;
  }
  const x = b.x - grow;
  const y = b.y - grow;
  const w = b.w + grow * 2;
  const h = b.h + grow * 2;
  if (b.shape === "rect")
    return `M${r(x)} ${r(y)}H${r(x + w)}V${r(y + h)}H${r(x)}Z`;
  const rx = w / 2;
  const ry = h / 2;
  return `M${r(x)} ${r(y + ry)}A${r(rx)} ${r(ry)} 0 1 0 ${r(x + w)} ${r(y + ry)}A${r(rx)} ${r(ry)} 0 1 0 ${r(x)} ${r(y + ry)}Z`;
}
function bubbleContains(b, px, py) {
  if (px < b.x || py < b.y || px > b.x + b.w || py > b.y + b.h)
    return false;
  if (b.shape === "rect")
    return true;
  if (b.shape === "polygon" && b.points && b.points.length >= 3) {
    let inside = false;
    const pts = b.points;
    for (let i = 0, j = pts.length - 1;i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if (yi > py !== yj > py && px < (xj - xi) * (py - yi) / (yj - yi) + xi)
        inside = !inside;
    }
    return inside;
  }
  const nx = (px - (b.x + b.w / 2)) / (b.w / 2);
  const ny = (py - (b.y + b.h / 2)) / (b.h / 2);
  return nx * nx + ny * ny <= 1;
}
function bubbleAt(bubbles, x, y) {
  let hit = null;
  for (const b of bubbles)
    if (bubbleContains(b, x, y) && (!hit || b.order >= hit.order))
      hit = b;
  return hit;
}

// repo/packages/omc-js/src/sniff.ts
var startsWith = (data, sig, at = 0) => sig.every((b, i) => data[at + i] === b);
var ascii = (s) => Array.from(s, (c) => c.charCodeAt(0));
function sniffImage(data) {
  if (data.length >= 12 && startsWith(data, ascii("RIFF")) && startsWith(data, ascii("WEBP"), 8))
    return "image/webp";
  if (startsWith(data, [137, 80, 78, 71, 13, 10, 26, 10]))
    return "image/png";
  if (data.length >= 3 && startsWith(data, [255, 216, 255]))
    return "image/jpeg";
  return null;
}
function imageInfo(data) {
  const type = sniffImage(data);
  if (!type)
    return null;
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const has = (i, n) => i + n <= data.length;
  const u24 = (i) => data[i] | data[i + 1] << 8 | data[i + 2] << 16;
  if (type === "image/webp") {
    if (!has(12, 18))
      return null;
    const chunk = String.fromCharCode(...data.subarray(12, 16));
    if (chunk === "VP8 ")
      return { type, width: view.getUint16(26, true) & 16383, height: view.getUint16(28, true) & 16383, animated: false };
    if (chunk === "VP8L") {
      if (!has(21, 4))
        return null;
      const bits = view.getUint32(21, true);
      return { type, width: (bits & 16383) + 1, height: (bits >>> 14 & 16383) + 1, animated: false };
    }
    if (chunk === "VP8X")
      return { type, width: u24(24) + 1, height: u24(27) + 1, animated: (data[20] & 2) !== 0 };
    return null;
  }
  if (type === "image/png") {
    if (!has(16, 8))
      return null;
    let animated = false;
    for (let p = 8;p + 8 <= data.length; ) {
      const n = view.getUint32(p);
      const name = String.fromCharCode(...data.subarray(p + 4, p + 8));
      if (name === "acTL")
        animated = true;
      if (name === "IDAT" || name === "IEND")
        break;
      p += 12 + n;
    }
    return { type, width: view.getUint32(16), height: view.getUint32(20), animated };
  }
  let i = 2;
  while (i + 9 < data.length) {
    if (data[i] !== 255) {
      i++;
      continue;
    }
    const m = data[i + 1];
    if (m >= 192 && m <= 207 && m !== 196 && m !== 200 && m !== 204) {
      return { type, width: data[i + 7] << 8 | data[i + 8], height: data[i + 5] << 8 | data[i + 6], animated: false };
    }
    i += m === 216 || m === 1 || m >= 208 && m <= 215 ? 2 : 2 + (data[i + 2] << 8 | data[i + 3]);
  }
  return null;
}
function fontMagicMatches(format, data) {
  switch (format) {
    case "woff2":
      return startsWith(data, ascii("wOF2"));
    case "ttf":
      return startsWith(data, [0, 1, 0, 0]) || startsWith(data, ascii("true"));
    case "otf":
      return startsWith(data, ascii("OTTO"));
    default:
      return false;
  }
}
var FONT_MIME = { woff2: "font/woff2", ttf: "font/ttf", otf: "font/otf" };

// repo/packages/omc-js/src/file.ts
class OmcFile {
  manifest;
  warnings;
  entries;
  images;
  bytes;
  families = {};
  byName;
  constructor(bytes, manifest, entries, images, warnings) {
    this.bytes = bytes;
    this.manifest = manifest;
    this.entries = entries;
    this.images = images;
    this.warnings = warnings;
    this.byName = new Map(entries.map((e) => [e.name, e]));
  }
  has(path) {
    return this.byName.has(path);
  }
  read(path) {
    const e = this.byName.get(path);
    if (!e)
      throw new OmcError("invalid", `No entry "${path}" in the archive.`);
    return this.bytes.subarray(e.offset, e.offset + e.size);
  }
  blob(path) {
    const font = this.manifest.fonts.find((f) => f.filePath === path);
    const type = this.images.get(path)?.type ?? (font ? FONT_MIME[font.format] : "application/octet-stream");
    return new Blob([this.read(path)], { type });
  }
}
function jsonDepth(text) {
  let depth = 0;
  let max = 0;
  let inString = false;
  for (let i = 0;i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (inString) {
      if (c === 92)
        i++;
      else if (c === 34)
        inString = false;
    } else if (c === 34)
      inString = true;
    else if (c === 123 || c === 91)
      max = Math.max(max, ++depth);
    else if (c === 125 || c === 93)
      depth--;
  }
  return max;
}
function duplicateKey(text) {
  const stack = [];
  const re = /"((?:[^"\\]|\\.)*)"\s*(:)?|[{}[\]]/g;
  const kinds = [];
  let m;
  while (m = re.exec(text)) {
    const t = m[0];
    if (t === "{") {
      stack.push(new Set);
      kinds.push("{");
    } else if (t === "[")
      kinds.push("[");
    else if (t === "}") {
      stack.pop();
      kinds.pop();
    } else if (t === "]")
      kinds.pop();
    else if (m[2] && kinds[kinds.length - 1] === "{") {
      const set = stack[stack.length - 1];
      const key = JSON.parse(`"${m[1]}"`);
      if (set.has(key))
        return key;
      set.add(key);
    }
  }
  return null;
}
async function readOmc(input) {
  if (typeof Blob !== "undefined" && input instanceof Blob) {
    if (input.size > OMC_LIMITS.archiveBytes)
      throw new OmcError("limit", "The file is larger than the 2 GiB limit.");
    return readOmcSync(new Uint8Array(await input.arrayBuffer()));
  }
  return readOmcSync(input);
}
function readOmcSync(input) {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const entries = readZipEntries(bytes);
  const warnings = [];
  const byName = new Map(entries.map((e) => [e.name, e]));
  const data = (e) => bytes.subarray(e.offset, e.offset + e.size);
  const mimeEntry = byName.get("mimetype");
  if (!mimeEntry)
    throw new OmcError("mimetype", "Not an .omc file: the mimetype entry is missing.");
  const mime = new TextDecoder().decode(data(mimeEntry));
  if (mime !== OMC_MIMETYPE)
    throw new OmcError("mimetype", `Not an .omc file: unexpected mimetype "${mime}".`);
  if (entries[0] !== mimeEntry || mimeEntry.offset !== 38)
    warnings.push("The mimetype entry is not first or has an extra field.");
  const manifestEntry = byName.get("manifest.json");
  if (!manifestEntry)
    throw new OmcError("manifest", "manifest.json is missing.");
  if (manifestEntry.size > OMC_LIMITS.manifestBytes)
    throw new OmcError("limit", "manifest.json is larger than 16 MiB.");
  const text = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(data(manifestEntry));
  if (text.charCodeAt(0) === 65279)
    warnings.push("manifest.json starts with a byte-order mark.");
  if (jsonDepth(text) > OMC_LIMITS.jsonDepth)
    throw new OmcError("limit", `manifest.json nests deeper than ${OMC_LIMITS.jsonDepth} levels.`);
  let raw;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ""));
  } catch {
    throw new OmcError("manifest", "manifest.json is not valid JSON.");
  }
  const dup = duplicateKey(text);
  if (dup)
    warnings.push(`manifest.json repeats the key "${dup}" in one object.`);
  if (!raw || typeof raw !== "object" || !raw.series || !raw.chapter || !Array.isArray(raw.pages))
    throw new OmcError("manifest", "manifest.json is incomplete.");
  const major = Number(String(raw.specVersion ?? "").split(".")[0]);
  if (major !== 1)
    throw new OmcError("version", `Format version ${raw.specVersion ?? "(none)"} is not supported; this library reads 1.x.`);
  if (raw.pages.length > OMC_LIMITS.pages)
    throw new OmcError("limit", `${raw.pages.length} pages; the limit is ${OMC_LIMITS.pages}.`);
  raw.pages.forEach((p, i) => {
    if ((p.bubbles?.length ?? 0) > OMC_LIMITS.bubblesPerPage)
      throw new OmcError("limit", `Page ${i + 1} has more than ${OMC_LIMITS.bubblesPerPage} bubbles.`);
  });
  const manifest = normalizeManifest(raw);
  const present = (p) => !!p && isValidEntryName(p) && byName.has(p);
  const images = new Map;
  const checkImage = (path, what) => {
    const info = imageInfo(data(byName.get(path)));
    if (!info)
      throw new OmcError("image", `${what} ${path} is not a WebP, PNG or JPEG image.`);
    if (info.width > OMC_LIMITS.imageSide || info.height > OMC_LIMITS.imageSide || info.width * info.height > OMC_LIMITS.imagePixels) {
      throw new OmcError("limit", `${what} ${path} is ${info.width}×${info.height} px, over the image limit.`);
    }
    if (info.animated)
      warnings.push(`${path} is animated; only its first frame is shown.`);
    images.set(path, info);
    return info;
  };
  manifest.pages.forEach((p, i) => {
    if (!isValidEntryName(p.imagePath))
      throw new OmcError("entry-name", `Page ${i + 1} has an invalid image path "${p.imagePath}".`);
    if (!byName.has(p.imagePath))
      throw new OmcError("missing-image", `Page ${i + 1}: ${p.imagePath} is missing from the archive.`);
    const info = images.get(p.imagePath) ?? checkImage(p.imagePath, `Page ${i + 1}`);
    if (p.width > 0 && p.height > 0 && Math.abs(p.width / p.height - info.width / info.height) / (p.width / p.height) > 0.01) {
      warnings.push(`Page ${i + 1}: the image is ${info.width}×${info.height} but the manifest says ${p.width}×${p.height}; the aspect ratios differ.`);
    }
  });
  for (const [slot, label] of [[manifest.series, "Series cover"], [manifest.chapter, "Chapter cover"]]) {
    if (!slot.coverPath)
      continue;
    if (!present(slot.coverPath)) {
      warnings.push(`${label} ${slot.coverPath} is missing.`);
      slot.coverPath = null;
    } else
      checkImage(slot.coverPath, label);
  }
  for (const page of manifest.pages) {
    for (const b of page.bubbles) {
      if (!b.patchPath)
        continue;
      if (!present(b.patchPath)) {
        warnings.push(`Patch ${b.patchPath} is missing; that mask falls back to a fill.`);
        delete b.patchPath;
        if (b.maskMode === "patch")
          b.maskMode = "fill";
      } else
        checkImage(b.patchPath, "Patch");
    }
  }
  manifest.fonts = manifest.fonts.filter((f) => {
    if (!present(f.filePath)) {
      warnings.push(`Font "${f.id}" (${f.filePath}) is missing; a system font is used.`);
      return false;
    }
    const e = byName.get(f.filePath);
    if (e.size > OMC_LIMITS.fontBytes) {
      warnings.push(`Font "${f.id}" is larger than 32 MiB; dropped.`);
      return false;
    }
    if (!fontMagicMatches(f.format, data(e))) {
      warnings.push(`Font "${f.id}" does not match its declared format; dropped.`);
      return false;
    }
    return true;
  });
  for (const issue of validateManifest(manifest))
    warnings.push(`manifest${issue.path}: ${issue.message}`);
  return new OmcFile(bytes, manifest, entries, images, warnings);
}
function writeOmc(manifest, files, options = {}) {
  const m = structuredClone(manifest);
  m.specVersion ||= OMC_SPEC_VERSION;
  if (options.autoRequires !== false) {
    const used = requiredFeatures(m);
    if (used.length)
      m.requires = used;
    else
      delete m.requires;
  }
  const issues = validateManifest(m);
  const bin = (v) => v instanceof Uint8Array ? v : new Uint8Array(v);
  const order = referencedPaths(m);
  for (const p of order) {
    if (!files[p])
      issues.push({ level: "error", path: p, message: "is referenced by the manifest but was not given" });
  }
  for (const page of m.pages) {
    const f = files[page.imagePath];
    if (!f)
      continue;
    const info = imageInfo(bin(f));
    if (!info)
      issues.push({ level: "error", path: page.imagePath, message: "is not a WebP, PNG or JPEG image" });
    else if (info.animated)
      issues.push({ level: "error", path: page.imagePath, message: "is animated" });
    else if (info.width > OMC_LIMITS.imageSide || info.height > OMC_LIMITS.imageSide || info.width * info.height > OMC_LIMITS.imagePixels) {
      issues.push({ level: "error", path: page.imagePath, message: "is over the image size limit" });
    }
  }
  for (const font of m.fonts) {
    const f = files[font.filePath];
    if (f && !fontMagicMatches(font.format, bin(f)))
      issues.push({ level: "error", path: font.filePath, message: `does not look like a ${font.format} font` });
  }
  const errors = issues.filter((i) => i.level === "error");
  if (errors.length && !options.force) {
    throw new OmcError("invalid", `The chapter is not valid:
${errors.map((e) => `${e.path} ${e.message}`).join(`
`)}`);
  }
  const json = new TextEncoder().encode(JSON.stringify(m, null, 2));
  if (json.byteLength > OMC_LIMITS.manifestBytes)
    throw new OmcError("limit", "manifest.json would be larger than 16 MiB.");
  const extra = Object.keys(files).filter((p) => !order.includes(p) && p !== "manifest.json" && p !== "mimetype");
  const entries = [
    { name: "manifest.json", data: json },
    ...[...order, ...extra].filter((p) => files[p]).map((p) => ({ name: p, data: bin(files[p]) }))
  ];
  return { bytes: writeZip(entries), issues };
}
// repo/packages/omc-js/src/layout.ts
var MIN_FONT_SIZE = 6;
var RUBY_SCALE = 0.5;
var RUBY_PITCH = 0.5;
function canvasMeasurer(ctx) {
  let c = ctx ?? null;
  const get = () => {
    if (c)
      return c;
    if (typeof OffscreenCanvas !== "undefined")
      c = new OffscreenCanvas(4, 4).getContext("2d");
    else if (typeof document !== "undefined")
      c = document.createElement("canvas").getContext("2d");
    if (!c)
      throw new Error("No canvas available to measure text: pass a TextMeasurer in options.measurer.");
    return c;
  };
  return {
    measure(text, font) {
      const ctx2 = get();
      ctx2.font = font;
      return ctx2.measureText(text).width;
    }
  };
}
var defaultMeasurer = null;
function isVertical(b, lang) {
  if (b.writingMode === "vertical")
    return true;
  if (b.writingMode === "horizontal")
    return false;
  const base = lang.split("-")[0].toLowerCase();
  return (base === "ja" || base === "zh") && b.h > b.w * 1.15;
}
var LINE_START_FORBIDDEN = new Set(Array.from("、。，．・：；？！‼⁇⁈⁉）〕］｝〉》」』】〙〗〟’”｠»ゝゞーァィゥェォッャュョヮヵヶぁぃぅぇぉっゃゅょゎゕゖㇰㇱㇲㇳㇴㇵㇶㇷㇸㇹㇺㇻㇼㇽㇾㇿ々〻‐゠–〜～…‥,.!?:;)]}"));
var ROTATED = new Set(Array.from("ー－～〜…‥—―（）「」『』【】〔〕〈〉《》［］｛｝〘〙〖〗"));
var RAISED = new Set(Array.from("、。，．"));
var TCY_MARKS = new Set(["!!", "!?", "?!", "??"]);
function roleStyle(role, lang) {
  return {
    weight: role === "shout" || role === "sfx" ? 800 : 600,
    italic: role === "thought" && !isCjk(lang),
    upper: role === "shout" || role === "sfx",
    letterSpacing: role === "sfx" ? 0.04 : 0
  };
}
function fontOf(size, run, base, family) {
  const weight = run.bold ? Math.max(base.weight, 800) : base.weight;
  const italic = run.italic !== base.italic;
  return `${italic ? "italic " : ""}${weight} ${size.toFixed(2)}px ${family}`;
}
var isUpright = (ch) => (ch.codePointAt(0) ?? 0) >= 11904;
var firstChar = (t) => textChars(t.segs[0]?.text ?? "")[0];
function tokenize(runs, breakAll, showRuby) {
  const out = [];
  let word = [];
  const flushWord = () => {
    if (word.length)
      out.push({ segs: word, space: false, newline: false });
    word = [];
  };
  for (const run of runs) {
    if (run.ruby && showRuby) {
      const chars = textChars(run.text);
      const units = run.ruby.length > 1 && run.ruby.length === chars.length ? chars.map((ch, k) => ({ text: ch, run, ruby: run.ruby[k] })) : [{ text: run.text, run, ruby: run.ruby.join("") }];
      if (breakAll)
        for (const u of units)
          out.push({ segs: [u], space: false, newline: false });
      else
        word.push(...units);
      continue;
    }
    for (const part of run.text.split(/(\n)/)) {
      if (part === `
`) {
        flushWord();
        out.push({ segs: [], space: false, newline: true });
        continue;
      }
      if (breakAll) {
        for (const ch of textChars(part)) {
          if (/\s/.test(ch))
            flushWord();
          out.push({ segs: [{ text: ch, run }], space: /\s/.test(ch), newline: false });
        }
        continue;
      }
      for (const p of part.split(/(\s+)/).filter(Boolean)) {
        if (/^\s+$/.test(p)) {
          flushWord();
          out.push({ segs: [{ text: p, run }], space: true, newline: false });
        } else
          word.push({ text: p, run });
      }
    }
  }
  flushWord();
  return out;
}
var hasRubySegs = (tokens) => tokens.some((t) => t.segs.some((s) => s.ruby));
function layoutHorizontal(m, tokens, size, b, family, style, box, breakAll) {
  const rubySize = size * RUBY_SCALE;
  const spacing = style.letterSpacing * size;
  const measure = (seg, space) => {
    const bw = m.measure(seg.text, fontOf(size, seg.run, style, family)) + textChars(seg.text).length * spacing;
    if (!seg.ruby)
      return { seg, w: bw, bw, rw: 0, space };
    const rw = m.measure(seg.ruby, fontOf(rubySize, seg.run, style, family)) + textChars(seg.ruby).length * spacing;
    return { seg, w: Math.max(bw, rw), bw, rw, space };
  };
  const lines = [[]];
  let lineW = 0;
  let splitWord = false;
  const cur = () => lines[lines.length - 1];
  const push = (item) => {
    cur().push(item);
    lineW += item.w;
  };
  const breakLine = () => {
    const line = cur();
    while (line.length && line[line.length - 1].space)
      line.pop();
    lines.push([]);
    lineW = 0;
  };
  for (const t of tokens) {
    if (t.newline) {
      breakLine();
      continue;
    }
    if (t.space && cur().length === 0)
      continue;
    const items = t.segs.map((s) => measure(s, t.space));
    const w = items.reduce((s, i) => s + i.w, 0);
    if (lineW + w > box.w + 0.5 && cur().length && !t.space) {
      if (breakAll && LINE_START_FORBIDDEN.has(firstChar(t))) {
        items.forEach(push);
        continue;
      }
      breakLine();
    }
    if (lineW + w <= box.w + 0.5 || cur().length === 0) {
      const atoms = w > box.w + 0.5 && !t.space ? items.flatMap((i) => i.seg.ruby ? [i] : textChars(i.seg.text).map((ch) => measure({ text: ch, run: i.seg.run }, false))) : null;
      if (atoms && atoms.length > 1) {
        splitWord = true;
        for (const a of atoms) {
          if (lineW + a.w > box.w + 0.5 && cur().length)
            breakLine();
          push(a);
        }
        continue;
      }
      items.forEach(push);
    } else {
      breakLine();
    }
  }
  const last = cur();
  while (last.length && last[last.length - 1].space)
    last.pop();
  if (!last.length && lines.length > 1)
    lines.pop();
  const ruby = hasRubySegs(tokens);
  const lh = size * (1.18 + (ruby ? RUBY_PITCH : 0));
  const totalH = lines.length * lh;
  const fits = totalH <= box.h + 1 && !splitWord;
  const pieces = [];
  let y = box.y + (box.h - totalH) / 2 + lh / 2 + (ruby ? size * 0.25 : 0);
  for (const line of lines) {
    const w = line.reduce((s, i) => s + i.w, 0);
    let x = b.align === "left" ? box.x : b.align === "right" ? box.x + box.w - w : box.x + (box.w - w) / 2;
    for (const item of line) {
      if (!item.space) {
        const { seg } = item;
        pieces.push({ text: seg.text, x: x + (item.w - item.bw) / 2, y, font: fontOf(size, seg.run, style, family), sideways: false });
        if (seg.ruby) {
          pieces.push({ text: seg.ruby, x: x + (item.w - item.rw) / 2, y: y - size * 0.75, font: fontOf(rubySize, seg.run, style, family), sideways: false, ruby: true });
        }
      }
      x += item.w;
    }
    y += lh;
  }
  return { pieces, fits };
}
function cellKind(ch) {
  if (RAISED.has(ch))
    return "raised";
  if (ROTATED.has(ch))
    return "rotated";
  return isUpright(ch) || /\s/.test(ch) ? "upright" : "sideways";
}
function verticalCells(tokens) {
  const chars = [];
  for (const t of tokens) {
    if (t.newline)
      chars.push(null);
    else
      for (const s of t.segs) {
        if (s.ruby)
          chars.push({ seg: s });
        else
          for (const ch of textChars(s.text))
            chars.push({ ch, run: s.run });
      }
  }
  const chAt = (i) => {
    const c = chars[i];
    return c && "ch" in c ? c.ch : "";
  };
  const digit = (i) => /^[0-9]$/.test(chAt(i));
  const mark = (i) => /^[!?]$/.test(chAt(i));
  const out = [];
  for (let i = 0;i < chars.length; i++) {
    const c = chars[i];
    if (!c) {
      out.push(null);
      continue;
    }
    if ("seg" in c) {
      out.push({ text: c.seg.text, run: c.seg.run, kind: "upright", ruby: c.seg.ruby });
      continue;
    }
    if (digit(i) && !digit(i - 1)) {
      let n = 1;
      while (digit(i + n))
        n++;
      if (n <= 2) {
        out.push({ text: Array.from({ length: n }, (_, k) => chAt(i + k)).join(""), run: c.run, kind: "tcy" });
        i += n - 1;
        continue;
      }
    }
    if (mark(i) && mark(i + 1) && !mark(i - 1) && !mark(i + 2) && TCY_MARKS.has(c.ch + chAt(i + 1))) {
      out.push({ text: c.ch + chAt(i + 1), run: c.run, kind: "tcy" });
      i++;
      continue;
    }
    out.push({ text: c.ch, run: c.run, kind: cellKind(c.ch) });
  }
  return out;
}
function placeVertical(text, kind, w, font, cx, y, em) {
  const p = { text, x: cx - w / 2, y: y + em / 2, font, sideways: false };
  if (kind === "sideways")
    Object.assign(p, { x: cx, y, sideways: true });
  else if (kind === "rotated")
    Object.assign(p, { x: cx, y: y + (em - w) / 2, sideways: true });
  else if (kind === "raised")
    Object.assign(p, { x: p.x + em / 2, y: p.y - em / 2 });
  else if (kind === "tcy" && w > em)
    Object.assign(p, { x: cx - em / 2, maxWidth: em });
  return p;
}
function layoutVertical(m, tokens, size, b, family, style, box) {
  const rubySize = size * RUBY_SCALE;
  const cols = [[]];
  let colH = 0;
  for (const c of verticalCells(tokens)) {
    if (!c) {
      cols.push([]);
      colH = 0;
      continue;
    }
    let cell;
    const font = fontOf(size, c.run, style, family);
    if (c.ruby) {
      const base = textChars(c.text).map((ch) => {
        const kind = cellKind(ch);
        const w = m.measure(ch, font);
        return { text: ch, kind, w, adv: kind === "sideways" ? w : size };
      });
      const rFont = fontOf(rubySize, c.run, style, family);
      const reading = textChars(c.ruby).map((ch) => ({ text: ch, kind: ROTATED.has(ch) ? "rotated" : "upright", w: m.measure(ch, rFont), adv: rubySize }));
      const baseLen = base.reduce((s, x) => s + x.adv, 0);
      const rubyLen = reading.length * rubySize;
      cell = { ...c, w: 0, adv: Math.max(baseLen, rubyLen), base, reading, baseLen, rubyLen };
    } else {
      const w = m.measure(c.text, font);
      cell = { ...c, w, adv: c.kind === "sideways" ? w : size };
    }
    const col = cols[cols.length - 1];
    if (colH + cell.adv > box.h + 0.5 && col.length && !LINE_START_FORBIDDEN.has(textChars(c.text)[0])) {
      cols.push([]);
      colH = 0;
    }
    cols[cols.length - 1].push(cell);
    colH += cell.adv;
  }
  const ruby = hasRubySegs(tokens);
  const colW = size * (1.35 + (ruby ? RUBY_PITCH : 0));
  const totalW = cols.length * colW;
  const fits = totalW <= box.w + 1;
  const pieces = [];
  let cx = box.x + (box.w + totalW) / 2 - colW / 2;
  for (const col of cols) {
    const bx = cx - (ruby ? size * 0.25 : 0);
    const h = col.reduce((s, c) => s + c.adv, 0);
    let y = b.align === "left" ? box.y : b.align === "right" ? box.y + box.h - h : box.y + (box.h - h) / 2;
    for (const cell of col) {
      const font = fontOf(size, cell.run, style, family);
      if (cell.base && cell.reading) {
        let by = y + (cell.adv - cell.baseLen) / 2;
        for (const s of cell.base) {
          if (s.text.trim())
            pieces.push(placeVertical(s.text, s.kind, s.w, font, bx, by, size));
          by += s.adv;
        }
        const rubyFont = fontOf(rubySize, cell.run, style, family);
        let ry = y + (cell.adv - cell.rubyLen) / 2;
        for (const s of cell.reading) {
          if (s.text.trim())
            pieces.push({ ...placeVertical(s.text, s.kind, s.w, rubyFont, bx + size * 0.75, ry, rubySize), ruby: true });
          ry += s.adv;
        }
      } else if (cell.text.trim()) {
        pieces.push(placeVertical(cell.text, cell.kind, cell.w, font, bx, y, size));
      }
      y += cell.adv;
    }
    cx -= colW;
  }
  return { pieces, fits };
}
function safeLocale(lang) {
  try {
    return Intl.getCanonicalLocales(lang)[0];
  } catch {
    return;
  }
}
function fontFamilyFor(b, lang, options = {}) {
  const id = resolveFontId(b, lang, options.fonts ?? []);
  const family = id ? options.families?.[id] : undefined;
  return family ? `"${family}", ${fallbackFonts(lang)}` : fallbackFonts(lang);
}
function layoutBubbleText(b, text, lang, options = {}) {
  const measurer = options.measurer ?? (defaultMeasurer ??= canvasMeasurer());
  const style = roleStyle(b.role, lang);
  const family = fontFamilyFor(b, lang, options);
  const locale = safeLocale(lang);
  const upper = (s) => style.upper ? s.toLocaleUpperCase(locale) : s;
  const runs = parseRich(text.replace(/\r\n?/g, `
`)).map((r) => ({ ...r, text: upper(r.text), ruby: r.ruby?.map(upper) }));
  const vertical = isVertical(b, lang);
  const box = textBoxOf(b);
  const breakAll = vertical || isCjk(lang);
  const tokens = tokenize(runs, breakAll, options.ruby !== false);
  for (let k = 0;; k++) {
    const size = Math.max(MIN_FONT_SIZE, b.fontSize * 0.93 ** k);
    const r = vertical ? layoutVertical(measurer, tokens, size, b, family, style, box) : layoutHorizontal(measurer, tokens, size, b, family, style, box, breakAll);
    if (r.fits || size <= MIN_FONT_SIZE || k > 200) {
      return { size, pieces: r.pieces, fits: r.fits, vertical, box, letterSpacing: style.letterSpacing * size };
    }
  }
}
// repo/packages/omc-js/src/kanjiGrades.ts
var KANJI_BY_GRADE = {
  1: "一右雨円王音下火花貝学気休玉金九空月犬見五口校左三山四子糸字耳七車手十出女小上森人水正生青石赤先千川早草足村大男竹中虫町天田土二日入年白八百文本名木目夕立力林六",
  2: "引羽雲園遠黄何夏家科歌画会回海絵外角楽活間丸岩顔帰汽記弓牛魚京強教近兄形計元原言古戸午後語交光公工広考行高合国黒今才細作算姉市思止紙寺時自室社弱首秋週春書少場色食心新親図数星晴声西切雪線船前組走多太体台谷知地池茶昼朝長鳥直通弟店点電冬刀東当答頭同道読内南肉馬買売麦半番父風分聞米歩母方北妹毎万明鳴毛門夜野矢友曜用来理里話",
  3: "悪安暗委意医育員飲院運泳駅央横屋温化荷界開階寒感漢館岸期起客宮急球究級去橋業局曲銀区苦具君係軽決血研県庫湖向幸港号根祭坂皿仕使始指死詩歯事持次式実写者主取守酒受州拾終習集住重宿所暑助勝商昭消章乗植深申真神身進世整昔全想相送息速族他打対待代第題炭短談着柱注丁帳調追定庭笛鉄転登都度島投湯等豆動童農波配倍箱畑発反板悲皮美鼻筆氷表病秒品負部服福物平返勉放味命面問役薬油有由遊予様洋羊葉陽落流旅両緑礼列練路和",
  4: "愛案以位衣井茨印栄英塩岡沖億加果課貨芽賀改械害街各覚潟完官管観関願器岐希旗機季議求泣給挙漁競共協鏡極熊訓群軍郡径景芸欠結健建験固候功好康香佐差最菜材阪崎埼昨刷察札参散産残司氏試児滋治辞鹿失借種周祝順初唱松焼照省笑城信臣成清静席積折節説戦浅選然倉巣争側束続卒孫帯隊達単置仲兆低底的典伝徒努灯働徳特栃奈縄熱念敗梅博飯飛必媛標票不付夫富府阜副兵別変辺便包法望牧末満未民無約勇要養浴利梨陸料良量輪類令例冷連労老録",
  5: "圧囲易移因営永衛液益演往応仮価可河過解快格確額刊幹慣眼喜基寄紀規技義逆久救旧居許境興均禁句型経潔件検険減現限個故護効厚構耕航講鉱告混査再妻採災際在罪財桜殺雑賛酸史士師志支枝資飼似示識質舎謝授修術述準序招証象賞常情条状織職制勢性政精製税績責接設絶祖素総像増造則測属損態貸団断築貯張停提程適統堂導銅得毒独任燃能破判版犯比肥費非備評貧婦布武復複仏粉編弁保墓報豊暴貿防脈務夢迷綿輸余容率略留領歴",
  6: "異胃遺域宇映延沿恩我灰拡閣革割株巻干看簡危揮机貴疑吸供胸郷勤筋敬系警劇激穴券憲権絹厳源呼己誤后孝皇紅鋼降刻穀骨困砂座済裁策冊蚕姿私至視詞誌磁射捨尺若樹収宗就衆従縦縮熟純処署諸除傷将承障蒸針仁垂推寸盛聖誠舌宣専泉洗染銭善創奏層操窓装臓蔵存尊退宅担探誕暖段値宙忠著庁潮腸頂賃痛敵展党糖討届難乳認納脳派俳拝背肺班晩否批秘俵腹奮並閉陛片補暮宝訪亡忘棒枚幕密盟模訳優郵預幼欲翌乱卵覧裏律臨朗論",
  8: "亜哀挨握扱宛闇依偉威尉慰椅為畏維緯萎違壱逸稲芋咽姻淫陰隠韻臼渦唄浦餌影詠鋭疫悦謁越閲宴怨援炎煙猿縁艶鉛汚凹奥押旺欧殴翁憶臆乙俺卸穏佳嫁寡暇架禍稼箇苛華菓蚊牙雅餓介塊壊怪悔懐戒拐皆劾崖慨概涯蓋該骸垣柿嚇核殻獲穫較郭隔岳顎掛喝括渇滑葛褐轄且釜鎌刈瓦乾冠勘勧喚堪寛患憾換敢棺款歓汗環甘監緩缶肝艦貫還鑑閑陥韓含玩頑企伎奇幾忌既棋棄畿祈軌輝飢騎鬼亀偽儀宜戯擬欺犠菊吉喫詰却脚虐丘及朽窮糾巨拒拠虚距享凶叫峡恐恭挟況狂狭矯脅響驚仰凝暁僅巾錦斤琴緊菌襟謹吟駆駒愚虞偶遇隅串屈掘窟靴繰桑勲薫傾刑啓契恵慶憩掲携渓稽継茎蛍詣鶏迎鯨撃隙桁傑倹兼剣圏堅嫌懸拳献肩謙賢軒遣鍵顕幻弦玄舷孤弧枯股虎誇雇顧鼓互呉娯御悟碁乞侯勾喉坑孔巧恒慌抗拘控攻更梗江洪溝甲硬稿絞綱肯荒衡貢購郊酵項剛拷豪克酷獄腰込頃墾婚恨懇昆痕紺魂唆沙詐鎖挫債催塞宰彩栽歳采砕斎載剤咲削搾柵索錯拶撮擦傘惨桟斬暫伺刺嗣施旨祉紫肢脂諮賜雌侍慈璽軸執嫉湿漆疾芝赦斜煮遮蛇邪爵酌釈寂朱殊狩珠腫趣儒呪寿需囚愁秀臭舟襲蹴酬醜充柔汁渋獣銃叔淑粛塾俊瞬准循旬殉潤盾巡遵庶緒叙徐償匠升召奨宵尚床彰抄掌昇晶沼渉焦症硝礁祥称粧紹肖衝訟詔詳鐘丈冗剰壌嬢浄畳譲醸錠嘱飾拭殖触辱尻伸侵唇娠寝審慎振浸紳芯薪診辛震刃尋甚尽腎迅陣須酢吹帥炊睡粋衰遂酔随髄崇枢据杉裾澄瀬畝是凄姓征牲誓請逝醒斉隻惜戚斥析籍脊跡拙摂窃仙占扇栓潜煎旋繊羨腺薦詮践遷鮮漸禅繕膳塑措曽狙疎礎租粗訴阻遡僧双喪壮爽捜掃挿曹槽燥痩荘葬藻遭霜騒憎贈促即捉俗賊袖遜汰唾堕妥惰駄堆耐怠戴替泰滞胎袋逮滝卓択拓沢濯託濁諾但奪脱棚誰丹嘆旦淡端綻胆鍛壇弾恥痴稚致遅畜蓄逐秩窒嫡抽衷酎鋳駐弔彫徴懲挑眺聴超跳勅捗朕沈珍鎮陳津墜椎塚漬潰坪爪釣鶴亭偵貞呈堤帝廷抵締艇訂諦逓邸泥摘滴溺哲徹撤迭添貼殿吐塗妬斗渡賭途奴怒倒凍唐塔悼搭桃棟盗痘筒到藤謄踏逃透陶騰闘憧洞瞳胴峠匿督篤凸突屯豚頓曇鈍那謎鍋軟尼弐匂虹如尿妊忍寧猫捻粘悩濃把覇婆罵廃排杯輩培媒賠陪伯拍泊舶薄迫漠爆縛箸肌鉢髪伐罰抜閥伴帆搬斑氾汎畔繁般藩販範煩頒盤蛮卑妃彼扉披泌疲碑罷被避尾微眉匹膝肘姫漂描苗浜賓頻敏瓶怖扶敷普浮符腐膚譜賦赴附侮舞封伏幅覆払沸噴墳憤紛雰丙併塀幣弊柄蔽壁癖蔑偏遍舗捕穂募慕簿倣俸奉峰崩抱泡砲縫胞芳蜂褒邦飽乏傍剖坊妨帽忙房某冒紡肪膨謀貌僕墨撲朴睦勃没堀奔翻凡盆摩磨魔麻埋昧膜枕又抹繭慢漫魅岬蜜妙眠矛霧婿娘冥銘滅免麺茂妄猛盲網耗黙餅戻紋冶弥厄躍柳愉癒諭唯幽悠憂湧猶裕誘雄融与誉妖庸揚揺擁溶窯謡踊抑沃翼羅裸頼雷絡酪嵐欄濫藍吏履璃痢離硫粒隆竜侶慮虜了僚寮涼猟療瞭糧陵倫厘隣瑠塁涙累励鈴隷零霊麗齢暦劣烈裂廉恋錬呂炉賂露廊弄楼浪漏郎麓賄脇惑枠湾腕丼傲刹哺喩嗅嘲毀彙恣惧慄憬拉摯曖楷鬱璧瘍箋籠緻羞訃諧貪踪辣錮塡頰\uD842\uDF9F剝"
};

// repo/packages/omc-js/src/furigana.ts
var KANJI_CLASS = "㐀-䶿一-鿿豈-﫿\\u{20000}-\\u{3134F}々〆〇ヶ";
var KANJI = new RegExp(`[${KANJI_CLASS}]`, "u");
var KANJI_RUNS = new RegExp(`[${KANJI_CLASS}]+|[^${KANJI_CLASS}]+`, "gu");
var isKanji = (ch) => KANJI.test(ch);
function toHiragana(s) {
  return s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 96));
}
function alignReading(surface, reading) {
  if (!reading || reading === "*" || !KANJI.test(surface))
    return [{ text: surface }];
  const hira = toHiragana(reading);
  const parts = surface.match(KANJI_RUNS) ?? [surface];
  const pattern = parts.map((p) => KANJI.test(p) ? "(.+?)" : `(${toHiragana(p).replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`).join("");
  const m = new RegExp(`^${pattern}$`, "u").exec(hira);
  if (!m)
    return hira === toHiragana(surface) ? [{ text: surface }] : [{ text: surface, ruby: hira }];
  return parts.map((p, i) => KANJI.test(p) ? { text: p, ruby: m[i + 1] } : { text: p });
}
function addReadings(text, tokenizer) {
  if (!KANJI.test(text))
    return text;
  const out = [];
  for (const run of parseRich(text)) {
    if (run.ruby || !KANJI.test(run.text)) {
      out.push(run);
      continue;
    }
    for (const token of tokenizer.tokenize(run.text)) {
      for (const part of alignReading(token.surface_form, token.reading)) {
        out.push({ text: part.text, bold: run.bold, italic: run.italic, ...part.ruby ? { ruby: [part.ruby] } : {} });
      }
    }
  }
  return serializeRich(out);
}
function needsReadings(text) {
  return KANJI.test(text) && parseRich(text).some((r) => !r.ruby && KANJI.test(r.text));
}
var FURIGANA_LEVELS = [
  { value: 0, label: "Every kanji" },
  { value: 1, label: "Kanji beyond grade 1 (80 known)" },
  { value: 2, label: "Kanji beyond grade 2 (240 known)" },
  { value: 3, label: "Kanji beyond grade 3 (440 known)" },
  { value: 4, label: "Kanji beyond grade 4 (642 known)" },
  { value: 5, label: "Kanji beyond grade 5 (835 known)" },
  { value: 6, label: "Kanji beyond primary school (1,026 known)" },
  { value: 7, label: "Kanji beyond the jōyō list (2,136 known)" }
];
var gradeMap = null;
function kanjiGrade(ch) {
  if (!gradeMap) {
    gradeMap = new Map;
    for (const [grade, chars] of Object.entries(KANJI_BY_GRADE))
      for (const c of chars)
        gradeMap.set(c, Number(grade));
  }
  return gradeMap.get(ch.replace(/\p{M}/gu, ""));
}
function unknownKanji(ch, level) {
  if (!isKanji(ch) || "々〆〇ヶ".includes(ch))
    return false;
  const grade = kanjiGrade(ch);
  return grade === undefined || grade > (level >= 7 ? 8 : level);
}
var GLOSS = /[^ぁ-ゟー]/u;
function rubyForLevel(text, level) {
  if (level <= 0 || !hasRuby(text))
    return text;
  const out = [];
  for (const run of parseRich(text)) {
    if (!run.ruby) {
      out.push(run);
      continue;
    }
    const chars = textChars(run.text);
    if (run.ruby.length > 1) {
      chars.forEach((ch, i) => out.push({ text: ch, bold: run.bold, italic: run.italic, ...unknownKanji(ch, level) ? { ruby: [run.ruby[i]] } : {} }));
    } else if (!chars.some(isKanji) || GLOSS.test(run.ruby[0]) || chars.some((ch) => unknownKanji(ch, level))) {
      out.push(run);
    } else {
      out.push({ text: run.text, bold: run.bold, italic: run.italic });
    }
  }
  return serializeRich(out);
}

// repo/packages/omc-js/src/render.ts
var bitmaps = new WeakMap;
function imageBitmap(file, path) {
  let cache = bitmaps.get(file);
  if (!cache)
    bitmaps.set(file, cache = new Map);
  let p = cache.get(path);
  if (!p) {
    p = createImageBitmap(file.blob(path));
    cache.set(path, p);
  }
  return p;
}
var fileSeq = 0;
async function loadFonts(file, target = globalThis.document?.fonts) {
  if (!target || typeof FontFace === "undefined")
    return () => {};
  const seq = ++fileSeq;
  const faces = [];
  await Promise.all(file.manifest.fonts.map(async (f) => {
    const family = `omc${seq}-${f.id.replace(/[^A-Za-z0-9_-]/g, "_")}`;
    try {
      const data = file.read(f.filePath);
      const face = await new FontFace(family, data.slice().buffer).load();
      target.add(face);
      faces.push(face);
      file.families[f.id] = family;
    } catch {
      file.warnings.push(`Font "${f.id}" could not be loaded; a system font is used.`);
    }
  }));
  return () => {
    for (const face of faces)
      target.delete(face);
    for (const f of file.manifest.fonts)
      delete file.families[f.id];
  };
}
var inverseOf = (color) => color.toUpperCase() === "#FFFFFF" ? "#000000" : "#FFFFFF";
function einkTone(y) {
  return y > 235 ? 255 : y < 24 ? 0 : Math.max(0, Math.min(255, (y - 128) * 1.18 + 128));
}
function drawTextLayout(ctx, b, layout, color, options = {}) {
  ctx.save();
  if (options.halo) {
    const t = ctx.getTransform();
    ctx.shadowColor = options.halo;
    ctx.shadowBlur = Math.max(1, layout.size * 0.04) * 2 * Math.hypot(t.a, t.b);
  }
  const { box } = layout;
  if (b.rotation) {
    const cx = box.x + box.w / 2;
    const cy = box.y + box.h / 2;
    ctx.translate(cx, cy);
    ctx.rotate(b.rotation * Math.PI / 180);
    ctx.translate(-cx, -cy);
  }
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  if ("letterSpacing" in ctx)
    ctx.letterSpacing = `${layout.letterSpacing}px`;
  for (const p of layout.pieces) {
    ctx.font = p.font;
    ctx.save();
    if (p.sideways) {
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 2);
      ctx.translate(-p.x, -p.y);
    }
    if (b.stroke && b.stroke.width > 0) {
      ctx.strokeStyle = options.strokeColor ?? b.stroke.color;
      ctx.lineWidth = b.stroke.width * 2;
      ctx.strokeText(p.text, p.x, p.y, p.maxWidth);
    }
    ctx.fillStyle = color;
    ctx.fillText(p.text, p.x, p.y, p.maxWidth);
    ctx.restore();
  }
  ctx.restore();
}
var ctxMeasurer = (ctx) => ({
  measure(text, font) {
    ctx.font = font;
    return ctx.measureText(text).width;
  }
});
async function renderPage(ctx, file, pageIndex, options) {
  const m = file.manifest;
  const page = m.pages[pageIndex];
  if (!page)
    throw new RangeError(`No page ${pageIndex}.`);
  const scale = options.scale ?? 1;
  const track = options.track;
  const lang = layoutLanguage(m, track);
  const [img, patches] = await Promise.all([
    imageBitmap(file, page.imagePath),
    Promise.all(page.bubbles.map((b) => b.maskMode === "patch" && b.patchPath && letteringFor(b, track) !== null ? imageBitmap(file, b.patchPath).catch(() => null) : Promise.resolve(null)))
  ]);
  const patchOf = new Map(page.bubbles.map((b, i) => [b.id, patches[i]]));
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, page.width * scale, page.height * scale);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, page.width * scale, page.height * scale);
  const eink = !!options.eink;
  if (eink)
    einkPixels(ctx, Math.round(page.width * scale), Math.round(page.height * scale));
  ctx.scale(scale, scale);
  const bubbles = sortedBubbles(page);
  const out = [];
  const overflow = [];
  const lettered = track === RAW_TRACK ? [] : bubbles.filter((b) => letteringFor(b, track) !== null);
  for (const b of lettered) {
    const mode = b.maskMode ?? "fill";
    if (mode === "none")
      continue;
    const path = new Path2D(maskPath(b));
    const patch = mode === "patch" ? patchOf.get(b.id) : null;
    if (patch) {
      ctx.save();
      ctx.clip(path);
      if (eink && "filter" in ctx)
        ctx.filter = "grayscale(1) contrast(1.18)";
      ctx.drawImage(patch, b.x, b.y, b.w, b.h);
      ctx.restore();
      continue;
    }
    const feather = eink ? 0 : b.feather ?? 0;
    ctx.save();
    if (feather > 0 && "filter" in ctx)
      ctx.filter = `blur(${feather / 2 * scale}px)`;
    ctx.fillStyle = eink ? luminance(b.fillColor) > 0.4 ? "#FFFFFF" : "#000000" : b.fillColor;
    ctx.fill(feather > 0 ? new Path2D(maskPath(b, feather / 2)) : path);
    ctx.restore();
  }
  const measurer = options.measurer ?? ctxMeasurer(ctx);
  for (const b of bubbles) {
    let text = letteringFor(b, track);
    const isLettered = text !== null && track !== RAW_TRACK;
    let layout;
    if (isLettered) {
      if (options.transformText)
        text = options.transformText(text, b, track);
      if (options.furiganaLevel)
        text = rubyForLevel(text, options.furiganaLevel);
      layout = layoutBubbleText(b, text, lang, { fonts: m.fonts, families: file.families, measurer, ruby: options.ruby });
      const color = textColorOf(b, eink || options.blackAndWhite);
      const hasStroke = !!b.stroke && b.stroke.width > 0;
      drawTextLayout(ctx, b, layout, color, {
        strokeColor: eink && hasStroke ? inverseOf(color) : undefined,
        halo: !eink && !hasStroke && b.role === "sfx" && options.sfxHalo !== false ? inverseOf(color) : undefined
      });
      if (!layout.fits)
        overflow.push(b.id);
    }
    const note = track !== LEARNER_VIEW && track !== RAW_TRACK ? b.notes[track] : undefined;
    out.push({
      id: b.id,
      order: b.order,
      path: maskPath(b),
      lettered: isLettered,
      layout,
      note: note && note.trim() ? note : undefined,
      draft: b.review?.[track] === "draft"
    });
  }
  ctx.restore();
  return { width: page.width * scale, height: page.height * scale, bubbles: out, overflow };
}
function einkPixels(ctx, w, h) {
  if (w < 1 || h < 1)
    return;
  const data = ctx.getImageData(0, 0, w, h);
  const px = data.data;
  for (let i = 0;i < px.length; i += 4) {
    px[i] = px[i + 1] = px[i + 2] = einkTone(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2]);
  }
  ctx.putImageData(data, 0, 0);
}
async function renderPageToCanvas(file, pageIndex, options) {
  const page = file.manifest.pages[pageIndex];
  if (!page)
    throw new RangeError(`No page ${pageIndex}.`);
  const scale = options.scale ?? 1;
  const canvas = options.canvas ?? new OffscreenCanvas(1, 1);
  canvas.width = Math.max(1, Math.round(page.width * scale));
  canvas.height = Math.max(1, Math.round(page.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx)
    throw new Error("Could not get a 2D context.");
  const result = await renderPage(ctx, file, pageIndex, options);
  return { canvas, result };
}
function toImageSpace(x, y, scale = 1) {
  return { x: x / scale, y: y / scale };
}
export {
  BUBBLE_ROLES,
  CREDIT_ROLES,
  FURIGANA_LEVELS,
  LEARNER_VIEW,
  LINE_START_FORBIDDEN,
  MIN_FONT_SIZE,
  OMC_EXTENSION,
  OMC_FEATURES,
  OMC_LIMITS,
  OMC_MIMETYPE,
  OMC_SPEC_VERSION,
  OmcError,
  OmcFile,
  RAW_TRACK,
  RUBY_SCALE,
  addReadings,
  alignReading,
  bubbleAt,
  bubbleContains,
  canvasMeasurer,
  chapterKey,
  crc32,
  creditsFor,
  drawTextLayout,
  einkTone,
  fallbackFonts,
  fontCovers,
  fontFamilyFor,
  fontMagicMatches,
  hasLearnerView,
  hasMarkup,
  hasRuby,
  hasText,
  imageBitmap,
  imageInfo,
  isCjk,
  isKanji,
  isValidEntryName,
  isVertical,
  kanjiGrade,
  layoutBubbleText,
  layoutLanguage,
  letteringFor,
  loadFonts,
  luminance,
  maskPath,
  needsReadings,
  normalizeManifest,
  parseRich,
  plainText,
  readOmc,
  readOmcSync,
  readZipEntries,
  referencedPaths,
  renderPage,
  renderPageToCanvas,
  requiredFeatures,
  resolveFontId,
  roleStyle,
  rubyForLevel,
  serializeRich,
  sniffImage,
  sortedBubbles,
  spreadsOf,
  textBoxOf,
  textChars,
  textColorOf,
  toHiragana,
  toImageSpace,
  tracksOf,
  validateManifest,
  writeOmc,
  writeZip
};
