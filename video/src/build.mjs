// Genera index.html y compositions/s1..s10.html a partir de la geometría y los tiempos de la voz.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { NARRACION } from './narracion.mjs';
import { C, G, FOAM, PANA, f, pts, proj, prism, box, visibleSides, textMono, textSans, pill, dimH, dimV, dog, CAPAS, cm } from './lib.mjs';

const TIMING = JSON.parse(readFileSync(new URL('./timing.json', import.meta.url)));
const LEAD = 0.35, TAIL = 0.45, TAIL10 = 1.4;
const W = 1080, H = 1920;
mkdirSync(new URL('../compositions', import.meta.url), { recursive: true });

const TITLES = {
  s1: 'El problema', s2: 'La escalera terminada', s3: 'Materiales', s4: '¿Triángulos?', s5: 'Las 4 capas',
  s6: 'Plan de corte', s7: 'A cortar', s8: 'Apilar y pegar', s9: 'Funda y base', s10: 'A la cama',
};

// ---------- tiempos ----------
const order = Object.keys(NARRACION);
let t0 = 0;
const scenes = order.map((id, i) => {
  const tm = TIMING[id], segs = NARRACION[id];
  const dur = +(LEAD + tm.dur + (id === 's10' ? TAIL10 : TAIL)).toFixed(2);
  const total = tm.chars.reduce((a, b) => a + b, 0);
  let acc = 0; const cues = {};
  segs.forEach(([k], j) => { cues[k] = +(LEAD + (acc / total) * tm.dur).toFixed(2); acc += tm.chars[j]; });
  const sc = { id, i: i + 1, start: +t0.toFixed(2), dur, voice: tm.dur, cues };
  t0 += dur; return sc;
});
const TOTAL = +t0.toFixed(2);
writeFileSync(new URL('./scenes.json', import.meta.url), JSON.stringify({ TOTAL, scenes }, null, 1));

// ---------- helpers de animación (devuelven JS) ----------
const show = (sel, t, { y = 28, dur = 0.45, ease = 'power3.out', origin = null, scale = null } = {}) =>
  `tl.fromTo("${sel}",{opacity:0,y:${y}${scale ? `,scale:${scale}` : ''}${origin ? `,svgOrigin:"${origin}"` : ''}},{opacity:1,y:0${scale ? ',scale:1' : ''},duration:${dur},ease:"${ease}"},${f(t)});`;
const hide = (sel, t, dur = 0.3) => `tl.to("${sel}",{opacity:0,duration:${dur},ease:"power2.in"},${f(t)});`;
const draw = (sel, t, dur = 0.8, ease = 'power2.inOut') => `tl.fromTo("${sel}",{strokeDashoffset:1},{strokeDashoffset:0,duration:${dur},ease:"${ease}"},${f(t)});`;

const ZC = { s1:[1.4,810], s2:[1.45,805], s3:[1.2,922], s4:[1.15,834], s5:[1.2,890], s6:[1.05,840], s7:[1.25,806], s8:[1.2,817], s9:[1.15,900], s10:[1.3,794] };
const CSS = `
#root{position:absolute;inset:0;background:${C.paper};overflow:hidden;font-family:'Inter',sans-serif;color:${C.ink}}
.chip{position:absolute;left:120px;top:292px;height:52px;padding:0 22px;border-radius:26px;background:${C.ink};color:${C.paper};font:700 30px/52px 'JetBrains Mono',monospace;letter-spacing:.04em}
.title{position:absolute;left:120px;top:356px;width:768px;font:900 84px/1.02 'Inter',sans-serif;letter-spacing:-.02em}
.cap{position:absolute;left:120px;top:1450px;width:768px;font:700 54px/1.15 'Inter',sans-serif}
.cap b{background:linear-gradient(transparent 62%,${C.acc} 62%);font-weight:900}
.cap.big{font:900 76px/1.05 'Inter',sans-serif}
svg.art{position:absolute;left:0;top:0;width:${W}px;height:${H}px}
.prog{position:absolute;top:250px;height:10px;border-radius:5px;background:${C.card}}
`;

function sceneHtml(sc, S) {
  const { id, i, dur } = sc;
  const caps = S.captions || [];
  let capHtml = '', capJs = '';
  caps.forEach((c, k) => {
    const t = c.t, end = k + 1 < caps.length ? caps[k + 1].t : dur;
    const style = c.style ? ` style="${c.style}"` : '';
    capHtml += `<div id="${id}-cap${k}" class="clip cap${c.big ? ' big' : ''}" data-start="${f(t)}" data-duration="${f(end - t)}" data-track-index="3"${style}>${c.html}</div>\n`;
    capJs += show(`#${id}-cap${k}`, t, { y: 24, dur: 0.4 }) + '\n';
  });
  let prog = '';
  for (let k = 0; k < 10; k++) prog += `<div class="prog" style="left:${120 + k * 78}px;width:70px;${k < i ? `background:${C.acc}` : ''}"></div>`;
  return `<template>
<style>${CSS}${S.css || ''}</style>
<div id="root" data-composition-id="${id}" data-width="${W}" data-height="${H}">
${prog}
<div id="${id}-chip" class="clip chip" data-start="0" data-duration="${dur}" data-track-index="2">${i} / 10</div>
<div id="${id}-title" class="clip title" data-start="0" data-duration="${dur}" data-track-index="2">${S.titleHtml || TITLES[id]}</div>
<svg class="art" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
<g id="${id}-drift"><g transform="translate(504 985) scale(${ZC[id][0]}) translate(-504 -${ZC[id][1]})">
${S.svg}
</g></g>
</svg>
${capHtml}
</div>
<script>
const tl = gsap.timeline({ paused: true });
${i === 1 ? '' : `tl.fromTo("#root",{opacity:0},{opacity:1,duration:0.22,ease:"power1.out"},0);`}
${i === 1 ? '' : `${show(`#${id}-chip`, 0.05, { y: 16, dur: 0.3 })}\n${show(`#${id}-title`, 0.12, { y: 30, dur: 0.45 })}`}
${capJs}
${S.js}
tl.fromTo("#${id}-drift",{y:0},{y:-12,duration:${dur},ease:"none"},0);
window.__timelines["${id}"] = tl;
</script>
</template>`;
}

