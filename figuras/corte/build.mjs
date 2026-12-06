// Fig 2 · Plan de corte. Mesa de corte con escuadra deslizante.
// Todo número de la figura sale de shared/geometry.mjs (export `corte`).
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SK = "/Users/carlosmiquilena/.agents/skills/anatomy";
const k = await import(`${SK}/kit/iso-kit.mjs`);
const G = await import(`${SK}/kit/lathe.mjs`);
const A = await import(`${SK}/kit/audit.mjs`);
const { tubePieces, tubeSvg } = await import(`${SK}/kit/tube.mjs`);
const { kitScript } = await import(`${SK}/scripts/inline-kit.mjs`);
const geo = await import("../../shared/geometry.mjs");

const HERE = dirname(fileURLToPath(import.meta.url));
const { corte, capas, ALTO_CAPA, ANCHO_ALMOHADON, LARGO_CORTE } = geo;

const W = 640;
const H_VB = 392;

// ───────────────────────────── mundo (cm) ─────────────────────────────
const H = ALTO_CAPA; // 10 cm de espesor
const LARGO_ALM = 190; // el almohadón largo, unos 190 cm
const CUSH = { x: 0, y: 0, w: LARGO_ALM, d: ANCHO_ALMOHADON, r: 0.4 };

const FLOOR = -30;
const BOARD = { x: -16, y: -34, w: 222, d: 106, r: 1.5 };
const BOARD_Z = -4;
const WALL = { x: -26, y: -41, w: 244, d: 5, r: 0.3 };
const WALL_TOP = 24;
const YW = WALL.y + WALL.d; // cara delantera de la pared (-36)

const TRESTLES = [14, 178];

const RULER = { x: -9, y: 54, w: 208, d: 13, r: 0.6 };
const RULER_H = 2.4;
const RULER_FRONT = RULER.y + RULER.d;
const STOCK = { x: -7, y: 50, w: 14, d: 9, r: 1.2 };
const STOCK_Z = 3.6;
const CLAMP_Y = 49.5;
const BLADE = { x: -1.3, y: -8, w: 2.6, d: CLAMP_Y + 8, r: 0.3 };
const BLADE_Z = H;
const BLADE_H = 1.4;
const REACH = [0, LARGO_ALM];

// piezas: anillos en planta (cm)
const RINGS = corte.map((p) => p.poly);
const LIFT = [14, 22, 30, 38];

// ───────────────────────────── cámara ─────────────────────────────
const P = k.fitProjection(
  [
    ...k.boxCorners(BOARD, FLOOR, BOARD_Z),
    ...k.boxCorners(WALL, FLOOR, WALL_TOP),
    [95, 24, H + LIFT[3] + 3],
    [170, 30, H + LIFT[3] + 3],
    [-14, 52, 12],
    [200, 52, 12],
    [200, 8, 2],
  ],
  W,
  H_VB,
  { pad: 20, azimuth: 64, elevation: 30 },
);
const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (points, style) => k.dotsSvg(points, style);
const poly3 = (pts, closed = false) => k.pathOf(pts.map(at), closed);
const depth = (p) => k.depthOf(p, P);
const byDepth = (list, pick = (p) => [p[0], p[1], 0]) => [...list].sort((a, b) => depth(pick(a)) - depth(pick(b)));
const V2 = k.towardViewer(P);
const { sinA, cosA } = k.cameraOf(P);
const LIGHT = [-sinA, cosA];

// ───────────────────────────── utilidades 2D ─────────────────────────────
const areaOf = (ring) => ring.reduce((s, [x, y], i) => { const [u, v] = ring[(i + 1) % ring.length]; return s + (x * v - u * y); }, 0) / 2;
const centroidOf = (ring) => [ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length];
function insetRing(ring, by) {
  const ccw = areaOf(ring) > 0;
  const n = ring.length;
  const nor = ring.map(([ax, ay], i) => {
    const [bx, by2] = ring[(i + 1) % n];
    const dx = bx - ax, dy = by2 - ay, len = Math.hypot(dx, dy) || 1;
    return ccw ? [-dy / len, dx / len] : [dy / len, -dx / len]; // hacia adentro
  });
  return ring.map(([x, y], i) => {
    const [ax, ay] = nor[(i + n - 1) % n];
    const [bx, by2] = nor[i];
    const mx = ax + bx, my = ay + by2;
    const dot = (ax * bx + ay * by2 + 1) / 2; // cos² del medio ángulo
    const len = Math.hypot(mx, my) || 1;
    const push = by / Math.sqrt(Math.max(dot, 0.05));
    return [x + (mx / len) * push, y + (my / len) * push];
  });
}
const inside = (ring, [px, py]) => {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
};
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const scatter = (count, seed, test, box) => {
  const rand = rng(seed);
  const out = [];
  let guard = 0;
  while (out.length < count && guard++ < count * 40) {
    const p = [box.x + rand() * box.w, box.y + rand() * box.d];
    if (test(p)) out.push([+p[0].toFixed(2), +p[1].toFixed(2)]);
  }
  return out;
};
const fmt = (v) => (Math.round(v * 10) / 10).toString().replace(".", ",");

// ───────────────────────────── plan de corte: eventos ─────────────────────────────
const events = [];
corte.forEach((p, i) => {
  const r = capas[p.n - 1].r;
  const h = (2 * (Math.SQRT2 - 1) * r) / 2;
  const poly = p.poly;
  const add = (x, idx, text) => events.push({ x, text, pts: idx.map((j) => [poly[j][0], poly[j][1]]), piece: i });
  add(poly[0][0], [0, 5], p.n === 1 ? "inicio de la capa 1" : `inicio capa ${p.n} · encastra con la ${p.n - 1}`);
  add(poly[4][0], [4], `capa ${p.n}: empieza el frente`);
  add(poly[3][0], [3], `capa ${p.n}: termina el frente`);
  add(poly[1][0], [1, 2], `fin de la capa ${p.n}`);
});
events.sort((a, b) => a.x - b.x);
// fusionar eventos con la misma x
const merged = [];
for (const e of events) {
  const last = merged[merged.length - 1];
  if (last && Math.abs(last.x - e.x) < 0.05) {
    last.text = last.text + " · " + e.text;
    last.pts.push(...e.pts.map((q) => q));
    last.pieces.push(e.piece);
  } else merged.push({ ...e, pieces: [e.piece] });
}
// el texto de un evento compuesto se acorta: primero el que importa
const EVENTS = merged.map((e) => ({
  x: +e.x.toFixed(2),
  text: e.text.includes(" · ") && e.text.split(" · ").length > 2 ? e.text.split(" · ").slice(0, 2).join(" · ") : e.text,
  pts: e.pts.map(([x, y], i) => [+x.toFixed(2), +y.toFixed(2), e.pieces[Math.min(i, e.pieces.length - 1)]]),
}));
// pts: la pieza de cada punto (la primera pieza del evento) — se reparte por proximidad a su anillo
EVENTS.forEach((e) => {
  e.pts = e.pts.map(([x, y]) => {
    let best = 0, dist = 1e9;
    RINGS.forEach((ring, i) => ring.forEach(([qx, qy]) => { const d = Math.hypot(qx - x, qy - y); if (d < dist) { dist = d; best = i; } }));
    return [x, y, best];
  });
});

