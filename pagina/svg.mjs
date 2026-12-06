// Dibujos estáticos (SVG) del tutorial, generados desde la geometría compartida.
import * as G from '../shared/geometry.mjs';

export const C = {
  papel: '#f2efe7', papel2: '#e8e2d3', tinta: '#231e16', tinta2: '#6d6455',
  espL: '#fbf0c4', espM: '#f1dc8e', espD: '#d9bd62',
  panaL: '#6b6f78', panaM: '#4f535c', panaD: '#383b42',
  acento: '#f4b829', rojo: '#e2483d', sombra: '#41538f',
};
const f1 = x => (Math.round(x * 10) / 10).toString().replace('.', ',');
const cm = x => `${f1(x)} cm`;
const pts = p => p.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ');
const MONO = `font-family="ui-monospace,SFMono-Regular,Menlo,monospace"`;

// Cota: línea con topes y texto centrado. (x1,y1)->(x2,y2) ya en px. off = desplazamiento del texto.
function cota(x1, y1, x2, y2, txt, { off = -7, size = 11, color = C.tinta, rot = true } = {}) {
  const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
  let ang = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  if (ang > 90) ang -= 180; if (ang < -90) ang += 180;
  const nx = -(y2 - y1), ny = x2 - x1, L = Math.hypot(nx, ny) || 1;
  const t = 4, ux = nx / L * t, uy = ny / L * t;
  return `<g stroke="${color}" stroke-width="1"><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>
<line x1="${x1 - ux}" y1="${y1 - uy}" x2="${x1 + ux}" y2="${y1 + uy}"/><line x1="${x2 - ux}" y1="${y2 - uy}" x2="${x2 + ux}" y2="${y2 + uy}"/></g>
<text x="${mx}" y="${my}" ${MONO} font-size="${size}" font-weight="700" fill="${color}" text-anchor="middle" dominant-baseline="middle"
 transform="rotate(${rot ? ang : 0} ${mx} ${my}) translate(0 ${off})" paint-order="stroke" stroke="${C.papel}" stroke-width="4">${txt}</text>`;
}

// Una capa en planta: rectángulo de espuma con los 2 triángulos a cortar marcados. Cama arriba, frente abajo.
export function capaSvg(capa, { escala = 3.2, pad = 34, conCotas = true } = {}) {
  const { r, n } = capa, s = capa.lateral, h = capa.chaflan / 2;
  const W = 2 * r * escala + pad * 2, H = r * escala + pad * 2 + 18;
  const X = u => pad + (u + r) * escala, Y = v => pad + 14 + v * escala;
  const poly = capa.planta.map(([u, v]) => [X(u), Y(v)]);
  const triD = [[X(r), Y(s)], [X(r), Y(r)], [X(h), Y(r)]], triI = [[X(-r), Y(s)], [X(-r), Y(r)], [X(-h), Y(r)]];
  let o = `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Capa ${n}: rectángulo de ${2 * r} por ${r} cm con triángulos de ${f1(capa.cateto)} cm en las esquinas delanteras">`;
  o += `<defs><pattern id="ray${n}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="6" stroke="${C.rojo}" stroke-width="1.6" opacity=".55"/></pattern></defs>`;
  // cama
  o += `<rect x="${X(-r) - 6}" y="${Y(0) - 12}" width="${2 * r * escala + 12}" height="9" rx="3" fill="${C.panaM}"/>`;
  o += `<text x="${X(0)}" y="${Y(0) - 16}" font-size="10" fill="${C.tinta2}" text-anchor="middle" ${MONO}>CAMA · lado recto</text>`;
  // pieza
  o += `<polygon points="${pts(poly)}" fill="${C.espM}" stroke="${C.tinta}" stroke-width="2" stroke-linejoin="round"/>`;
  for (const t of [triD, triI]) o += `<polygon points="${pts(t)}" fill="url(#ray${n})" stroke="${C.rojo}" stroke-width="1.6" stroke-dasharray="5 3"/>`;
  o += `<text x="${X(0)}" y="${Y(r * .45)}" font-size="${Math.max(13, r * escala * .28)}" font-weight="800" fill="${C.tinta}" text-anchor="middle" dominant-baseline="middle">${n}</text>`;
  if (conCotas) {
    o += cota(X(-r), Y(0) + 0, X(r), Y(0), cm(2 * r), { off: 11 });
    o += cota(X(r) + 14, Y(0), X(r) + 14, Y(r), cm(r), { off: 0, rot: false }).replace('text-anchor="middle"', 'text-anchor="start"').replace(/translate\(0 0\)/, 'translate(5 0)');
    o += cota(X(h), Y(r) + 12, X(r), Y(r) + 12, f1(capa.cateto), { off: 9, color: C.rojo, size: 10 });
    o += cota(X(r) - 12, Y(s), X(r) - 12, Y(r), f1(capa.cateto), { off: 0, color: C.rojo, size: 10, rot: false }).replace('text-anchor="middle"', 'text-anchor="end"').replace(/translate\(0 0\)/, 'translate(-5 0)');
    o += cota(X(-h), Y(r) + 12, X(h), Y(r) + 12, f1(capa.frente), { off: 9, size: 10 });
  }
  return o + `</svg>`;
}