const scn = {};
const A = (id, k) => scenes.find(s => s.id === id).cues[k];
const DUR = id => scenes.find(s => s.id === id).dur;

// ============ ESCENA 1: el problema ============
scn.s1 = (() => {
  const id = 's1', a = A(id, 'a'), b = A(id, 'b'), FL = 1030;
  const svg = `
  <rect x="0" y="${FL}" width="${W}" height="6" fill="${C.ink}"/>
  <rect x="0" y="${FL + 6}" width="${W}" height="60" fill="${C.card}"/>
  <g id="s1-bed">
    <rect x="40" y="772" width="34" height="${FL - 772}" fill="#b8ad95" stroke="${C.ink}" stroke-width="3"/>
    <rect x="440" y="772" width="34" height="${FL - 772}" fill="#b8ad95" stroke="${C.ink}" stroke-width="3"/>
    <rect x="-20" y="742" width="520" height="34" fill="#cfc7b3" stroke="${C.ink}" stroke-width="3"/>
    <rect x="-20" y="650" width="520" height="96" rx="30" fill="${C.card}" stroke="${C.ink}" stroke-width="3"/>
    <rect x="-20" y="650" width="520" height="30" rx="15" fill="#f7f4ec"/>
    ${textMono(250, 718, 'CAMA', 32, '#8d8571')}
  </g>
  <path id="s1-arc" d="M390,620 C470,420 640,420 690,900" fill="none" stroke="${C.acc}" stroke-width="8" stroke-dasharray="4 18" stroke-linecap="round" pathLength="1" opacity="0"/>
  ${dog('s1-dog', { scale: 0.8 })}
  <g id="s1-burst" opacity="0"><polygon points="${Array.from({ length: 16 }, (_, k) => { const r = k % 2 ? 62 : 104, an = k * Math.PI / 8; return `${f(700 + r * Math.cos(an))},${f(850 + r * Math.sin(an))}`; }).join(' ')}" fill="${C.red}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>${textSans(700, 872, '¡AY!', 62, C.paper, 'middle', 900)}</g>
  `;
  const jump = a + 1.0;
  const js = `
tl.set("#s1-dog",{x:330,y:650},0);
tl.to("#s1-arc",{opacity:1,duration:0.2},${f(jump - 0.2)});
tl.to("#s1-dog",{x:690,duration:0.95,ease:"none"},${f(jump)});
tl.to("#s1-dog",{y:540,duration:0.4,ease:"power2.out"},${f(jump)});
tl.to("#s1-dog",{y:${FL},duration:0.55,ease:"power2.in"},${f(jump + 0.4)});
tl.to("#s1-dog-spine",{opacity:1,duration:0.15},${f(jump + 0.95)});
tl.fromTo("#s1-burst",{opacity:0,scale:0.4,svgOrigin:"700 850"},{opacity:1,scale:1,duration:0.3,ease:"back.out(2.2)"},${f(jump + 0.95)});
tl.to("#s1-burst",{opacity:0,duration:0.3},${f(b - 0.15)});
tl.to("#s1-arc",{opacity:0,duration:0.3},${f(jump + 1.1)});
`;
  return { svg, js, captions: [{ t: 0.1, html: 'Cada salto le <b>pega a la columna</b>.' }, { t: b, html: 'Necesita una <b>escalera</b>.' }] };
})();

// ============ Vista isométrica de la escalera (S2, S8, S9) ============
const isoStair = (P, pal, { bed = true, ids = true, shadow = true } = {}) => {
  let g = '';
  if (shadow) {
    const r = CAPAS[0].r;
    g += `<polygon points="${pts(G.planta(r * 1.04).map(q => { const p = P(q[0], q[1], 0); return [p[0] + 26, p[1] + 8]; }))}" fill="${C.blue}" opacity="0.22"/>`;
  }
  if (bed) {
    g += `<g id="iso-bed">${prism(box(-62, 62, -28, -0.5), 0, 14, P, { t: '#cfc7b3', m: '#cfc7b3', s: '#b8ad95' }).replace(/stroke-width="3"/g, 'stroke-width="3"')}`;
    g += prism(box(-62, 62, -28, -0.5), 14, 52, P, { t: '#f7f4ec', m: C.card, s: '#d8d1be' }) + '</g>';
  }
  CAPAS.forEach((c, k) => { g += `<g id="${ids ? 'lay' + (k + 1) : ''}">${prism(c.planta, c.z0, c.z1, P, pal)}</g>`; });
  return g;
};

// ============ ESCENA 2 ============
scn.s2 = (() => {
  const id = 's2', a = A(id, 'a'), b = A(id, 'b'), c = A(id, 'c');
  const P = proj(28, 32, 5.2, 440, 850);
  const ring = (() => { // pisada de 12 cm de la capa 1 = anillo entre planta(48) y planta(36)
    const o = G.planta(48).map(q => P(q[0], q[1], 10)), n = G.planta(36).map(q => P(q[0], q[1], 10));
    return `M${pts(o).replace(/ /g, ' L')} Z M${pts(n).replace(/ /g, ' L')} Z`;
  })();
  const p0 = P(55, 3, 0), p1 = P(55, 3, 40);
  const svg = `<g id="s2-stair">${isoStair(P, FOAM, { ids: true })}</g>
  <path id="s2-ring" d="${ring}" fill="${C.acc}" fill-rule="evenodd" stroke="${C.ink}" stroke-width="3" opacity="0"/>
  <g id="s2-h">${dimV(f(p0[0]), p1[1], p0[1], '40 cm', { col: C.red, size: 36 })}</g>
  <g id="s2-nums">${CAPAS.map((cc, k) => { const q = P(cc.r * 0.0 - 2, cc.r * 0.0 + 2, cc.z1 - 5); return ''; }).join('')}</g>`;
  const js = `
${show('#s2-stair', a + 0.2, { y: 40, dur: 0.6, scale: 0.92, origin: '504 900' })}
${show('#s2-h', b + 0.4, { y: 0, dur: 0.4 })}
tl.to("#s2-ring",{opacity:0.9,duration:0.4},${f(c)});
`;
  return { svg, js, captions: [{ t: 0.1, html: 'La <b>escalera de Olivia</b>' }, { t: b, html: '4 capas de 10 cm = <b>40 cm</b>' }, { t: c, html: '<b>12 cm</b> de pisada por escalón' }] };
})();

