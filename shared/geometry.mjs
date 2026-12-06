// Geometría única de la escalera de Olivia. Unidades: cm.
// Cada capa = medio octógono regular de "fondo" r (apotema), lado recto atrás (contra la cama).
// = rectángulo 2r × r al que se le cortan las 2 esquinas delanteras (triángulos rectángulos isósceles).
export const ALTO_CAPA = 10, PISADA = 12, CAPAS = 4;
export const K = { cateto: 2 - Math.SQRT2, lateral: Math.SQRT2 - 1, chaflan: 2 * (Math.SQRT2 - 1) };
// r = fondo de la capa i (i = 0 es la de abajo)
export const fondo = i => PISADA * (CAPAS - i);
// Polígono en planta: u = a lo ancho (centrado, -r..r), v = desde la cama hacia afuera (0..r)
export function planta(r) {
  const s = K.lateral * r, h = K.chaflan * r / 2;
  return [[-r, 0], [r, 0], [r, s], [h, r], [-h, r], [-r, s]];
}
export const capas = Array.from({ length: CAPAS }, (_, i) => {
  const r = fondo(i);
  return { n: i + 1, r, ancho: 2 * r, z0: i * ALTO_CAPA, z1: (i + 1) * ALTO_CAPA,
    cateto: K.cateto * r, lateral: K.lateral * r, chaflan: K.chaflan * r, frente: K.chaflan * r, planta: planta(r) };
});
// Margen entre piezas >= 1 cm para el corte.
// Plan de corte sobre almohadón de 48 de ancho. x a lo largo, y a lo ancho (0 = borde A, 48 = borde B).
export const ANCHO_ALMOHADON = 48;
const pose = (r, x0, enA) => planta(r).map(([u, v]) => [x0 + r + u, enA ? v : ANCHO_ALMOHADON - v]);
export const corte = [
  { n: 1, x0: 0,     enA: true  },
  { n: 2, x0: 84.2,  enA: false },   // encastra chaflán con chaflán, 1 cm de margen de corte
  { n: 3, x0: 134.4, enA: true  },
  { n: 4, x0: 157.2, enA: false },
].map(p => ({ ...p, poly: pose(fondo(p.n - 1), p.x0, p.enA) }));
export const LARGO_CORTE = Math.max(...corte.flatMap(p => p.poly.map(q => q[0])));
