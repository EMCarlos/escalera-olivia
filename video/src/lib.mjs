// Helpers de dibujo. Toda la geometría sale de ../../shared/geometry.mjs (cm).
import * as G from '../../shared/geometry.mjs';
export { G };
export const C = {
  paper: '#f2efe7', card: '#e8e2d3', ink: '#231e16',
  fl: '#fbf0c4', fm: '#f1dc8e', fs: '#d9bd62',
  pl: '#6b6f78', pm: '#4f535c', ps: '#383b42',
  acc: '#f4b829', red: '#e2483d', blue: '#41538f', dog: '#2a2420', fire: '#b5652b',
};
export const FOAM = { t: C.fl, m: C.fm, s: C.fs };
export const PANA = { t: C.pl, m: C.pm, s: C.ps };
export const f = n => Math.round(n * 10) / 10;
export const pts = a => a.map(p => p.map(f).join(',')).join(' ');
export const rad = d => d * Math.PI / 180;

// Proyección isométrica (u ancho, v hacia afuera, z alto) -> pantalla
export function proj(phiDeg, psiDeg, sc, cx, cy) {
  const phi = rad(phiDeg), psi = rad(psiDeg);
  const c = Math.cos(phi), s = Math.sin(phi), cp = Math.cos(psi), sp = Math.sin(psi);
  const P = (u, v, z) => [cx + sc * (u * c + v * s), cy + sc * (-z * cp + (-u * s + v * c) * sp)];
  P.phi = phi;
  return P;
}
export function visibleSides(poly, phi) {
  const c = Math.cos(phi), s = Math.sin(phi), out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const nu = b[1] - a[1], nv = -(b[0] - a[0]), len = Math.hypot(nu, nv);
    if ((nu * -s + nv * c) / len > 0.02) out.push({ a, b, lit: (nu * c + nv * s) / len });
  }
  return out;
}
// Prisma extruido (polígono CCW en planta) con caras laterales visibles + tapa
export function prism(poly, z0, z1, P, pal, o = {}) {
  const sw = o.sw ?? 3;
  let g = '';
  for (const { a, b, lit } of visibleSides(poly, P.phi)) {
    g += `<polygon points="${pts([P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1)])}" fill="${lit < 0 ? pal.m : pal.s}" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  }
  g += `<polygon points="${pts(poly.map(q => P(q[0], q[1], z1)))}" fill="${pal.t}" stroke="${C.ink}" stroke-width="${sw}" stroke-linejoin="round"/>`;
  return g;
}
export const box = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];

export const textMono = (x, y, s, size = 34, fill = C.ink, anchor = 'middle', extra = '') =>
  `<text x="${f(x)}" y="${f(y)}" font-family="JetBrains Mono, monospace" font-weight="700" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${extra}>${s}</text>`;
export const textSans = (x, y, s, size = 40, fill = C.ink, anchor = 'start', w = 700, extra = '') =>
  `<text x="${f(x)}" y="${f(y)}" font-family="Inter, sans-serif" font-weight="${w}" font-size="${size}" fill="${fill}" text-anchor="${anchor}" ${extra}>${s}</text>`;

// Pastilla con texto monoespaciado (medidas)
export function pill(cx, cy, label, { size = 34, fill = C.paper, color = C.ink, stroke = C.ink, id = '' } = {}) {
  const w = label.length * size * 0.62 + 30, h = size + 22;
  return `<g ${id ? `id="${id}"` : ''}><rect x="${f(cx - w / 2)}" y="${f(cy - h / 2)}" width="${f(w)}" height="${h}" rx="${h / 2}" fill="${fill}" stroke="${stroke}" stroke-width="3"/>${textMono(cx, cy + size * 0.35, label, size, color)}</g>`;
}
// Cotas con flechas
const arrow = (x, y, dx, dy, col) => {
  const nx = -dy, ny = dx;
  return `<polygon points="${f(x)},${f(y)} ${f(x - dx * 16 + nx * 7)},${f(y - dy * 16 + ny * 7)} ${f(x - dx * 16 - nx * 7)},${f(y - dy * 16 - ny * 7)}" fill="${col}"/>`;
};
export function dimH(x1, x2, y, label, { id = '', col = C.ink, size = 34 } = {}) {
  return `<g ${id ? `id="${id}"` : ''}><line x1="${f(x1)}" y1="${y}" x2="${f(x2)}" y2="${y}" stroke="${col}" stroke-width="3"/>${arrow(x1, y, -1, 0, col)}${arrow(x2, y, 1, 0, col)}<line x1="${f(x1)}" y1="${y - 14}" x2="${f(x1)}" y2="${y + 14}" stroke="${col}" stroke-width="3"/><line x1="${f(x2)}" y1="${y - 14}" x2="${f(x2)}" y2="${y + 14}" stroke="${col}" stroke-width="3"/>${pill((x1 + x2) / 2, y, label, { size, stroke: col })}</g>`;
}
export function dimV(x, y1, y2, label, { id = '', col = C.ink, size = 34, at = 0.5, rot = false } = {}) {
  const ly = y1 + (y2 - y1) * at;
  const lab = rot ? `<text transform="translate(${x + 40},${f(ly)}) rotate(-90)" font-family="JetBrains Mono, monospace" font-weight="700" font-size="${size}" fill="${col}" text-anchor="middle" stroke="${C.paper}" stroke-width="10" paint-order="stroke">${label}</text>` : pill(x, ly, label, { size, stroke: col });
  return `<g ${id ? `id="${id}"` : ''}><line x1="${x}" y1="${f(y1)}" x2="${x}" y2="${f(y2)}" stroke="${col}" stroke-width="3"/>${arrow(x, y1, 0, -1, col)}${arrow(x, y2, 0, 1, col)}<line x1="${x - 14}" y1="${f(y1)}" x2="${x + 14}" y2="${f(y1)}" stroke="${col}" stroke-width="3"/><line x1="${x - 14}" y1="${f(y2)}" x2="${x + 14}" y2="${f(y2)}" stroke="${col}" stroke-width="3"/>${lab}</g>`;
}

// Salchicha negra y fuego, mirando a la derecha. Origen = punto de apoyo bajo el centro del cuerpo. ~390 de largo.
export function dog(id, { scale = 1, flip = false, spine = true } = {}) {
  const s = flip ? `scale(${-scale},${scale})` : `scale(${scale})`;
  return `<g id="${id}"><g transform="${s}">
  <ellipse cx="0" cy="2" rx="190" ry="12" fill="${C.blue}" opacity="0.25"/>
  <path d="M-150,-96 C-190,-110 -200,-150 -178,-176" fill="none" stroke="${C.dog}" stroke-width="16" stroke-linecap="round"/>
  <rect x="-122" y="-58" width="30" height="56" rx="12" fill="${C.dog}" stroke="${C.ink}" stroke-width="3"/>
  <rect x="70" y="-58" width="30" height="56" rx="12" fill="${C.dog}" stroke="${C.ink}" stroke-width="3"/>
  <rect x="-124" y="-14" width="34" height="14" rx="6" fill="${C.fire}"/>
  <rect x="68" y="-14" width="34" height="14" rx="6" fill="${C.fire}"/>
  <rect x="-158" y="-118" width="270" height="76" rx="38" fill="${C.dog}" stroke="${C.ink}" stroke-width="3"/>
  <ellipse cx="86" cy="-58" rx="13" ry="16" fill="${C.fire}"/>
  <rect x="-100" y="-52" width="14" height="10" rx="5" fill="${C.fire}"/>
  <ellipse cx="128" cy="-112" rx="44" ry="36" fill="${C.dog}" stroke="${C.ink}" stroke-width="3"/>
  <path d="M158,-96 C196,-104 226,-98 236,-84 C240,-70 220,-66 190,-68 C170,-70 158,-80 158,-96 Z" fill="${C.dog}" stroke="${C.ink}" stroke-width="3"/>
  <ellipse cx="206" cy="-76" rx="24" ry="9" fill="${C.fire}"/>
  <circle cx="236" cy="-90" r="9" fill="#0d0b09"/>
  <circle cx="150" cy="-124" r="6" fill="${C.fire}"/>
  <circle cx="148" cy="-110" r="5" fill="${C.paper}"/><circle cx="149" cy="-110" r="2.4" fill="${C.ink}"/>
  <path d="M104,-134 C70,-130 64,-92 78,-72 C92,-76 112,-90 118,-112 Z" fill="#3c332b" stroke="${C.ink}" stroke-width="3"/>
  ${spine ? `<path id="${id}-spine" d="M-140,-122 l18,-18 l22,36 l22,-36 l22,36 l22,-36 l22,36 l22,-36 l22,36 l22,-36" fill="none" stroke="${C.red}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" opacity="0"/>` : ''}
  </g></g>`;
}

export const CAPAS = G.capas;
export const cm = n => Math.round(n); // 28.1 -> 28