// ============ ESCENA 3: materiales ============
scn.s3 = (() => {
  const id = 's3', a = A(id, 'a'), b = A(id, 'b'), c = A(id, 'c');
  const icons = {
    foam: `<polygon points="22,34 90,34 74,52 6,52" fill="${C.fl}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><rect x="6" y="52" width="68" height="24" fill="${C.fm}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/><polygon points="74,52 90,34 90,58 74,76" fill="${C.fs}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`,
    glue: `<rect x="22" y="34" width="52" height="46" rx="8" fill="${C.acc}" stroke="${C.ink}" stroke-width="3"/><rect x="18" y="24" width="60" height="16" rx="6" fill="${C.pl}" stroke="${C.ink}" stroke-width="3"/><rect x="30" y="50" width="36" height="16" rx="3" fill="${C.ink}"/>`,
    knife: `<rect x="4" y="38" width="32" height="30" rx="10" fill="${C.pm}" stroke="${C.ink}" stroke-width="3"/><polygon points="36,42 92,42 92,58 84,66 76,58 68,66 60,58 52,66 44,58 36,64" fill="${C.card}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>`,
    pana: `<rect x="10" y="18" width="76" height="60" rx="12" fill="${C.pm}" stroke="${C.ink}" stroke-width="3"/><line x1="48" y1="18" x2="48" y2="78" stroke="${C.ps}" stroke-width="8"/><line x1="48" y1="22" x2="48" y2="74" stroke="${C.paper}" stroke-width="4" stroke-dasharray="3 5"/><circle cx="48" cy="34" r="8" fill="${C.acc}" stroke="${C.ink}" stroke-width="3"/>`,
    slip: `<rect x="8" y="24" width="80" height="48" rx="10" fill="${C.ps}" stroke="${C.ink}" stroke-width="3"/>${[0, 1, 2, 3].flatMap(r => [0, 1, 2, 3, 4].map(q => `<circle cx="${24 + q * 12 + (r % 2) * 6}" cy="${36 + r * 11}" r="3.4" fill="${C.paper}"/>`)).join('')}`,
  };
  const items = [
    ['foam', 'Almohadón de gomaespuma', '10 cm de alto × 48 cm de ancho'],
    ['glue', 'Adhesivo de contacto', 'para gomaespuma'],
    ['knife', 'Cuchillo eléctrico', 'para cortar derecho'],
    ['pana', 'Pana gris', 'con cierre atrás'],
    ['slip', 'Tela antideslizante', 'para la base'],
  ];
  const times = [a + 0.2, b, b + 0.9, c, c + 1.1];
  let svg = '';
  items.forEach(([k, l1, l2], n) => {
    const y = 560 + n * 150;
    svg += `<g id="s3-r${n}"><rect x="120" y="${y}" width="768" height="124" rx="26" fill="${C.card}" stroke="${C.ink}" stroke-width="3"/><g transform="translate(138,${y + 14})">${icons[k]}</g>${textSans(258, y + 58, l1, 38, C.ink, 'start', 900)}${textMono(258, y + 100, l2, 28, '#5b5444', 'start')}</g>`;
  });
  const js = times.map((t, n) => show(`#s3-r${n}`, t, { y: 30, dur: 0.45 })).join('\n');
  return { svg, js, captions: [] };
})();

// ============ Planta a escala (S4, S5) ============
const planPts = (poly, sc, ox, oy) => pts(poly.map(q => [ox + q[0] * sc, oy + q[1] * sc]));

