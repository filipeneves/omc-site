// Graded screentone: dots on a fixed pitch whose radius steps with the ramp, worn back
// along an irregular, burnished edge. Painted into <canvas data-tone="..."> elements.

const PITCH = 8;
const INK = "rgba(99, 102, 241, 0.88)";

const hash = (x: number, y: number, s: number) => {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const smooth = (t: number) => t * t * (3 - 2 * t);
function noise(x: number, y: number, s: number) {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = smooth(x - xi), fy = smooth(y - yi);
  const a = hash(xi, yi, s), b = hash(xi + 1, yi, s), c = hash(xi, yi + 1, s), d = hash(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/** How much tone a point carries, 0 to 1, for each ramp direction. */
const RAMPS: Record<string, (u: number, v: number, w: number, h: number) => number> = {
  // Dense in the top-left corner, worn away toward the middle.
  tl: (u, v, w, h) => 1 - Math.hypot(u / Math.min(1, 900 / w), v / 1.15) / 0.95,
  // Dense along the right edge.
  r: (u) => (u - 0.64) / 0.34,
  // A band along the bottom edge, below the text.
  b: (u, v) => (v - 0.66) / 0.3 + (0.5 - u) * 0.12,
  // Dense along the bottom, rising toward the left.
  bl: (u, v) => (v - 0.25) / 0.75 + (0.5 - u) * 0.55,
};

function paint(c: HTMLCanvasElement) {
  const w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  c.width = Math.round(w * dpr);
  c.height = Math.round(h * dpr);
  const ctx = c.getContext("2d");
  if (!ctx) return;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = INK;
  const ramp = RAMPS[c.dataset.tone ?? "tl"] ?? RAMPS.tl;
  const seed = Number(c.dataset.seed ?? 7);
  const maxR = PITCH * 0.44;
  ctx.beginPath();
  for (let j = 0, y = PITCH / 2; y < h + PITCH; j++, y += PITCH) {
    const off = j % 2 ? PITCH / 2 : 0; // screens sit on a 45° grid
    for (let i = 0, x = PITCH / 2 + off; x < w + PITCH; i++, x += PITCH) {
      let t = ramp(x / w, y / h, w, h);
      // Burnish: the worn edge wanders in blobs, with a little grit.
      t += (noise(x / 70, y / 70, seed) - 0.5) * 0.5 + (hash(i, j, seed) - 0.5) * 0.12;
      if (t <= 0.06) continue;
      const r = maxR * Math.min(1, t) ** 0.85;
      if (r < 0.45) continue;
      ctx.moveTo(x + r, y);
      ctx.arc(x, y, r, 0, Math.PI * 2);
    }
  }
  ctx.fill();
}

const ro = new ResizeObserver((es) => {
  for (const e of es) paint(e.target as HTMLCanvasElement);
});
function scan() {
  for (const c of document.querySelectorAll<HTMLCanvasElement>("canvas[data-tone]")) {
    if (c.dataset.toneOn) continue;
    c.dataset.toneOn = "1";
    ro.observe(c);
  }
}
scan();
// Islands render their canvases after hydration.
new MutationObserver(scan).observe(document.body, { childList: true, subtree: true });