// qué capas cruza la línea x = const
const cross = (x) => RINGS.map((ring, i) => (x >= Math.min(...ring.map((p) => p[0])) - 1e-6 && x <= Math.max(...ring.map((p) => p[0])) + 1e-6 ? i + 1 : 0)).filter(Boolean);

// retazos
const piecesArea = RINGS.reduce((s, r) => s + Math.abs(areaOf(r)), 0);
const cushionArea = LARGO_ALM * ANCHO_ALMOHADON;
const wasteArea = cushionArea - piecesArea;
const wastePct = (wasteArea / cushionArea) * 100;

// orden de pintado entre piezas (planos separadores verticales)
function frontOf(a, b) {
  const axes = [];
  for (const ring of [RINGS[a], RINGS[b]]) {
    ring.forEach(([x1, y1], i) => {
      const [x2, y2] = ring[(i + 1) % ring.length];
      const len = Math.hypot(x2 - x1, y2 - y1);
      axes.push([(y2 - y1) / len, -(x2 - x1) / len]);
    });
  }
  for (const [nx, ny] of axes) {
    const pa = RINGS[a].map(([x, y]) => x * nx + y * ny), pb = RINGS[b].map(([x, y]) => x * nx + y * ny);
    const gap = Math.max(...pa) <= Math.min(...pb) + 1e-6 ? 1 : Math.max(...pb) <= Math.min(...pa) + 1e-6 ? -1 : 0;
    if (!gap) continue;
    // gap = 1: a está del lado negativo, b del positivo
    const toward = nx * V2[0] + ny * V2[1];
    return (gap === 1 ? toward > 0 : toward < 0) ? "b" : "a"; // quién está más cerca del espectador
  }
  return null;
}
const PIECE_ORDER = (() => {
  const idx = [0, 1, 2, 3];
  const before = new Map(idx.map((i) => [i, new Set()]));
  for (const a of idx) for (const b of idx) if (a < b) { const f = frontOf(a, b); if (f === "b") before.get(b).add(a); else if (f === "a") before.get(a).add(b); }
  const out = [], done = new Set();
  while (out.length < 4) {
    const next = idx.find((i) => !done.has(i) && [...before.get(i)].every((j) => done.has(j)));
    if (next === undefined) throw new Error("ciclo en el orden de piezas");
    out.push(next); done.add(next);
  }
  return out;
})();

// textos en las piezas
const NUM = corte.map((p, i) => {
  const r = capas[i].r;
  const enA = p.enA;
  const ym = enA ? 0.5 * r : ANCHO_ALMOHADON - 0.5 * r;
  const s = Math.max(4.4, Math.min(9, r * 0.2));
  return [+(p.x0 + r).toFixed(2), +ym.toFixed(2), +s.toFixed(2)];
});
const DIMS = capas.map((c) => `${c.ancho} × ${c.r}`);

// poros de la espuma
const PORES = RINGS.map((ring, i) => {
  const inner = insetRing(ring, 1.6);
  const bb = { x: Math.min(...ring.map((p) => p[0])), y: Math.min(...ring.map((p) => p[1])), w: 0, d: 0 };
  bb.w = Math.max(...ring.map((p) => p[0])) - bb.x; bb.d = Math.max(...ring.map((p) => p[1])) - bb.y;
  const [cx, cy, s] = NUM[i];
  const avoid = ([x, y]) => Math.abs(x - cx) < s * 2.4 && Math.abs(y - cy) < s * 1.3 + 3.2;
  return scatter(Math.round(Math.abs(areaOf(ring)) / 34), 11 + i * 7, (p) => inside(inner, p) && !avoid(p), bb);
});
const INSET = RINGS.map((ring) => insetRing(ring, 0.9));
const HOLES_MARGIN = RINGS.map((ring) => insetRing(ring, -1.4));
const REM_PORES = scatter(
  Math.round(wasteArea / 40),
  97,
  (p) => !HOLES_MARGIN.some((ring) => inside(ring, p)) && p[0] > 1 && p[0] < LARGO_ALM - 1 && p[1] > 1 && p[1] < ANCHO_ALMOHADON - 1,
  CUSH,
);

// ─────────────────────── pieza (se reconstruye al levantarla) ───────────────────────
// Usa solo `k`, P, H, RINGS, INSET, PORES, NUM, DIMS: la misma función corre en la página.
function pieceSvg(i, lift) {
  const ring = RINGS[i];
  const base = lift >= H ? lift : H;
  const h = lift >= H ? H : Math.max(lift, 0.02);
  const top = base + h;
  const paths = k.extrude(ring, base, h, P, { bevel: 0.45 });
  let out = k.solidSvg(paths, { tone: "hi", crease: "lo" });
  out += `<path class="iso-line mark" data-tone="lo" d="${k.onTop(INSET[i], top, P, true)}"/>`;
  out += k.dotsSvg(PORES[i].map(([x, y]) => k.iso([x, y, top], P)), { size: 0.34, tone: "lo" });
  const [cx, cy, s] = NUM[i];
  const stack = s * 0.72 + 1.5 + 1.7;
  const b1 = cy - stack / 2 + s * 0.72;
  const b2 = b1 + 1.5 + 1.7;
  out += k.faceTextSvg(k.topMatrix([cx, b1], top, P, "x"), String(i + 1), { size: s, tone: "mid", anchor: "middle" });
  out += k.faceTextSvg(k.topMatrix([cx, b2], top, P, "x"), DIMS[i], { size: 2.3, tone: "mid", anchor: "middle" });
  return out;
}

// ───────────────────────────── recorder (cable, enchufe, cuchillo) ─────────────────────────────
const R = A.recorder(P, {});
const put = (name, centre, svg, shapes, bias = 0) => R.put({ piece: "mesa", at: centre, bias, svg, shapes, name, move: [0, 0, 0] });

// ───────────────────────────── piso, pared ─────────────────────────────
const back = [];
back.push(`<path class="iso-halo" d="${k.haloOf({ x: BOARD.x, y: BOARD.y, w: BOARD.w, d: BOARD.d, r: 6 }, FLOOR, 1, P)}" style="filter:blur(12px)"/>`);