// ============ ESCENA 4: ¿triángulos? ============
scn.s4 = (() => {
  const id = 's4', a = A(id, 'a'), b = A(id, 'b'), c = A(id, 'c');
  const sc = 6.6, ox = 530, oy = 650, r = 48, cp = CAPAS[0];
  const s = G.K.lateral * r, h = G.K.chaflan * r / 2;
  const X = u => ox + u * sc, Y = v => oy + v * sc;
  const rectP = [[-r, 0], [r, 0], [r, r], [-r, r]];
  const triR = [[r, s], [r, r], [h, r]], triL = [[-r, s], [-h, r], [-r, r]];
  const cat = cm(cp.cateto);
  const svg = `
  <g id="s4-bed"><rect x="${X(-r) - 20}" y="${oy - 46}" width="${2 * r * sc + 40}" height="38" rx="8" fill="${C.pm}" stroke="${C.ink}" stroke-width="3"/>${textMono(ox, oy - 17, 'PIE DE LA CAMA', 28, C.paper)}</g>
  <g id="s4-piece">
    <polygon points="${planPts(G.planta(r), sc, ox, oy)}" fill="${C.fm}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
    <polygon id="s4-tr" points="${planPts(triR, sc, ox, oy)}" fill="${C.fm}"/>
    <polygon id="s4-tl" points="${planPts(triL, sc, ox, oy)}" fill="${C.fm}"/>
  </g>
  <polygon id="s4-ghost" points="${planPts(rectP, sc, ox, oy)}" fill="none" stroke="${C.ink}" stroke-width="3" stroke-dasharray="14 12" opacity="0"/>
  <g id="s4-cuts" opacity="0">
    <line x1="${X(r)}" y1="${Y(s)}" x2="${X(h)}" y2="${Y(r)}" stroke="${C.red}" stroke-width="7" stroke-dasharray="16 10" stroke-linecap="round"/>
    <line x1="${X(-r)}" y1="${Y(s)}" x2="${X(-h)}" y2="${Y(r)}" stroke="${C.red}" stroke-width="7" stroke-dasharray="16 10" stroke-linecap="round"/>
  </g>
  <g id="s4-trs">
    <g id="s4-trR" opacity="0"><polygon points="${planPts(triR, sc, ox, oy)}" fill="${C.acc}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
      <g id="s4-lblR"><text transform="translate(${X(r) - 22},${(Y(s) + Y(r)) / 2}) rotate(-90)" font-family="JetBrains Mono, monospace" font-weight="700" font-size="34" fill="${C.ink}" text-anchor="middle">${cat} cm</text>${textMono((X(h) + X(r)) / 2, Y(r) - 16, cat + ' cm', 34)}</g></g>
    <g id="s4-trL" opacity="0"><polygon points="${planPts(triL, sc, ox, oy)}" fill="${C.acc}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>
      <g id="s4-lblL"><text transform="translate(${X(-r) + 22},${(Y(s) + Y(r)) / 2}) rotate(90)" font-family="JetBrains Mono, monospace" font-weight="700" font-size="34" fill="${C.ink}" text-anchor="middle">${cat} cm</text>${textMono((X(-h) + X(-r)) / 2, Y(r) - 16, cat + ' cm', 34)}</g></g>
  </g>
  <g id="s4-ang">${pill(X(r) - 70 - 62, Y(r) - 190 + 0, '45°', { size: 34, fill: C.acc })}</g>
  <g id="s4-w">${dimH(X(-r), X(r), Y(r) + 56, `${cp.ancho} cm`, { size: 36 })}</g>
  <g id="s4-d">${dimV(X(-r) - 26, Y(0), Y(r), `${cp.r} cm`, { size: 34, at: 0.2 })}</g>
  `;
  const slide = `
tl.to("#s4-trR",{x:70,y:46,opacity:0,duration:0.7,ease:"power2.in"},${f(DUR(id) - 1.5)});
tl.to("#s4-trL",{x:-70,y:46,opacity:0,duration:0.7,ease:"power2.in"},${f(DUR(id) - 1.5)});`;
  const js = `
${show('#s4-bed', a - 0.1, { y: 0, dur: 0.3 })}
${show('#s4-piece', a, { y: 0, dur: 0.5 })}
${show('#s4-w', a + 0.7, { y: 0, dur: 0.4 })}
${show('#s4-d', a + 0.9, { y: 0, dur: 0.4 })}
tl.to("#s4-ghost",{opacity:1,duration:0.3},${f(b - 0.1)});
tl.to("#s4-cuts",{opacity:1,duration:0.4},${f(b + 0.1)});
tl.fromTo("#s4-ang",{opacity:0},{opacity:1,duration:0.3},${f(b + 1.2)});
tl.set("#s4-trR",{opacity:1},${f(b + 1.9)});
tl.set("#s4-trL",{opacity:1},${f(b + 1.9)});
tl.fromTo("#s4-lblR",{opacity:0},{opacity:1,duration:0.3},${f(c)});
tl.fromTo("#s4-lblL",{opacity:0},{opacity:1,duration:0.3},${f(c)});
tl.to("#s4-cuts",{opacity:0,duration:0.3},${f(c)});
tl.to("#s4-ang",{opacity:0,duration:0.3},${f(c + 0.2)});
${slide}
`;
  const caps = [{ t: 0.1, html: 'Cada capa = un <b>rectángulo</b>' }, { t: b, html: 'Cortás <b>2 esquinas a 45°</b>' }, { t: c, html: 'Cateto de <b>28 cm</b> (capa 1)' }];
  return { svg, js, captions: caps };
})();

// ============ ESCENA 5: tabla de capas ============
scn.s5 = (() => {
  const id = 's5', a = A(id, 'a'), b = A(id, 'b'), c = A(id, 'c');
  const sc = 2.2;
  let svg = '';
  CAPAS.forEach((cp, k) => {
    const y = 560 + k * 170, cx = 330, top = y + 22;
    svg += `<g id="s5-r${k}"><rect x="120" y="${y}" width="768" height="150" rx="26" fill="${C.card}" stroke="${C.ink}" stroke-width="3"/>
    <circle cx="170" cy="${y + 75}" r="26" fill="${C.ink}"/>${textMono(170, y + 87, cp.n, 34, C.paper)}
    <polygon points="${planPts(cp.planta, sc, cx, top)}" fill="${C.fm}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>
    ${textMono(500, y + 66, `${cp.ancho} × ${cp.r} cm`, 40, C.ink, 'start')}
    <g id="s5-t${k}"><rect x="498" y="${y + 82}" width="${380}" height="48" rx="12" fill="${C.paper}"/><polygon points="${f(512)},${y + 118} ${f(512)},${y + 92} ${f(538)},${y + 118}" fill="${C.acc}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round"/>${textMono(556, y + 118, `cateto ${cm(cp.cateto)} cm`, 32, C.ink, 'start')}</g></g>`;
  });
  const rows = [0, 1, 2, 3].map(k => show(`#s5-r${k}`, a + 0.1 + k * 0.45, { y: 30 })).join('\n');
  const tmn = (DUR(id) - c - 0.5) / 4;
  const cats = [0, 1, 2, 3].map(k => show(`#s5-t${k}`, b + 0.1 + k * 0.01, { y: 0, dur: 0.01 })).join('\n');
  // los catetos aparecen todos en b; durante c se resaltan uno por uno
  const hl = [0, 1, 2, 3].map(k => `tl.fromTo("#s5-t${k} rect",{fill:"${C.paper}"},{fill:"${C.acc}",duration:0.2},${f(c + 0.15 + k * tmn)});`).join('\n');
  const js = `${rows}\n${cats}\n${hl}`;
  return { svg, js, zoom: 1.1, ty: 40, captions: [{ t: 0.1, html: 'Cada capa mide <b>10 cm de alto</b>' }] };
})();