// Vista de arriba de la escalera armada: anillos concéntricos = escalones.
export function plantaArmadaSvg({ escala = 3.6, pad = 30 } = {}) {
  const R = G.fondo(0), W = 2 * R * escala + pad * 2, H = R * escala + pad * 2 + 20;
  const X = u => pad + (u + R) * escala, Y = v => pad + 18 + v * escala;
  const tonos = [C.espD, C.espM, '#f6e6a6', C.espL];
  let o = `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Vista de arriba: 4 escalones concéntricos de 12 cm de pisada">`;
  o += `<rect x="${X(-R) - 8}" y="${Y(0) - 16}" width="${2 * R * escala + 16}" height="13" rx="4" fill="${C.panaM}"/>`;
  o += `<text x="${X(0)}" y="${Y(0) - 22}" font-size="11" fill="${C.tinta2}" text-anchor="middle" ${MONO}>PIE DE LA CAMA</text>`;
  G.capas.forEach((c, i) => {
    o += `<polygon points="${pts(c.planta.map(([u, v]) => [X(u), Y(v)]))}" fill="${tonos[i]}" stroke="${C.tinta}" stroke-width="${i ? 1.4 : 2.2}" stroke-linejoin="round"/>`;
  });
  G.capas.forEach((c, i) => {
    const v = c.r - G.PISADA / 2;
    o += `<text x="${X(0)}" y="${Y(v)}" font-size="11" font-weight="700" fill="${C.tinta}" text-anchor="middle" dominant-baseline="middle" ${MONO}>${c.z1} cm</text>`;
  });
  o += cota(X(0) + 70, Y(G.fondo(1)), X(0) + 70, Y(G.fondo(0)), '12', { off: 0, rot: false }).replace('text-anchor="middle"', 'text-anchor="start"').replace(/translate\(0 0\)/, 'translate(6 0)');
  return o + `</svg>`;
}

// Plan de corte sobre el almohadón.
export function corteSvg({ largo = 190, escala = 4.2, pad = 26, vertical = false } = {}) {
  const A = G.ANCHO_ALMOHADON;
  const W = largo * escala + pad * 2, H = A * escala + pad * 2 + 46;
  const X = x => pad + x * escala, Y = y => pad + 22 + y * escala;
  let o = `<svg viewBox="0 0 ${W.toFixed(0)} ${H.toFixed(0)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Plan de corte: las 4 capas en un almohadón de 48 cm de ancho, unos 183 cm de largo">`;
  o += `<defs><pattern id="sob" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="${C.espD}" stroke-width="2"/></pattern></defs>`;
  o += `<rect x="${X(0)}" y="${Y(0)}" width="${largo * escala}" height="${A * escala}" rx="6" fill="url(#sob)" stroke="${C.tinta}" stroke-width="2"/>`;
  o += `<rect x="${X(0)}" y="${Y(0)}" width="${largo * escala}" height="${A * escala}" rx="6" fill="${C.espL}" opacity=".55"/>`;
  for (const p of G.corte) {
    const poly = p.poly.map(([x, y]) => [X(x), Y(y)]);
    o += `<polygon points="${pts(poly)}" fill="${C.espM}" stroke="${C.tinta}" stroke-width="2" stroke-linejoin="round"/>`;
    const cx = poly.reduce((a, q) => a + q[0], 0) / poly.length, cy = poly.reduce((a, q) => a + q[1], 0) / poly.length;
    const fs = p.n === 4 ? 14 : 20;
    o += `<text x="${cx}" y="${cy}" font-size="${fs}" font-weight="800" fill="${C.tinta}" text-anchor="middle" dominant-baseline="middle">${p.n}</text>`;
  }
  // regla
  for (let x = 0; x <= largo; x += 10) {
    o += `<line x1="${X(x)}" y1="${Y(A) + 4}" x2="${X(x)}" y2="${Y(A) + (x % 50 ? 9 : 14)}" stroke="${C.tinta}" stroke-width="1"/>`;
    if (x % 50 === 0) o += `<text x="${X(x)}" y="${Y(A) + 26}" font-size="11" fill="${C.tinta}" text-anchor="middle" ${MONO}>${x}</text>`;
  }
  o += `<text x="${X(0)}" y="${Y(0) - 8}" font-size="11" fill="${C.tinta2}" ${MONO}>BORDE A</text>`;
  o += `<text x="${X(0)}" y="${Y(A) + 40}" font-size="11" fill="${C.tinta2}" ${MONO}>BORDE B · regla en cm</text>`;
  o += `<line x1="${X(G.LARGO_CORTE)}" y1="${Y(0) - 14}" x2="${X(G.LARGO_CORTE)}" y2="${Y(A) + 2}" stroke="${C.rojo}" stroke-width="1.6" stroke-dasharray="4 3"/>`;
  o += `<text x="${X(G.LARGO_CORTE) - 4}" y="${Y(0) - 8}" font-size="11" font-weight="700" fill="${C.rojo}" text-anchor="end" ${MONO}>${cm(G.LARGO_CORTE)}</text>`;
  o += cota(X(largo) + 12, Y(0), X(largo) + 12, Y(A), '48', { off: 0, rot: false }).replace('text-anchor="middle"', 'text-anchor="start"').replace(/translate\(0 0\)/, 'translate(-2 0)');
  return o + `</svg>`;
}

// Puntos para marcar cada pieza sobre el almohadón: x a lo largo, y desde el borde A.
export function puntosDeMarcado() {
  return G.corte.slice().sort((a, b) => a.n - b.n).map(p => ({
    n: p.n, borde: p.enA ? 'A' : 'B',
    puntos: p.poly.map(([x, y]) => [f1(x), f1(y)]),
  }));
}
export { f1, cm };