// pared
{
  back.push(S(k.slabOf(WALL, FLOOR, WALL_TOP - FLOOR, P, 2, 0), { tone: "lo", crease: "faint" }));
  R.solid(A.box([WALL.x, WALL.y, FLOOR], [WALL.x + WALL.w, WALL.y + WALL.d, WALL_TOP], { name: "stand.wall" }));
  // zócalo
  const base = { x: WALL.x, y: YW, w: WALL.w, d: 0.9, r: 0.2 };
  back.push(S(k.slabOf(base, FLOOR, 5, P, 2, 0.3), { tone: "lo" }));
  back.push(L(poly3([[WALL.x, YW + 0.9, FLOOR + 5 - 0.9], [WALL.x + WALL.w, YW + 0.9, FLOOR + 5 - 0.9]]), { tone: "faint" }));
  // tablero perforado
  const peg = { x: 34, y: YW, w: 176, d: 0.9, r: 0.4 };
  back.push(S(k.slabOf(peg, 3, 18, P, 2, 0.3), { tone: "lo" }));
  const holes = [];
  for (let x = peg.x + 5; x <= peg.x + peg.w - 4; x += 4) for (let z = 7; z <= 18; z += 4) holes.push(at([x, YW + 0.9, z]));
  back.push(D(holes, { size: 0.42, tone: "lo" }));
  const pegScrews = [[peg.x + 2, 5], [peg.x + peg.w - 2, 5], [peg.x + 2, 19], [peg.x + peg.w - 2, 19]].map(([x, z]) => at([x, YW + 0.9, z]));
  back.push(D(pegScrews, { size: 0.5, tone: "mid" }));
  // ganchos
  const hook = (x, z) => back.push(S(k.slabOf({ x: x - 0.5, y: YW + 0.9, w: 1, d: 3.2, r: 0.3 }, z, 0.9, P, 2, 0), { tone: "mid", crease: "none" }));
  hook(150, 11); hook(170, 11);
  // chapa del tomacorriente (norma IRAM, tipo I)
  const plate = { x: -11, y: YW, w: 10, d: 1.1, r: 0.5 };
  back.push(S(k.slabOf(plate, 3, 10, P, 3, 0.3), { tone: "mid" }));
  R.solid(A.slab(plate, 3, 10, { name: "stand.plate" }, 3));
  const fy = YW + 1.1;
  const pl = (pts) => poly3(pts.map(([x, z]) => [x, fy, z]), true);
  back.push(L(pl([[-9.4, 4.6], [-2.6, 4.6], [-2.6, 11.4], [-9.4, 11.4]]), { tone: "lo" }));
  // ranuras: dos oblicuas y la de tierra
  const slot = (cx, cz, ang, len, wid) => {
    const c = Math.cos(ang), s = Math.sin(ang);
    const pts = [[-len / 2, -wid / 2], [len / 2, -wid / 2], [len / 2, wid / 2], [-len / 2, wid / 2]].map(([u, v]) => [cx + u * c - v * s, cz + u * s + v * c]);
    return pl(pts);
  };
  back.push(L(slot(-7.9, 9.3, -Math.PI / 6, 3.2, 0.7) + slot(-4.1, 9.3, Math.PI / 6, 3.2, 0.7) + slot(-6, 6.0, Math.PI / 2, 2.6, 0.7), { tone: "hi" }));
  back.push(D([at([-10.2, fy, 12.4]), at([-1.8, fy, 4.4])], { size: 0.5, tone: "mid" }));
}

// ───────────────────────────── caballetes y tablero ─────────────────────────────
const trestle = [];
for (const cx of TRESTLES) {
  const legs = [-28, 60];
  const parts = [];
  for (const ly of legs) {
    const leg = { x: cx - 3, y: ly, w: 6, d: 6, r: 0.6 };
    parts.push({ y: ly, svg: S(k.slabOf({ x: cx - 3.6, y: ly - 0.6, w: 7.2, d: 7.2, r: 1 }, FLOOR, 1.6, P, 3, 0.3), { tone: "lo" }) + S(k.slabOf(leg, FLOOR + 1.6, -9 - FLOOR - 1.6, P, 2, 0.4), { tone: "mid" }) + D([at([cx + 3, ly + 3, -12]), at([cx + 3, ly + 3, -24])], { size: 0.45, tone: "mid" }) });
    R.solid(A.box([cx - 3, ly, FLOOR], [cx + 3, ly + 6, -9], { name: "stand.leg" }));
  }
  trestle.push({ cx, parts });
  R.solid(A.box([cx - 4, -30, -9], [cx + 4, 68, BOARD_Z], { name: "stand.beam" }));
  R.solid(A.box([cx - 2, -22, -22], [cx + 2, 60, -18], { name: "stand.stretcher" }));
}
// caballete trasero antes que el delantero
const order = byDepth(trestle, (t) => [t.cx, 20, -10]);
for (const t of order) {
  const sorted = [...t.parts].sort((a, b) => a.y - b.y);
  const stretcher = S(k.slabOf({ x: t.cx - 2, y: -22, w: 4, d: 82, r: 0.5 }, -22, 4, P, 2, 0.3), { tone: "mid" });
  back.push(sorted[0].svg, stretcher, sorted[1].svg);
  back.push(S(k.slabOf({ x: t.cx - 4, y: -30, w: 8, d: 98, r: 0.8 }, -9, 5, P, 3, 0.4), { tone: "mid" }));
}

// tablero de trabajo
{
  back.push(S(k.slabOf(BOARD, BOARD_Z, -BOARD_Z, P, 8, 0.8), { tone: "mid" }));
  R.solid(A.slab(BOARD, BOARD_Z, -BOARD_Z, { name: "stand.board" }, 8));
  back.push(L(k.planOutline(k.insetPlan(BOARD, 3.5), 0, P, 8), { tone: "faint" }));
  const screws = k.corners(BOARD, 8);
  back.push(L(screws.map(([x, y]) => k.ring(x, y, 1.9, 0, P, 14)).join(""), { tone: "lo" }));
  back.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
}

// ───────────────────────────── ítems con shapes: enchufe, cuchillo, cable ─────────────────────────────
const PLUG = { x: -9, y: YW + 1.1, w: 6, d: 6, r: 1.4 };
const PLUG_Z = [5.5, 5];
const KNIFE_Y = -22;
const HOUSING = { x: 16, y: KNIFE_Y - 6, w: 24, d: 12, r: 3.5 };
const HOUSING_H = 9;

// enchufe (macho IRAM tipo I) insertado en la chapa
{
  let svg = S(k.slabOf(PLUG, PLUG_Z[0], PLUG_Z[1], P, 4, 0.5), { tone: "hi", crease: "lo" });
  // nervaduras del agarre en las caras laterales visibles
  const ribs = [];
  for (let i = 0; i < 4; i++) ribs.push(poly3([[PLUG.x + PLUG.w, PLUG.y + 1.4 + i * 1.1, PLUG_Z[0]], [PLUG.x + PLUG.w, PLUG.y + 1.4 + i * 1.1, PLUG_Z[0] + PLUG_Z[1]]]));
  svg += L(ribs.join(""), { tone: "lo" });
  const rearY = PLUG.y + PLUG.d;
  svg += L(poly3([[PLUG.x + 1.2, rearY, PLUG_Z[0] + 0.8], [PLUG.x + PLUG.w - 1.2, rearY, PLUG_Z[0] + 0.8], [PLUG.x + PLUG.w - 1.2, rearY, PLUG_Z[0] + PLUG_Z[1] - 0.8], [PLUG.x + 1.2, rearY, PLUG_Z[0] + PLUG_Z[1] - 0.8]], true), { tone: "faint" });
  put("mesa.enchufe", [PLUG.x + 3, PLUG.y + 3, PLUG_Z[0] + 2.5], svg, [R.solid(A.slab(PLUG, PLUG_Z[0], PLUG_Z[1], { name: "plug.body" }, 4))]);
}