// ============ ESCENA 6: plan de corte ============
scn.s6 = (() => {
  const id = 's6', a = A(id, 'a'), b = A(id, 'b');
  const sc = 4.15, ox = 150, oy = 500, WD = G.ANCHO_ALMOHADON, LG = 183;
  const mp = poly => poly.map(([x, y]) => [ox + y * sc, oy + x * sc]);
  let svg = `<g id="s6-pil"><rect x="${ox}" y="${oy}" width="${WD * sc}" height="${LG * sc}" fill="${C.fl}" stroke="${C.ink}" stroke-width="4"/>${textMono(ox + WD * sc / 2, oy + LG * sc / 2 + 80, 'ALMOHADÓN', 28, '#b3a56a', 'middle', 'transform="rotate(-90 ' + (ox + WD * sc / 2) + ' ' + (oy + LG * sc / 2 + 80) + ')"')}</g>
  <g id="s6-w">${dimH(ox, ox + WD * sc, oy - 34, `${WD} cm`, { size: 32 })}${textMono(ox - 22, oy - 18, 'A', 30, C.pm, 'end')}${textMono(ox + WD * sc + 22, oy - 18, 'B', 30, C.pm, 'start')}</g>
  <g id="s6-l">${dimV(ox + WD * sc + 36, oy, oy + LG * sc, '≈183 cm', { size: 32, rot: true })}</g>`;
  const legend = [];
  G.corte.forEach((p, k) => {
    const cp = CAPAS[k], poly = mp(p.poly);
    const cx = poly.reduce((s, q) => s + q[0], 0) / poly.length, cy = poly.reduce((s, q) => s + q[1], 0) / poly.length;
    svg += `<g id="s6-p${k}"><polygon points="${pts(poly)}" fill="${C.fm}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>${textSans(cx, cy + 24, p.n, 70, C.ink, 'middle', 900)}</g>`;
    const ly = 560 + k * 150;
    svg += `<g id="s6-g${k}"><rect x="480" y="${ly}" width="408" height="124" rx="22" fill="${C.card}" stroke="${C.ink}" stroke-width="3"/><circle cx="530" cy="${ly + 62}" r="26" fill="${C.ink}"/>${textMono(530, ly + 74, p.n, 34, C.paper)}${textSans(574, ly + 54, `Capa ${p.n}`, 38, C.ink, 'start', 900)}${textMono(574, ly + 94, `${cp.ancho}×${cp.r} · borde ${p.enA ? 'A' : 'B'}`, 28, '#5b5444', 'start')}</g>`;
  });
  const js = `
${show('#s6-pil', a, { y: 0 })}
${show('#s6-w', a + 0.6, { y: 0 })}
${show('#s6-l', a + 1.2, { y: 0 })}
` + G.corte.map((p, k) => {
    const t = b + 0.05 + k * ((DUR(id) - b - 1.2) / 4);
    return `${show(`#s6-p${k}`, t, { y: -50, dur: 0.5 })}\n${show(`#s6-g${k}`, t + 0.1, { y: 0, dur: 0.4 })}`;
  }).join('\n');
  return { svg, js, titleHtml: 'Plan de corte', zoom: 1, ty: 60, captions: [{ t: 0.1, html: '1 almohadón · <b>unos 183 cm</b>' }] };
})();

// ============ ESCENA 7: cortar ============
scn.s7 = (() => {
  const id = 's7', a = A(id, 'a'), b = A(id, 'b'), c = A(id, 'c');
  const sc = 4.2, ox = 176, oy = 930;
  const mp = poly => poly.map(([x, y]) => [ox + x * sc, oy + y * sc]);
  const p1 = mp(G.corte[0].poly), p2 = mp(G.corte[1].poly);
  const mx = ox + 92 * sc, my = oy + 26 * sc;
  const svg = `
  <g id="s7-A">
    <line x1="170" y1="800" x2="830" y2="800" stroke="${C.ink}" stroke-width="5"/>
    <rect x="290" y="710" width="204" height="90" fill="${C.fm}" stroke="${C.ink}" stroke-width="4"/>
    <g id="s7-foamR"><rect x="494" y="710" width="206" height="90" fill="${C.fm}" stroke="${C.ink}" stroke-width="4"/></g>
    <line id="s7-mark" x1="494" y1="560" x2="494" y2="798" stroke="${C.red}" stroke-width="5" stroke-dasharray="12 10" opacity="0"/>
    <g id="s7-knife"><rect x="474" y="540" width="40" height="190" fill="${C.card}" stroke="${C.ink}" stroke-width="4"/><polygon points="514,560 514,720 524,730 524,550" fill="${C.card}" stroke="${C.ink}" stroke-width="3" stroke-linejoin="round" opacity="0"/><rect x="458" y="480" width="72" height="70" rx="18" fill="${C.pm}" stroke="${C.ink}" stroke-width="4"/><rect x="474" y="500" width="40" height="10" rx="5" fill="${C.acc}"/></g>
    <g id="s7-90"><path d="M458,798 L458,756 L494,756" fill="none" stroke="${C.red}" stroke-width="6" stroke-linejoin="round"/>${pill(392, 740, '90°', { size: 40, fill: C.acc })}</g>
  </g>
  <g id="s7-B">
    <rect x="${ox}" y="${oy}" width="${160 * sc}" height="${48 * sc}" fill="${C.fl}" stroke="${C.ink}" stroke-width="3"/>
    <polygon points="${pts(p1)}" fill="${C.fm}" stroke="none"/><polygon points="${pts(p2)}" fill="${C.fm}" stroke="none"/>
    <polygon id="s7-o1" points="${pts(p1)}" fill="none" stroke="${C.red}" stroke-width="5" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    <polygon id="s7-o2" points="${pts(p2)}" fill="none" stroke="${C.red}" stroke-width="5" stroke-linejoin="round" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/>
    ${textSans(ox + 38 * sc, oy + 12 * sc, '1', 54, C.ink, 'middle', 900)}${textSans(ox + 120 * sc, oy + 34 * sc, '2', 54, C.ink, 'middle', 900)}
  </g>
  <g id="s7-m"><circle cx="${f(mx)}" cy="${f(my)}" r="30" fill="none" stroke="${C.acc}" stroke-width="7"/><line x1="${f(mx)}" y1="${f(my - 30)}" x2="${f(mx)}" y2="${oy - 28}" stroke="${C.acc}" stroke-width="5"/>${pill(mx, oy - 52, '1 cm de margen', { size: 30, fill: C.acc })}</g>
  `;
  const saw = [0, 1, 2].map(k => `tl.to("#s7-knife",{y:100,duration:0.28,ease:"power1.inOut"},${f(a + 1.1 + k * 0.6)});tl.to("#s7-knife",{y:30,duration:0.28,ease:"power1.inOut"},${f(a + 1.4 + k * 0.6)});`).join('\n');
  const js = `
${show('#s7-A', a - 0.1, { y: 0, dur: 0.4 })}
tl.to("#s7-mark",{opacity:1,duration:0.3},${f(a + 0.2)});
tl.set("#s7-knife",{y:-10},0);
${show('#s7-knife', a + 0.7, { y: -30, dur: 0.3 })}
${saw}
tl.to("#s7-foamR",{x:14,duration:0.9,ease:"power1.in"},${f(a + 1.1)});
tl.to("#s7-mark",{opacity:0,duration:0.3},${f(a + 1.4)});
${show('#s7-90', b, { y: 0, dur: 0.3, scale: 0.6, origin: '440 770' })}
${show('#s7-B', b + 0.8, { y: 0, dur: 0.4 })}
${draw('#s7-o1', b + 1.0, 0.9)}
${draw('#s7-o2', b + 1.6, 0.9)}
${show('#s7-m', c + 0.2, { y: 0, dur: 0.35, scale: 0.7, origin: `${f(mx)} ${f(my)}` })}
`;
  return { svg, js, zoom: 1.1, ty: 40, captions: [{ t: 0.1, html: 'Marcá con <b>fibrón</b> y cortá' }, { t: b, html: 'Siempre a <b>90°</b>' }, { t: c, html: '<b>1 cm</b> entre piezas' }] };
})();

// ============ ESCENA 8: apilar y pegar ============
scn.s8 = (() => {
  const id = 's8', a = A(id, 'a'), b = A(id, 'b'), c = A(id, 'c');
  const P = proj(28, 32, 5.2, 440, 850);
  const ring = (() => {
    const o = G.planta(48).map(q => P(q[0], q[1], 10)), n = G.planta(36).map(q => P(q[0], q[1], 10));
    return `M${pts(o).replace(/ /g, ' L')} Z M${pts(n).replace(/ /g, ' L')} Z`;
  })();
  let layers = '';
  CAPAS.forEach((cp, k) => { layers += `<g id="s8-l${k}">${prism(cp.planta, cp.z0, cp.z1, P, FOAM)}</g>`; });
  // pegamento: puntos de adhesivo sobre la tapa de cada capa (1..3)
  let glue = '';
  [0, 1, 2].forEach(k => {
    const cp = CAPAS[k], nx = CAPAS[k + 1];
    const dots = [];
    for (let u = -nx.r + 4; u <= nx.r - 4; u += 8) for (let v = 4; v <= nx.r - 4; v += 8) dots.push(P(u, v, cp.z1));
    glue += `<g id="s8-g${k}">${dots.map(d => `<circle cx="${f(d[0])}" cy="${f(d[1])}" r="3.2" fill="${C.red}"/>`).join('')}</g>`;
  });
  const b0 = P(0, -0.5, 52), bb = P(0, -0.5, 28);
  const svg = `<g id="s8-shadow"><polygon points="${pts(G.planta(48 * 1.04).map(q => { const p = P(q[0], q[1], 0); return [p[0] + 26, p[1] + 8]; }))}" fill="${C.blue}" opacity="0.22"/></g>
  <g id="s8-bed">${prism(box(-62, 62, -28, -0.5), 0, 14, P, { t: '#cfc7b3', m: '#cfc7b3', s: '#b8ad95' })}${prism(box(-62, 62, -28, -0.5), 14, 52, P, { t: '#f7f4ec', m: C.card, s: '#d8d1be' })}</g>
  ${layers}
  ${glue}
  <path id="s8-ring" d="${ring}" fill="${C.acc}" fill-rule="evenodd" stroke="${C.ink}" stroke-width="3" opacity="0"/>
  <g id="s8-back">${pill(P(-20, -14, 30)[0], P(-20, -14, 30)[1] - 8, 'pie de la cama', { size: 28, fill: C.pm, color: C.paper, stroke: C.ink })}</g>
  <g id="s8-12">${pill(780, 1010, '12 cm', { size: 38, fill: C.acc })}<line x1="${f(P(48, 24, 10)[0] + 10)}" y1="${f(P(48, 24, 10)[1])}" x2="730" y2="1000" stroke="${C.ink}" stroke-width="4"/></g>
  <g id="s8-tube0" transform="translate(${f(P(30, 5, 45)[0] + 120)},${f(P(30, 5, 45)[1] + 60)})"><g id="s8-tube"><path d="M0,0 l54,-18 l8,22 l-54,18 z" fill="${C.acc}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/><rect x="-26" y="-4" width="34" height="22" rx="6" fill="${C.pm}" stroke="${C.ink}" stroke-width="4"/></g></g>
  <g id="s8-arrow"><path d="M560,1030 L430,1030" stroke="${C.red}" stroke-width="8" stroke-linecap="round"/><polygon points="410,1030 440,1012 440,1048" fill="${C.red}"/>${textSans(700, 1042, 'alineadas atrás', 36, C.ink, 'middle', 900)}</g>`;
  const drops = CAPAS.map((_, k) => show(`#s8-l${k}`, a + 0.1 + k * 0.62, { y: -420, dur: 0.55, ease: 'power3.in' })).join('\n');
  const glues = [0, 1, 2].map(k => show(`#s8-g${k}`, b + 0.15 + k * 0.5, { y: 0, dur: 0.3 })).join('\n');
  const js = `
${show('#s8-bed', 0.15, { y: 0 })}
${show('#s8-shadow', 0.15, { y: 0 })}
${drops}
${show('#s8-back', a + 0.5, { y: 0, dur: 0.3 })}
${show('#s8-arrow', a + 1.6, { y: 0, dur: 0.35 })}
tl.to("#s8-arrow",{opacity:0,duration:0.3},${f(b - 0.1)});
${glues}
${show('#s8-tube', b, { y: 0, dur: 0.3 })}
tl.to("#s8-tube",{x:-80,y:-80,duration:1.2,ease:"none"},${f(b + 0.3)});
tl.to("#s8-tube",{opacity:0,duration:0.3},${f(c - 0.1)});
tl.to("#s8-ring",{opacity:0.9,duration:0.4},${f(c)});
${show('#s8-12', c + 0.2, { y: 0, dur: 0.35 })}
`;
  return { svg, js, captions: [{ t: 0.1, html: 'Alineadas <b>atrás</b> y centradas' }, { t: b, html: '<b>Adhesivo de contacto</b>' }, { t: c, html: '<b>12 cm</b> de pisada' }], zoom: 1.1, ty: 50 };
})();