// cuchillo eléctrico (acostado sobre el tablero, hoja a la derecha)
const KNIFE_BLADES = [];
{
  let svg = "";
  const shapes = [];
  // hojas: dos láminas dentadas, apoyadas en el tablero
  const blade = (phase, dy, z) => {
    const spine = KNIFE_Y - 2.6 + dy, edge = KNIFE_Y + 2.6 + dy;
    const x0 = HOUSING.x + HOUSING.w + 3.6, x1 = x0 + 44;
    const ring = [[x0, spine], [x1 - 2, spine], [x1 + 2.6, spine + 2.2], [x1 + 2.2, edge - 1.4]];
    const n = 21;
    for (let i = 0; i <= n; i++) {
      const tip = x1 + 1.6 - ((i + phase) * (x1 - x0 + 1.6)) / n;
      ring.push([Math.max(x0, tip), edge], [Math.max(x0, tip - 0.35), edge - 0.8]);
    }
    return ring.filter((p, i, a) => i === 0 || p[0] !== a[i - 1][0] || p[1] !== a[i - 1][1]);
  };
  const b1 = blade(0, 0, 0), b2 = blade(0.5, 0.45, 0.8);
  KNIFE_BLADES.push(b1, b2);
  // casquillo / portahojas
  const collar = { x: HOUSING.x + HOUSING.w, y: KNIFE_Y - 4.6, w: 4, d: 9.2, r: 1 };
  svg += S(k.slabOf(HOUSING, 0, HOUSING_H, P, 5, 0.9), { tone: "mid" });
  shapes.push(R.solid(A.slab(HOUSING, 0, HOUSING_H, { name: "knife.housing", owner: "knife" }, 5)));
  // tapa superior y etiqueta
  svg += L(k.planOutline(k.insetPlan(HOUSING, 2.2), HOUSING_H, P, 5), { tone: "faint" });
  svg += L(k.lineOnTop([HOUSING.x + 5, KNIFE_Y + 3.2], [HOUSING.x + 16, KNIFE_Y + 3.2], HOUSING_H, P) + k.lineOnTop([HOUSING.x + 5, KNIFE_Y + 4.4], [HOUSING.x + 12, KNIFE_Y + 4.4], HOUSING_H, P), { tone: "lo", free: true });
  svg += D([at([HOUSING.x + 3.4, HOUSING.y + 3.4, HOUSING_H]), at([HOUSING.x + HOUSING.w - 3.4, HOUSING.y + 3.4, HOUSING_H]), at([HOUSING.x + 3.4, HOUSING.y + HOUSING.d - 3.4, HOUSING_H]), at([HOUSING.x + HOUSING.w - 3.4, HOUSING.y + HOUSING.d - 3.4, HOUSING_H])], { size: 0.45 });
  // rejillas de ventilación en la cara delantera (cerradas)
  const fyK = HOUSING.y + HOUSING.d;
  const vents = [];
  for (let i = 0; i < 4; i++) {
    const vx = HOUSING.x + 7 + i * 3.4;
    vents.push(poly3([[vx, fyK, 2.2], [vx + 1.4, fyK, 2.2], [vx + 1.4, fyK, 6.8], [vx, fyK, 6.8]], true));
  }
  svg += L(vents.join(""), { tone: "lo" });
  // mango: dos montantes y un puente
  const postA = { x: HOUSING.x + 3, y: KNIFE_Y - 3, w: 4, d: 6, r: 1 }, postB = { x: HOUSING.x + HOUSING.w - 7, y: KNIFE_Y - 3, w: 4, d: 6, r: 1 };
  const grip = { x: HOUSING.x + 2, y: KNIFE_Y - 4.2, w: HOUSING.w - 4, d: 8.4, r: 3 };
  svg += S(k.slabOf(postA, HOUSING_H, 3, P, 2, 0.3), { tone: "mid", crease: "none" });
  svg += S(k.slabOf(postB, HOUSING_H, 3, P, 2, 0.3), { tone: "mid", crease: "none" });
  shapes.push(R.solid(A.slab(postA, HOUSING_H, 3, { name: "knife.postA", owner: "knife" }, 2)), R.solid(A.slab(postB, HOUSING_H, 3, { name: "knife.postB", owner: "knife" }, 2)));
  svg += S(k.slabOf(grip, HOUSING_H + 3, 3.6, P, 5, 0.7), { tone: "hi", crease: "lo" });
  shapes.push(R.solid(A.slab(grip, HOUSING_H + 3, 3.6, { name: "knife.grip", owner: "knife" }, 5)));
  const gl = [];
  for (let i = 0; i < 6; i++) gl.push(k.lineOnTop([grip.x + 5 + i * 2.2, grip.y], [grip.x + 5 + i * 2.2, grip.y + grip.d], HOUSING_H + 6.6, P));
  svg += L(gl.join(""), { tone: "lo" });
  // casquillo y hojas
  svg += S(k.slabOf(collar, 0, 3.4, P, 3, 0.4), { tone: "mid" });
  shapes.push(R.solid(A.slab(collar, 0, 3.4, { name: "knife.collar", owner: "knife" }, 3)));
  svg += S(k.extrude(b1, 0, 0.8, P, { convex: false }), { tone: "hi", crease: "faint" });
  svg += S(k.extrude(b2, 0.8, 0.8, P, { convex: false }), { tone: "hi", crease: "faint" });
  shapes.push(R.solid(A.extruded(b1, 0, 0.8, { name: "knife.bladeA", owner: "knife" })), R.solid(A.extruded(b2, 0.8, 0.8, { name: "knife.bladeB", owner: "knife" })));
  const rivX = HOUSING.x + HOUSING.w + 8;
  svg += D([at([rivX, KNIFE_Y - 1.2, 1.6]), at([rivX + 12, KNIFE_Y - 1.2, 1.6]), at([rivX + 24, KNIFE_Y - 1.2, 1.6])], { size: 0.42, tone: "hi" });
  put("mesa.cuchillo", [HOUSING.x + 12, KNIFE_Y, 5], svg, shapes, 0.1);
}