// ============ ESCENA 9: funda y base ============
scn.s9 = (() => {
  const id = 's9', a = A(id, 'a'), b = A(id, 'b');
  const P = proj(28, 32, 4.4, 410, 760);
  let foam = '', pana = '';
  CAPAS.forEach((cp) => { foam += prism(cp.planta, cp.z0, cp.z1, P, FOAM); pana += prism(cp.planta, cp.z0, cp.z1, P, PANA); });
  // base antideslizante: losa fina bajo la capa 1, con puntos
  const base = G.planta(48);
  let baseSvg = prism(base, -3.5, 0, P, { t: C.ps, m: '#2c2f35', s: '#222428' });
  for (const { a: pa, b: pb } of visibleSides(base, P.phi)) {
    const L = Math.hypot(pb[0] - pa[0], pb[1] - pa[1]), n = Math.max(1, Math.floor(L / 6));
    for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, q = P(pa[0] + (pb[0] - pa[0]) * t, pa[1] + (pb[1] - pa[1]) * t, -1.75); baseSvg += `<circle cx="${f(q[0])}" cy="${f(q[1])}" r="2.6" fill="${C.paper}"/>`; }
  }
  // vista de atrás: elevación plana con cierre
  const es = 4.2, ex = 504, ey = 1130; // ey = suelo
  let back = '';
  CAPAS.forEach((cp, k) => { back += `<rect x="${f(ex - cp.r * es)}" y="${f(ey - cp.z1 * es)}" width="${f(cp.ancho * es)}" height="${f(10 * es)}" fill="${k % 2 ? C.pm : C.pl}" stroke="${C.ink}" stroke-width="3"/>`; });
  const zt = ey - 40 * es;
  const svg = `<g id="s9-shadow"><polygon points="${pts(base.map(q => { const p = P(q[0], q[1], 0); return [p[0] + 22, p[1] + 8]; }))}" fill="${C.blue}" opacity="0.22"/></g>
  <g id="s9-base">${baseSvg}</g>
  <g id="s9-foam">${foam}</g>
  <clipPath id="s9-clip"><rect id="s9-cr" x="0" y="0" width="${W}" height="0"/></clipPath>
  <g id="s9-pana" clip-path="url(#s9-clip)">${pana}</g>
  <g id="s9-lbl-base">${pill(700, 960, 'base antideslizante', { size: 28, fill: C.paper })}<line x1="600" y1="948" x2="${f(P(40, 30, -1.75)[0])}" y2="${f(P(40, 30, -1.75)[1])}" stroke="${C.ink}" stroke-width="4"/></g>
  <g id="s9-back">${back}<g id="s9-zip"><line x1="${ex}" y1="${f(zt)}" x2="${ex}" y2="${ey}" stroke="${C.ps}" stroke-width="10"/><line id="s9-zl" x1="${ex}" y1="${f(zt)}" x2="${ex}" y2="${ey}" stroke="${C.paper}" stroke-width="5" stroke-dasharray="4 6" pathLength="1"/><circle cx="${ex}" cy="${f(zt + 10)}" r="12" fill="${C.acc}" stroke="${C.ink}" stroke-width="3"/></g>${pill(ex, ey + 56, 'vista de atrás: cierre', { size: 30, fill: C.paper })}</g>`;
  const js = `
tl.set("#s9-clip rect",{attr:{height:0}},0);
${show('#s9-shadow', 0.1, { y: 0 })}
${show('#s9-foam', 0.1, { y: 0 })}
tl.to("#s9-cr",{attr:{height:${H}},duration:1.5,ease:"power2.inOut"},${f(a + 0.2)});
${show('#s9-back', a + 2.0, { y: 0, dur: 0.4 })}
tl.fromTo("#s9-zip",{opacity:0},{opacity:1,duration:0.2},${f(a + 2.2)});
tl.fromTo("#s9-zl",{strokeDashoffset:0,opacity:0},{opacity:1,duration:0.3},${f(a + 2.3)});
${show('#s9-base', b - 0.1, { y: -40, dur: 0.5 })}
${show('#s9-lbl-base', b + 0.5, { y: 0, dur: 0.35 })}
`;
  return { svg, js, captions: [{ t: 0.1, html: 'Funda de <b>pana gris</b>, cierre atrás' }, { t: b, html: 'Base <b>antideslizante</b>' }], zoom: 1, ty: 50 };
})();

// ============ ESCENA 10: a la cama ============
scn.s10 = (() => {
  const id = 's10', a = A(id, 'a'), b = A(id, 'b'), c = A(id, 'c');
  const sc = 7, ox = 300, FL = 1020;
  const steps = CAPAS.map(cp => ({ x: ox + cp.r * sc, y: FL - cp.z1 * sc, w: cp.r * sc, h: 10 * sc }));
  let svg = `<rect x="0" y="${FL}" width="${W}" height="6" fill="${C.ink}"/><rect x="0" y="${FL + 6}" width="${W}" height="50" fill="${C.card}"/>
  <g id="s10-bed"><rect x="${ox - 36}" y="${FL - 52 * sc + 70}" width="36" height="${52 * sc - 70}" fill="#b8ad95" stroke="${C.ink}" stroke-width="3"/>
  <rect x="-20" y="${FL - 52 * sc + 62}" width="${ox + 20}" height="26" fill="#cfc7b3" stroke="${C.ink}" stroke-width="3"/>
  <rect x="-20" y="${FL - 52 * sc}" width="${ox + 20}" height="72" rx="24" fill="${C.card}" stroke="${C.ink}" stroke-width="3"/></g>
  <g id="s10-stairs">${steps.map((s, k) => `<rect x="${ox}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${C.fm}" stroke="${C.ink}" stroke-width="4" stroke-linejoin="round"/>`).reverse().join('')}${steps.map(s => `<rect x="${ox + 2}" y="${s.y + 2}" width="${s.w - 4}" height="9" fill="${C.fl}"/>`).join('')}</g>
  <g id="s10-dim">${dimV(ox + 48 * sc + 100, FL - 10 * sc, FL, '10 cm', { size: 32, col: C.red })}</g>`;
  const pos = [ [ox + 42 * sc, FL - 10 * sc], [ox + 30 * sc, FL - 20 * sc], [ox + 18 * sc, FL - 30 * sc], [ox + 6 * sc, FL - 40 * sc], [ox - 10, FL - 52 * sc + 6] ];
  pos.slice(0, 4).forEach((p, k) => { svg += `<g id="s10-t${k}"><circle cx="${p[0] + 40}" cy="${p[1] - 18}" r="15" fill="${C.acc}" stroke="${C.ink}" stroke-width="3"/><circle cx="${p[0] + 35}" cy="${p[1] - 21}" r="2.4" fill="${C.ink}"/><circle cx="${p[0] + 44}" cy="${p[1] - 16}" r="2.4" fill="${C.ink}"/></g>`; });
  svg += dog('s10-dog', { scale: 0.5, flip: true, spine: false });
  svg += `<g id="s10-ok" opacity="0"><circle cx="420" cy="${FL - 52 * sc - 110}" r="34" fill="#3f8f4f" stroke="${C.ink}" stroke-width="4"/><path d="M404,${FL - 52 * sc - 110} l12,13 l22,-26" fill="none" stroke="${C.paper}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  const startX = ox + 62 * sc;
  const hs = a + 1.1, span = Math.max(2.4, c - 0.3 - hs), hop = span / 5;
  let hops = `tl.set("#s10-dog",{x:${startX},y:${FL}},0);\n`;
  let cx = startX, cy = FL;
  pos.forEach((p, k) => {
    const t = hs + k * hop;
    hops += `tl.to("#s10-dog",{x:${f(p[0])},duration:${f(hop * 0.8)},ease:"none"},${f(t)});
tl.to("#s10-dog",{y:${f(Math.min(cy, p[1]) - 70)},duration:${f(hop * 0.4)},ease:"power2.out"},${f(t)});
tl.to("#s10-dog",{y:${f(p[1])},duration:${f(hop * 0.4)},ease:"power2.in"},${f(t + hop * 0.4)});
${k < 4 ? `tl.to("#s10-t${k}",{opacity:0,duration:0.2},${f(t + hop * 0.75)});` : `tl.to("#s10-ok",{opacity:1,duration:0.3},${f(t + hop * 0.8)});`}
`;
    cx = p[0]; cy = p[1];
  });
  const js = `
${show('#s10-bed', 0.1, { y: 0 })}
${show('#s10-stairs', 0.2, { y: 0 })}
${[0, 1, 2, 3].map(k => show(`#s10-t${k}`, a + 0.3 + k * 0.15, { y: -20, dur: 0.3 })).join('\n')}
${hops}
${show('#s10-dim', b, { y: 0, dur: 0.4 })}
tl.to("#s10-dim",{opacity:0,duration:0.3},${f(c - 0.1)});
`;
  return { svg, js, captions: [{ t: 0.1, html: 'Un <b>premio</b> en cada escalón' }, { t: b, html: 'Escalón de <b>10 cm</b>: cuida su columna' }, { t: c, big: true, html: 'La <b>escalera de Olivia</b>' }] };
})();

// ---------- escribir escenas ----------
scenes.forEach(sc => writeFileSync(new URL(`../compositions/${sc.id}.html`, import.meta.url), sceneHtml(sc, scn[sc.id])));

// ---------- index.html ----------
const hosts = scenes.map(sc => `    <div id="${sc.id}" data-composition-id="${sc.id}" data-composition-src="compositions/${sc.id}.html" data-start="${sc.start}" data-duration="${sc.dur}" data-track-index="1" data-track-kind="graphics" data-width="${W}" data-height="${H}"></div>`).join('\n');
const auds = scenes.map(sc => `    <audio id="v${sc.i}" class="clip" data-start="${f(sc.start + LEAD)}" data-duration="${(+sc.voice.toFixed(2))}" data-track-index="2" data-volume="1" src="assets/voice/${sc.id}.wav"></audio>`).join('\n');
writeFileSync(new URL('../index.html', import.meta.url), `<!doctype html>
<html lang="es">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=${W}, height=${H}" />
    <script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
    <style>
      * { margin: 0; padding: 0; box-sizing: border-box; }
      html, body { margin: 0; width: ${W}px; height: ${H}px; overflow: hidden; background: ${C.paper}; }
    </style>
  </head>
  <body>
    <div id="root" data-composition-id="main" data-start="0" data-duration="${TOTAL}" data-width="${W}" data-height="${H}">
${hosts}
${auds}
    </div>
    <script>
      window.__timelines = window.__timelines || {};
      window.__timelines["main"] = gsap.timeline({ paused: true });
    </script>
  </body>
</html>
`);
console.log('TOTAL', TOTAL, scenes.map(s => `${s.id}@${s.start}+${s.dur}`).join(' '));