// cable del cuchillo al enchufe
const CABLE_R = 0.6;
const BOOT_R = 1.6, BOOT_Z = 1.8, BOOT_LEN = 3.4;
{
  const F = G.frameAlong([HOUSING.x, KNIFE_Y, BOOT_Z], [-1, 0, 0]);
  const boot = S(G.disc(0, BOOT_LEN, BOOT_R, F, P, { bevel: 0.2 }), { tone: "mid" }) + L(G.circleOf(F, BOOT_LEN, BOOT_R * 0.55, P, 14), { tone: "faint" });
  put("mesa.cuchillo.boot", G.add3(F.o, G.mul3(F.a, BOOT_LEN / 2)), boot, [R.solid(A.disc(F, 0, BOOT_LEN, BOOT_R, { name: "knife.boot", owner: "knife" }))], 0.2);
  const rearY = PLUG.y + PLUG.d;
  const pts = [
    [PLUG.x + PLUG.w / 2, rearY, PLUG_Z[0] + PLUG_Z[1] / 2],
    [PLUG.x + PLUG.w / 2, KNIFE_Y, PLUG_Z[0] + PLUG_Z[1] / 2],
    [PLUG.x + PLUG.w / 2, KNIFE_Y, 0.95],
    [HOUSING.x - 10, KNIFE_Y, 0.95],
    [HOUSING.x - 6.5, KNIFE_Y, BOOT_Z],
    [HOUSING.x - BOOT_LEN, KNIFE_Y, BOOT_Z],
  ];
  const route = G.fillet(pts, 3.6, 12, { P, tube: CABLE_R });
  R.route("cable.cuchillo", route, CABLE_R, { owner: "cable", limp: true, ends: [true, true], rims: [CABLE_R, CABLE_R], piece: "mesa", move: [0, 0, 0] });
  tubePieces(route, CABLE_R, P, { maxLength: 8, spacing: 1 }).forEach((part, index) =>
    R.put({ piece: "mesa", at: part.mid, bias: 0.3, svg: tubeSvg(part, { tone: "mid" }), name: `cable.cuchillo:${index}`, route: "cable.cuchillo", chunk: index, shapes: [A.tube(part.points, part.radii)], move: [0, 0, 0] }),
  );
}

// ───────────────────────────── espuma, regla, escuadra, fibrón ─────────────────────────────
const holeWalls = [];
{
  RINGS.forEach((ring) => {
    const ccw = areaOf(ring) > 0;
    ring.forEach(([x1, y1], i) => {
      const [x2, y2] = ring[(i + 1) % ring.length];
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
      const n = ccw ? [-dy / len, dx / len] : [dy / len, -dx / len]; // hacia el interior del hueco
      if (n[0] * V2[0] + n[1] * V2[1] <= 1e-9) return;
      const shade = Math.min(3, Math.max(0, Math.floor(((n[0] * LIGHT[0] + n[1] * LIGHT[1] + 1) / 2) * 4)));
      holeWalls.push(`<path class="iso-shade" data-shade="${shade}" d="${poly3([[x1, y1, H], [x2, y2, H], [x2, y2, 0], [x1, y1, 0]], true)}"/>`);
    });
  });
}
const remnantSvg = (() => {
  const sl = k.slabOf(CUSH, 0, H, P, 3, 0.5);
  const holes = RINGS.map((ring) => poly3(ring.map(([x, y]) => [x, y, H]), true)).join("");
  let out = `<path class="iso-fill" fill-rule="evenodd" d="${sl.fill}${holes}"/>`;
  sl.shades.forEach((d, i) => { if (d) out += `<path class="iso-shade" data-shade="${i}" d="${d}"/>`; });
  out += `<path class="iso-top" fill-rule="evenodd" d="${sl.top}${holes}"/>`;
  if (sl.crease) out += `<path class="iso-line iso-crease" data-tone="faint" d="${sl.crease}"/>`;
  if (sl.bevel) out += `<path class="iso-line iso-bevel" data-tone="faint" d="${sl.bevel}"/>`;
  out += `<path class="iso-line iso-edge" data-tone="hi" d="${sl.outline}"/>`;
  out += D(REM_PORES.map(([x, y]) => at([x, y, H])), { size: 0.34, tone: "lo" });
  // línea del corte (la ranura) en el borde de cada hueco
  out += L(RINGS.map((ring) => poly3(ring.map(([x, y]) => [x, y, H]), true)).join(""), { tone: "lo" });
  return out;
})();
const haloSvg = RINGS.map((ring, i) => `<path class="iso-halo cz-halo" data-halo="${i}" d="${poly3(ring.map(([x, y]) => [x, y, H]), true)}" style="opacity:0"/>`).join("");

// regla
const rulerSvg = (() => {
  let out = S(k.slabOf(RULER, 0, RULER_H, P, 3, 0.4), { tone: "mid" });
  out += L(k.lineOnTop([RULER.x + 2, RULER.y + 2.2], [RULER.x + RULER.w - 2, RULER.y + 2.2], RULER_H, P), { tone: "faint", free: true });
  const minor = [], half = [], major = [];
  for (let c = 0; c <= LARGO_ALM; c++) {
    const len = c % 10 === 0 ? 4.4 : c % 5 === 0 ? 3 : 1.9;
    const seg = k.lineOnTop([c, RULER_FRONT], [c, RULER_FRONT - len], RULER_H, P);
    (c % 10 === 0 ? major : c % 5 === 0 ? half : minor).push(seg);
  }
  out += L(minor.join(""), { tone: "lo" }) + L(half.join(""), { tone: "mid" }) + L(major.join(""), { tone: "hi" });
  for (let c = 0; c <= 180; c += 20) out += k.faceTextSvg(k.topMatrix([c, RULER_FRONT - 5.6], RULER_H, P, "x"), String(c), { size: 2.5, tone: "mid", anchor: "middle" });
  out += k.faceTextSvg(k.topMatrix([RULER.x + RULER.w - 3, RULER_FRONT - 5.6], RULER_H, P, "x"), "cm", { size: 2.3, tone: "lo", anchor: "end" });
  for (const sx of [-14, 199]) {
    const stop = { x: sx, y: RULER.y - 2, w: 5, d: RULER.d + 4, r: 1 };
    out += S(k.slabOf(stop, 0, 5, P, 3, 0.5), { tone: "mid" });
    out += D([at([sx + 2.5, stop.y + 3, 5]), at([sx + 2.5, stop.y + stop.d - 3, 5])], { size: 0.45 });
  }
  return out;
})();

// escuadra (carro con bujes + hoja), construida en x = 0
const carriageSvg = (() => {
  let out = `<path class="iso-halo" d="${k.haloOf(k.insetPlan(STOCK, 1), STOCK_Z, 0.1, P)}" style="filter:blur(3px)"/>`;
  const bush = [[-4.6, 55.2], [4.6, 55.2], [-4.6, 57.8], [4.6, 57.8]];
  for (const [bx, by] of byDepth(bush, (p) => [p[0], p[1], 0])) {
    out += S(k.cylinder(bx, by, 1.15, RULER_H, STOCK_Z - RULER_H, P, 14), { tone: "mid", crease: "none" });
  }
  out += S(k.slabOf(STOCK, STOCK_Z, H - STOCK_Z, P, 4, 0.5), { tone: "hi", crease: "lo", lit: true });
  out += L(k.planOutline(k.insetPlan(STOCK, 1.3), H, P, 4), { tone: "faint" });
  out += D([at([-5, 51.6, H]), at([5, 51.6, H]), at([-5, 57.4, H]), at([5, 57.4, H])], { size: 0.42, tone: "mid" });
  // remaches en la cara delantera
  out += D([-5, -2.5, 2.5, 5].map((x) => at([x, STOCK.y + STOCK.d, 8.4])), { size: 0.36, tone: "mid" });
  // cursor: lengüeta con la línea de lectura
  const tab = { x: -1.7, y: STOCK.y + STOCK.d, w: 3.4, d: 6.8, r: 0.4 };
  out += S(k.slabOf(tab, STOCK_Z, 0.9, P, 2, 0), { tone: "hi", crease: "lo", lit: true });
  out += L(k.lineOnTop([0, tab.y], [0, tab.y + tab.d], STOCK_Z + 0.9, P), { tone: "hi" });
  // tornillo de fijación
  out += S(k.cylinder(-4.3, 52.4, 1.7, H, 2.4, P, 18), { tone: "mid", lit: false });
  out += L(k.knurl(-4.3, 52.4, 1.7, H, H + 2.4, 12, P), { tone: "lo" });
  out += L(k.lineOnTop([-5.7, 52.4], [-2.9, 52.4], H + 2.4, P), { tone: "hi" });
  // abrazadera que sujeta la hoja
  const clampPlan = { x: -2.3, y: CLAMP_Y, w: 4.6, d: 8.5, r: 0.8 };
  out += S(k.slabOf(clampPlan, BLADE_Z, BLADE_H + 1.2, P, 2, 0.3), { tone: "hi", crease: "lo", lit: true });
  out += D([at([0, CLAMP_Y + 2.6, BLADE_Z + BLADE_H + 1.2]), at([0, CLAMP_Y + 6, BLADE_Z + BLADE_H + 1.2])], { size: 0.42, tone: "hi" });
  return out;
})();

// hoja de la escuadra (grupo aparte: pasa por debajo de las piezas levantadas)
const bladeSvg = (() => {
  let out = S(k.slabOf(BLADE, BLADE_Z, BLADE_H, P, 2, 0.25), { tone: "hi", crease: "lo", lit: true });
  out += L(k.lineOnTop([0, BLADE.y + 2], [0, CLAMP_Y - 3], BLADE_Z + BLADE_H, P), { tone: "faint", free: true });
  const tk = [], t5 = [], t10 = [];
  for (let y = 0; y <= 48; y++) {
    const edgeX = BLADE.x + BLADE.w;
    const len = y % 10 === 0 ? 1.2 : y % 5 === 0 ? 0.9 : 0.55;
    const seg = k.lineOnTop([edgeX, y], [edgeX - len, y], BLADE_Z + BLADE_H, P);
    (y % 10 === 0 ? t10 : y % 5 === 0 ? t5 : tk).push(seg);
  }
  out += L(tk.join(""), { tone: "lo" }) + L(t5.join(""), { tone: "mid" }) + L(t10.join(""), { tone: "hi" });
  out += D([at([0, BLADE.y + 2, BLADE_Z + BLADE_H])], { size: 0.4, tone: "hi" });
  return out;
})();

// fibrón apoyado a la derecha del almohadón
const markerSvg = (() => {
  const base = [199.6, 7, 0.95];
  const F = G.frameOf(base, [0, 1, 0], [1, 0, 0], [0, 0, 1]);
  const body = [[0, 0.95], [10.5, 0.95]];
  let out = S(G.solidOf(body, F, P), { tone: "hi", crease: "faint" });
  out += S(G.solidOf([[-1.5, 0.62], [-0.01, 0.62]], F, P), { tone: "mid" });
  out += `<g class="cz-ink">${S(G.disc(1.2, 3.4, 0.99, F, P), { tone: "hi", crease: "none" })}</g>`;
  out += S(G.solidOf([[10.5, 0.95], [10.5, 0.8], [13.2, 0.42, 1], [13.2, 0.3], [14.4, 0.3]], F, P), { tone: "hi", crease: "faint" });
  out += S(G.disc(4.2, 4.9, 1.02, F, P), { tone: "mid", crease: "none" });
  return out;
})();

// ───────────────────────────── ensamblado ─────────────────────────────
A.settle(R, P);
R.items.sort((a, b) => a.key - b.key);

const foamGroup = (inner) => `<g class="foam">${inner}</g>`;
const body = [
  ...back,
  ...R.items.map((it) => it.svg),
  foamGroup(holeWalls.join("") + remnantSvg + haloSvg + `<g data-part="blade-slot"></g><g data-part="pieces">${PIECE_ORDER.map((i) => `<g data-piece="${i}">${pieceSvg(i, 0)}</g>`).join("")}</g><g class="cz-pins" data-part="pins"></g>`),
  rulerSvg,
  `<g data-part="blade" transform="${k.translateAlong(P, [0, 0, 0])}">${bladeSvg}</g>`,
  `<g data-part="carriage" transform="${k.translateAlong(P, [0, 0, 0])}">${carriageSvg}</g>`,
  markerSvg,
];

const LABEL =
  "Mesa de corte de taller: un almohadón de gomaespuma amarilla de 190 por 48 por 10 cm sobre un tablero apoyado en dos caballetes. Encima están marcadas con fibrón y numeradas las cuatro capas de la escalera; las piezas alternan de borde para que los chaflanes encastren. A lo largo del tablero corre una regla en centímetros y sobre ella desliza una escuadra de carpintero que marca la posición de cada corte. Hay un cuchillo eléctrico con el cable enchufado a la pared y un fibrón. El botón Separar levanta las cuatro piezas para ver su espesor y los retazos.";
const svg = k.figureSvg({ width: W, height: H_VB, label: LABEL, body });

// ───────────────────────────── página viva ─────────────────────────────
const DATA = { W, H: H_VB, P, EVENTS, RINGS, INSET, PORES, NUM, DIMS, LIFT, ORDER: PIECE_ORDER, H_CUSH: H, REACH, RULER_Y: RULER_FRONT - 2, RULER_Z: RULER_H, LARGO: LARGO_CORTE, ANCHO: ANCHO_ALMOHADON };

const live = `
const DATA = ${JSON.stringify(DATA)};
const { P, EVENTS, RINGS, INSET, PORES, NUM, DIMS, LIFT, ORDER, REACH } = DATA;
const H = DATA.H_CUSH;
const k = { extrude, solidSvg, onTop, dotsSvg, faceTextSvg, topMatrix, iso, ring, lineSvg };
${pieceSvg.toString()}
const stage = document.querySelector(".iso-stage");
const svgEl = stage.querySelector("svg");
const carriage = svgEl.querySelector('[data-part="carriage"]');
const pins = svgEl.querySelector('[data-part="pins"]');
const bladeEl = svgEl.querySelector('[data-part="blade"]');
const bladeSlot = svgEl.querySelector('[data-part="blade-slot"]');
const bladeHome = bladeEl.nextSibling;
let bladeUnder = false;
const pieceEls = [...svgEl.querySelectorAll("[data-piece]")];
const halos = [...svgEl.querySelectorAll("[data-halo]")];
const readout = document.querySelector("[data-readout]");
const button = document.querySelector("[data-sep]");
const buttonLabel = button.querySelector("[data-sep-label]");
const note = document.querySelector("[data-note]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const comma = (v) => (Math.round(v * 10) / 10).toString().replace(".", ",");
const smoothstep = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const stops = [...EVENTS.map((e) => e.x)];

function describe(x) {
  let best = null;
  for (const e of EVENTS) if (Math.abs(e.x - x) < 0.6 && (!best || Math.abs(e.x - x) < Math.abs(best.x - x))) best = e;
  const t = "x = " + comma(x) + " cm · ";
  if (best) return t + best.text;
  const hit = RINGS.map((r, i) => (x >= Math.min(...r.map((p) => p[0])) && x <= Math.max(...r.map((p) => p[0])) ? i + 1 : 0)).filter(Boolean);
  if (!hit.length) return t + (x > DATA.LARGO ? "retazo, sobra" : "fuera del plan");
  return t + (hit.length === 1 ? "cruza la capa " + hit[0] : "cruza las capas " + hit.join(" y "));
}

let x = EVENTS[EVENTS.length - 1].x, tx = x;
const lift = LIFT.map(() => ({ at: 0, rate: 0 }));
let goal = LIFT.map(() => 0), due = LIFT.map(() => 0);
let apart = false, clock = 0, touring = true, tourT = 0, visible = false, frame = 0, last = 0, idleTimer = 0, dragging = false, announceTimer = 0;
const shown = LIFT.map(() => -1);
let pinKey = "";
let lastText = "";

function setApart(next, now = clock) {
  if (next === apart) return;
  apart = next;
  const order = apart ? ORDER.slice().sort((a, b) => a - b) : ORDER.slice().sort((a, b) => b - a);
  order.forEach((p, n) => { goal[p] = apart ? LIFT[p] : 0; due[p] = now + n * 0.07; });
  button.setAttribute("aria-pressed", String(apart));
  buttonLabel.textContent = apart ? "Juntar" : "Separar";
  stage.classList.toggle("is-apart", apart);
  run();
}
const goalLive = LIFT.map(() => 0);

function drawPins() {
  let key = "", parts = "";
  const near = EVENTS.find((e) => Math.abs(e.x - x) < 0.9);
  if (near) {
    const a = 1 - smoothstep(0.25, 0.9, Math.abs(near.x - x));
    key = near.x + ":" + near.pts.map((p) => Math.round(lift[p[2]].at * 4)).join(",");
    for (const [px, py, piece] of near.pts) {
      const z = H + Math.max(lift[piece].at, 0) + 0.05;
      parts += '<path class="iso-line cz-pin" data-tone="lo" d="' + ring(px, py, 1.5, z, P, 18) + '"/>' + dotsSvg([iso([px, py, z], P)], { size: 0.9, tone: "hi" }).replace('class="iso-dots"', 'class="iso-dots cz-pin-dot"');
    }
    pins.style.opacity = a.toFixed(2);
  } else pins.style.opacity = "0";
  if (key !== pinKey) { pins.innerHTML = parts; pinKey = key; }
}

function draw() {
  carriage.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  bladeEl.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  const under = lift.some((s) => s.at > 0.15);
  if (under !== bladeUnder) { bladeUnder = under; if (under) bladeSlot.appendChild(bladeEl); else bladeHome.parentNode.insertBefore(bladeEl, bladeHome); }
  LIFT.forEach((_, i) => {
    const l = Math.max(lift[i].at, 0);
    if (Math.abs(l - shown[i]) > 0.004) {
      shown[i] = l;
      pieceEls[ORDER.indexOf(i)].innerHTML = pieceSvg(i, l);
      halos[i].style.opacity = (0.75 * smoothstep(5, 18, l)).toFixed(2);
    }
  });
  drawPins();
  const text = describe(x);
  if (text !== lastText) { readout.textContent = text; lastText = text; }
  stage.setAttribute("aria-valuenow", String(Math.round(x)));
}

function tourStep(dt) {
  tourT += dt;
  const dwell = 1.5;
  const total = stops.length * dwell;
  const cycle = total + 7;
  const t = tourT % cycle;
  if (t < total) { tx = stops[Math.floor(t / dwell)]; if (apart) setApart(false); }
  else { tx = stops[stops.length - 1]; setApart(t > total + 0.6 && t < total + 4.8); }
}

function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now; clock += dt;
  const calm = still.matches;
  if (touring) tourStep(dt);
  const tau = dragging ? 0.07 : touring ? 0.42 : 0.16;
  x = calm ? tx : x + (tx - x) * (1 - Math.exp(-dt / tau));
  if (Math.abs(tx - x) < 0.01) x = tx;
  let moving = false;
  lift.forEach((s, i) => {
    if (clock < due[i]) { moving = true; return; }
    const stiff = 150, drag = calm ? 2 * Math.sqrt(stiff) : 17;
    if (calm) { s.at = goal[i]; s.rate = 0; return; }
    for (let n = 0; n < 4; n++) { s.rate += ((goal[i] - s.at) * stiff - s.rate * drag) * dt / 4; s.at += s.rate * dt / 4; }
    if (Math.abs(goal[i] - s.at) < 0.01 && Math.abs(s.rate) < 0.02) { s.at = goal[i]; s.rate = 0; } else moving = true;
  });
  draw();
  const settled = !touring && !dragging && x === tx && !moving;
  frame = visible && !settled ? requestAnimationFrame(tick) : 0;
}
function run() { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } }
function announce() {
  clearTimeout(announceTimer);
  announceTimer = setTimeout(() => stage.setAttribute("aria-valuetext", describe(tx)), 450);
}
function take() {
  touring = false;
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => { if (still.matches) return; touring = true; tourT = 0; run(); }, 4200);
}
function steer(next) { take(); tx = clamp(next, REACH[0], REACH[1]); announce(); run(); }

new IntersectionObserver((entries) => { visible = entries[entries.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
setTimeout(() => { if (!frame) run(); }, 0);

// puntero: la escuadra va al punto de la regla bajo el dedo
const p0 = iso([0, DATA.RULER_Y, DATA.RULER_Z], P), p1 = iso([1, DATA.RULER_Y, DATA.RULER_Z], P);
const worldX = (event) => {
  const box = svgEl.getBoundingClientRect();
  const sx = ((event.clientX - box.left) / box.width) * DATA.W;
  return (sx - p0[0]) / (p1[0] - p0[0]);
};
stage.addEventListener("pointerdown", (event) => {
  if (event.button > 0) return;
  dragging = true;
  stage.setPointerCapture(event.pointerId);
  stage.focus({ preventScroll: true });
  steer(worldX(event));
});
stage.addEventListener("pointermove", (event) => { if (dragging) steer(worldX(event)); });
const release = (event) => { if (!dragging) return; dragging = false; try { stage.releasePointerCapture(event.pointerId); } catch {} run(); };
stage.addEventListener("pointerup", release);
stage.addEventListener("pointercancel", release);
button.addEventListener("click", () => { take(); setApart(!apart); announce(); });
stage.addEventListener("keydown", (event) => {
  const step = event.shiftKey ? 10 : 1;
  const here = still.matches || !touring ? tx : x;
  let handled = true;
  if (event.key === "ArrowRight") steer(Math.round(here) + step);
  else if (event.key === "ArrowLeft") steer(Math.round(here) - step);
  else if (event.key === "ArrowUp") steer(stops.find((s) => s > here + 0.7) ?? stops[stops.length - 1]);
  else if (event.key === "ArrowDown") steer([...stops].reverse().find((s) => s < here - 0.7) ?? 0);
  else if (event.key === "Home") steer(REACH[0]);
  else if (event.key === "End") steer(REACH[1]);
  else if (event.key === " " || event.key === "Enter" || event.key === "s" || event.key === "S") { take(); setApart(!apart); }
  else if (event.key === "Escape") { take(); setApart(false); }
  else handled = false;
  if (handled) event.preventDefault();
});
draw();
`;

const FIG = `<div class="iso-stage cz-stage" tabindex="0" role="slider" aria-label="Escuadra sobre la regla: las flechas izquierda y derecha la mueven un centímetro, Mayúscula diez, arriba y abajo saltan al corte siguiente o anterior; la tecla S separa o junta las piezas." aria-valuemin="0" aria-valuemax="${LARGO_ALM}" aria-valuenow="${EVENTS[EVENTS.length - 1].x}" aria-valuetext="x = ${fmt(EVENTS[EVENTS.length - 1].x)} cm">${svg}</div>`;
const startText = `x = ${fmt(EVENTS[EVENTS.length - 1].x)} cm · ${EVENTS[EVENTS.length - 1].text}`;

const kg = (v) => Math.round(v).toLocaleString("es-AR");
const html = k.plateHtml({
  fig: "Fig 2",
  title: "Plan de corte",
  hint: "Arrastrá la escuadra · ← →",
  readout: startText,
  keys: [
    { mark: "lit", label: "La escuadra: su hoja marca el corte en x" },
    { mark: "raised", label: "Las 4 capas, numeradas, de un solo almohadón" },
  ],
  caption: `Las cuatro capas salen de un solo almohadón de 48 × 10 cm. Se alternan (la 1 y la 3 apoyan el lado recto en un borde largo, la 2 y la 4 en el otro) para que cada chaflán a 45° encastre con el de la pieza vecina, con 1 cm de margen para el cuchillo. Hacen falta unos ${Math.ceil(LARGO_CORTE)} cm de largo. Al separar quedan retazos: ${kg(wasteArea)} cm² de ${kg(cushionArea)}, el ${Math.round(wastePct)} % del almohadón.`,
  body: FIG,
});
const withButton = html.replace(
  '<span class="iso-plate-corner" data-corner="hint"',
  '<button type="button" class="cz-sep" data-sep aria-pressed="false"><span class="cz-sep-dot" aria-hidden="true"></span><span data-sep-label>Separar</span></button><span class="iso-plate-corner" data-corner="hint"',
);

const CSS = `
.iso[data-theme="light"]{
  --anatomy-page:#f2efe7;--anatomy-card:#e8e2d3;--anatomy-text:#5a5244;--anatomy-strong:#231e16;--anatomy-muted:#7d7563;
  --anatomy-paper:#e8e2d3;--anatomy-face:#f6f2e8;--anatomy-top:#f6f3ea;
  --anatomy-shade-0:#c3bba5;--anatomy-shade-1:#cdc6b2;--anatomy-shade-2:#d8d2bf;--anatomy-shade-3:#e2dccb;
  --anatomy-lit-top:#fffdf6;--anatomy-lit-shade:#e4dece;
  --anatomy-hi:#231e16;--anatomy-mid:#8b8372;--anatomy-lo:#b3ab97;--anatomy-faint:#d2cab5;--anatomy-lit:#231e16;
  --anatomy-halo:#6d6450;--anatomy-halo-opacity:.22;--anatomy-dot:#3a3326;
  --acc:#f4b829;--danger:#e2483d;
}
.iso-page{margin-top:32px}
.foam{
  --anatomy-paper:#f1dc8e;--anatomy-face:#f1dc8e;--anatomy-top:#fbf0c4;
  --anatomy-shade-0:#d9bd62;--anatomy-shade-1:#e3c978;--anatomy-shade-2:#ecd687;--anatomy-shade-3:#f4e3a0;
  --anatomy-hi:#6f5a16;--anatomy-mid:#a68a2c;--anatomy-lo:#c4a746;--anatomy-faint:#dcc272;--anatomy-dot:#8a7020;
}
.iso-edge{stroke-linejoin:round}
.foam .mark{stroke:var(--acc);stroke-width:1.5px}
.foam .cz-pin{stroke:var(--danger);stroke-width:1.2px}
.foam .cz-pin-dot circle{fill:var(--danger);opacity:1}
.cz-ink .iso-fill{fill:var(--acc)}.cz-ink .iso-shade,.cz-ink .iso-top{fill:var(--acc);opacity:.92}
.cz-pins{transition:opacity .12s linear;pointer-events:none}
.cz-stage{cursor:ew-resize;touch-action:pan-y;outline:none;user-select:none;-webkit-user-select:none}
.cz-stage:focus-visible{outline:1px solid var(--anatomy-muted);outline-offset:6px}
.cz-sep{position:absolute;top:10px;left:50%;transform:translateX(-50%);display:inline-flex;align-items:center;gap:8px;height:28px;padding:0 14px 0 11px;border:1px solid var(--anatomy-hi);border-radius:0;background:var(--anatomy-face);color:var(--anatomy-hi);font:600 11px/1 var(--anatomy-mono);letter-spacing:.1em;text-transform:uppercase;cursor:pointer;z-index:2;transition:background .2s var(--anatomy-ease),color .2s var(--anatomy-ease)}
.cz-sep:hover{background:var(--acc)}
.cz-sep:focus-visible{outline:2px solid var(--anatomy-hi);outline-offset:3px}
.cz-sep[aria-pressed="true"]{background:var(--anatomy-hi);color:var(--anatomy-face)}
.cz-sep-dot{width:7px;height:7px;background:var(--acc);box-shadow:0 0 0 1px var(--anatomy-hi)}
.iso-plate{padding:54px 22px 46px}
.iso-plate-corner[data-corner="readout"]{color:var(--anatomy-strong)}
@media (max-width:560px){
  .iso-plate{padding:50px 8px 74px}
  .iso-plate-corners{inset:14px 12px}
  .cz-stage{overflow:hidden;margin:0 -4px}
  .cz-stage svg{width:112%;max-width:none;margin:-3% 0 -13% -6%}
  .cz-sep{top:6px;height:26px;padding:0 10px 0 8px}
  .iso-plate-corner[data-corner="hint"]{bottom:20px}
  .iso-plate-corner[data-corner="readout"]{font-size:10px;letter-spacing:0}
}
@media (prefers-reduced-motion:reduce){.cz-pins{transition:none}}
`;

let page = k.pageHtml({ title: "Fig 2 · Plan de corte", theme: "light", body: `<style>${CSS}</style>${withButton}`, script: kitScript() + live, width: 780 });
page = page.replace('<html lang="en">', '<html lang="es">').replace("data-sep-label>Separar", "data-sep-label>Separar");
// nota viva de retazos: dentro del pie
page = page.replace('<span class="iso-caption">', '<span class="iso-caption" data-note>');
mkdirSync(join(HERE, "shots"), { recursive: true });
writeFileSync(join(HERE, "corte.html"), page);
console.log("wrote corte.html", `${(page.length / 1024).toFixed(0)} KB`, `${R.items.length} items`, `waste ${wasteArea.toFixed(0)} cm2 (${wastePct.toFixed(1)}%)`, `order ${PIECE_ORDER}`);
console.log("events", EVENTS.map((e) => `${e.x}`).join(" "));

A.auditOrExit(R, P);
