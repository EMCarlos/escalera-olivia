// Arma el tutorial en un solo HTML autocontenido para mandar por WhatsApp.
//   node pagina/build.mjs            -> entregar/rampa-perro-tutorial.html + pagina/plano.html
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as G from '../shared/geometry.mjs';
import { C, capaSvg, plantaArmadaSvg, corteSvg, puntosDeMarcado, f1, cm } from './svg.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ent = join(RAIZ, 'entregar'); mkdirSync(ent, { recursive: true });
const leer = p => existsSync(join(RAIZ, p)) ? readFileSync(join(RAIZ, p)) : null;
// Capturas de respaldo: se pasan a JPEG de 1000 px para que el HTML pese poco.
const png64 = p => {
  if (!existsSync(join(RAIZ, p))) return null;
  const tmp = join(RAIZ, 'pagina', '.cache'); mkdirSync(tmp, { recursive: true });
  const out = join(tmp, p.replace(/[\/]/g, '_').replace(/\.png$/, '.jpg'));
  execFileSync('sips', ['-Z', '1000', '-s', 'format', 'jpeg', '-s', 'formatOptions', '78', join(RAIZ, p), '--out', out], { stdio: 'ignore' });
  return `data:image/jpeg;base64,${readFileSync(out).toString('base64')}`;
};
const html64 = p => { const b = leer(p); return b ? b.toString('base64') : null; };

// Figuras interactivas (se insertan en un iframe recién cuando se tocan) y sus capturas como respaldo sin JavaScript.
const FIGS = [
  { id: 'fig1', html: html64('figuras/escalera/escalera-built.html'), img: png64('figuras/escalera/shots/cerrada.png'),
    titulo: 'Fig. 1 · La escalera, para dar vueltas', ayuda: 'Arrastrá para girarla. Tocá Marcar, Cortar, Apilar y Forrar en orden. "See-through" muestra las capas por dentro.' },
  { id: 'fig2', html: html64('figuras/corte/corte.html'), img: png64('figuras/corte/shots/escritorio.png'),
    titulo: 'Fig. 2 · Mesa de corte', ayuda: 'Arrastrá la escuadra por la regla: abajo te dice qué marcar en cada centímetro. "Separar" levanta las piezas.' },
];
const figura = f => `
<figure class="fig" id="${f.id}">
  <figcaption><b>${f.titulo}</b><span>${f.ayuda}</span></figcaption>
  <div class="fig-marco">
    ${f.img ? `<img src="${f.img}" alt="${f.titulo}">` : `<div class="fig-vacia">Figura en preparación</div>`}
    ${f.html ? `<button class="fig-play" data-fig="${f.id}" hidden>Tocá para usarla</button>` : ''}
  </div>
  ${f.html ? `<script type="text/plain" class="fig-src" data-for="${f.id}">${f.html}</script>` : ''}
</figure>`;

const capas = G.capas;
const filaCapa = c => `<tr><td><b>${c.n}</b></td><td>${c.z0}–${c.z1}</td><td>${c.ancho} × ${c.r}</td><td class="r">${f1(c.cateto)}</td><td>${f1(c.lateral)}</td><td>${f1(c.chaflan)}</td><td>${f1(c.frente)}</td></tr>`;
const marcado = puntosDeMarcado();
const letra = ['a', 'b', 'c', 'd', 'e', 'f'];

const PASOS = [
  ['Sacá la funda del almohadón', 'Trabajá sobre la espuma desnuda, en una mesa larga o en el piso limpio. Si el almohadón tiene costuras o bordes redondeados, dejalos en el sobrante.'],
  ['Marcá las 4 piezas', `Con regla, escuadra y fibrón, marcá los puntos de la tabla “Dónde marcar” y uní cada pieza con líneas rectas. Los triángulos son siempre de 45°: medí el cateto desde la esquina sobre los dos bordes y uní las dos marcas. Repetí las marcas del otro lado de la espuma, así el corte sale derecho.`],
  ['Cortá', 'El cuchillo eléctrico es lo que mejor anda: hoja siempre vertical, sin apurarte, siguiendo la línea de las dos caras. Un serrucho de pan largo y bien afilado también sirve. Primero separá las piezas, después cortá los triángulos.'],
  ['Presentá en seco', 'Apilá las 4 capas sin pegamento, alineadas atrás y centradas. Mirá que cada escalón quede de 12 cm al frente y a los costados. Recortá lo que sobre.'],
  ['Marcá dónde va cada capa', 'Apoyá cada capa sobre la de abajo en su lugar y repasá el contorno con fibrón. Esa línea te dice dónde poner el pegamento y dónde apoyar.'],
  ['Pegá', 'Con adhesivo de contacto para gomaespuma: una mano en las dos caras, esperá a que no pegotee al tacto y recién ahí apoyá. Agarra en el momento y no se puede corregir, así que apoyá primero el borde de atrás y bajá la capa de a poco. Hacelo en un lugar ventilado.'],
  ['Dejá secar', 'Respetá el tiempo que dice el envase antes de forrar o de que Olivia la use.'],
  ['Forrá', 'Funda de pana con un molde por cara (cada escalón tiene su pisada y su frente) más 1,5 cm de costura. El cierre va abajo, en la cara de atrás, así no lo pisa y la funda se puede lavar.'],
  ['Base antideslizante', 'Cosé o pegá la tela antideslizante en la base para que no se corra cuando Olivia sube.'],
  ['A la cama', 'Ponela al pie de la cama, con el lado recto bien pegado. Entrená a Olivia con premios en cada escalón, unos minutos por día, sin forzarla. Los primeros días acompañala.'],
];

const css = `
:root{--papel:${C.papel};--papel2:${C.papel2};--tinta:${C.tinta};--tinta2:${C.tinta2};--acento:${C.acento};--rojo:${C.rojo};--espM:${C.espM};--espL:${C.espL};--pana:${C.panaM};--sombra:${C.sombra}}
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:var(--papel);color:var(--tinta);font:16px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main{max-width:760px;margin:0 auto;padding:20px 18px 64px}
h1{font-size:clamp(34px,9vw,58px);line-height:1;letter-spacing:-.02em;margin:10px 0 12px;font-weight:850}
h2{font-size:24px;line-height:1.15;margin:52px 0 12px;font-weight:800;letter-spacing:-.01em}
h2 small{display:block;font:700 12px/1 ui-monospace,Menlo,monospace;letter-spacing:.12em;color:var(--tinta2);margin-bottom:8px;text-transform:uppercase}
h3{font-size:17px;margin:22px 0 6px}
p{margin:0 0 12px}.lead{font-size:18px;color:#3b3328}
.mono,td,th{font-family:ui-monospace,SFMono-Regular,Menlo,monospace}
.chips{display:flex;flex-wrap:wrap;gap:8px;margin:16px 0 4px;padding:0;list-style:none}
.chips li{background:var(--tinta);color:var(--papel);border-radius:999px;padding:6px 12px;font:700 13px/1 ui-monospace,Menlo,monospace}
.chips li b{color:var(--acento)}
.dibujo{background:#fffaf0;border:1.5px solid var(--tinta);border-radius:14px;padding:12px;margin:14px 0;box-shadow:4px 4px 0 var(--tinta)}
.dibujo svg{display:block;width:100%;max-width:100%;height:auto}
.idea>*,.piezas>*,.marcar>*,.res>*{min-width:0}main{overflow-wrap:anywhere}
.dibujo .pie{font-size:13px;color:var(--tinta2);margin:6px 2px 0}
.idea{display:grid;gap:12px;grid-template-columns:1fr}
@media(min-width:620px){.idea{grid-template-columns:1fr 1fr}}
.nota{border-left:4px solid var(--acento);background:#fff4d0;padding:10px 14px;border-radius:0 10px 10px 0;margin:14px 0;font-size:15px}
.nota.roja{border-color:var(--rojo);background:#fde3df}
.tabla{overflow-x:auto;margin:10px 0}
table{border-collapse:collapse;width:100%;font-size:13.5px;min-width:520px}
th,td{padding:7px 8px;border-bottom:1px solid #cfc6b3;text-align:left;white-space:nowrap}
th{font-size:11px;letter-spacing:.06em;text-transform:uppercase;color:var(--tinta2)}
td.r{color:var(--rojo);font-weight:800}
.piezas{display:grid;grid-template-columns:1fr;gap:10px}@media(min-width:560px){.piezas{grid-template-columns:1fr 1fr}}
.piezas .dibujo{margin:0;padding:8px}
.piezas .dibujo:first-child{grid-column:1/-1}
ul.check,ol.pasos{list-style:none;padding:0;margin:8px 0}
ul.check li,ol.pasos li{display:flex;gap:12px;align-items:flex-start;padding:10px 0;border-bottom:1px dashed #cfc6b3}
input[type=checkbox]{appearance:none;-webkit-appearance:none;flex:none;width:24px;height:24px;margin:1px 0 0;border:2px solid var(--tinta);border-radius:7px;background:#fffaf0;cursor:pointer;display:grid;place-content:center}
input[type=checkbox]:checked{background:var(--acento)}
input[type=checkbox]:checked::after{content:"";width:6px;height:11px;border:solid var(--tinta);border-width:0 3px 3px 0;transform:rotate(45deg) translate(-1px,-1px)}
li:has(input:checked) .t{text-decoration:line-through;text-decoration-color:var(--rojo);opacity:.7}
ol.pasos .n{flex:none;width:30px;height:30px;border-radius:50%;background:var(--tinta);color:var(--papel);display:grid;place-content:center;font:800 14px/1 ui-monospace,Menlo,monospace}
ol.pasos .t b{display:block;font-size:16.5px;margin-bottom:2px}
ol.pasos .t span{color:#3b3328;font-size:15px}
.prog{height:10px;border:1.5px solid var(--tinta);border-radius:99px;overflow:hidden;background:#fffaf0;margin:6px 0 2px}
.prog i{display:block;height:100%;width:0;background:var(--acento);transition:width .3s}
.fig{margin:22px 0}.fig figcaption b{display:block;font-size:16px}.fig figcaption span{display:block;font-size:14px;color:var(--tinta2);margin-bottom:8px}
.fig-marco{position:relative;border:1.5px solid var(--tinta);border-radius:14px;overflow:hidden;background:#fffaf0;box-shadow:4px 4px 0 var(--tinta)}
.fig-marco img{display:block;width:100%;height:auto}
.fig-marco iframe{display:block;width:100%;height:min(88vh,760px);border:0;background:var(--papel)}
.fig-vacia{padding:60px 20px;text-align:center;color:var(--tinta2)}
.fig-play{position:absolute;left:50%;bottom:14px;transform:translateX(-50%);border:2px solid var(--tinta);background:var(--acento);color:var(--tinta);font:800 15px/1 system-ui;padding:12px 18px;border-radius:999px;box-shadow:0 3px 0 var(--tinta);cursor:pointer}
.calc{background:#fffaf0;border:1.5px solid var(--tinta);border-radius:14px;padding:14px;box-shadow:4px 4px 0 var(--tinta)}
.calc label{display:flex;justify-content:space-between;align-items:center;gap:10px;margin:8px 0;font-weight:650}
.calc input[type=range]{flex:1;accent-color:var(--tinta)}
.calc output{font:800 15px ui-monospace,Menlo,monospace;min-width:64px;text-align:right}
.res{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;margin:12px 0}
.res div{background:var(--papel2);border-radius:10px;padding:8px 10px}
.res b{display:block;font:800 22px/1.1 ui-monospace,Menlo,monospace}.res span{font-size:12px;color:var(--tinta2)}
.marcar{display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));margin:10px 0}
.marcar div{background:#fffaf0;border:1.5px solid var(--tinta);border-radius:12px;padding:10px 12px;font-size:13px}
.marcar b{font-size:15px}.marcar ol{margin:6px 0 0;padding-left:26px;font-family:ui-monospace,Menlo,monospace}
footer{margin-top:56px;font-size:13px;color:var(--tinta2);border-top:1.5px solid var(--tinta);padding-top:12px}
.js-only{display:none}html.js .js-only{display:block}
`;

const js = `
document.documentElement.classList.add('js');
// progreso guardado (si el navegador lo permite)
const LS = (() => { try { localStorage.setItem('_t','1'); localStorage.removeItem('_t'); return localStorage; } catch { return null; } })();
const cajas = [...document.querySelectorAll('input[type=checkbox][data-k]')];
const pinta = () => { for (const g of ['mat','paso']) { const cs = cajas.filter(c => c.dataset.k.startsWith(g)); const b = document.querySelector('.prog[data-g='+g+'] i'); if (b) b.style.width = (100*cs.filter(c=>c.checked).length/cs.length)+'%'; } };
for (const c of cajas) { if (LS && LS.getItem('olivia:'+c.dataset.k) === '1') c.checked = true; c.addEventListener('change', () => { if (LS) LS.setItem('olivia:'+c.dataset.k, c.checked ? '1' : '0'); pinta(); }); }
pinta();
// figuras: se cargan recién al tocarlas
for (const b of document.querySelectorAll('.fig-play')) {
  b.hidden = false;
  b.addEventListener('click', () => {
    const src = document.querySelector('.fig-src[data-for='+b.dataset.fig+']');
    const bytes = Uint8Array.from(atob(src.textContent.trim()), ch => ch.charCodeAt(0));
    const f = document.createElement('iframe'); f.title = b.dataset.fig; f.srcdoc = new TextDecoder().decode(bytes);
    const marco = b.parentNode; marco.innerHTML = ''; marco.appendChild(f);
    f.addEventListener('load', () => setTimeout(() => { try { const h = f.contentDocument.documentElement.scrollHeight; if (h > 200) f.style.height = Math.min(h + 8, 900) + 'px'; } catch {} }, 600));
  });
}
// calculadora
const K = ${JSON.stringify(G.K)}, ANCHO_ALM = ${G.ANCHO_ALMOHADON};
const $ = id => document.getElementById(id), r1 = x => (Math.round(x*10)/10).toString().replace('.',',');
function calc() {
  const H = +$('cH').value, e = +$('cE').value, p = +$('cP').value;
  $('oH').value = H+' cm'; $('oE').value = e+' cm'; $('oP').value = p+' cm';
  const n = Math.max(1, Math.ceil(H/e) - 1), ult = H - n*e, fondo = n*p;
  $('rN').textContent = n; $('rA').textContent = n*e+' cm'; $('rF').textContent = fondo+' cm'; $('rW').textContent = 2*fondo+' cm'; $('rU').textContent = r1(ult)+' cm';
  let filas = '';
  for (let i = 0; i < n; i++) { const r = p*(n-i); filas += '<tr><td><b>'+(i+1)+'</b></td><td>'+i*e+'–'+(i+1)*e+'</td><td>'+2*r+' × '+r+'</td><td class="r">'+r1(K.cateto*r)+'</td><td>'+r1(K.lateral*r)+'</td><td>'+r1(K.chaflan*r)+'</td></tr>'; }
  $('cT').innerHTML = filas;
  const av = [];
  if (fondo > ANCHO_ALM) av.push('La capa de abajo tiene '+fondo+' cm de fondo y el almohadón mide '+ANCHO_ALM+': vas a tener que unir dos piezas.');
  if (ult > e*1.2) av.push('El último escalón hasta la cama queda alto.');
  if (p < 12) av.push('Con menos de 12 cm de pisada, a Olivia le va a costar apoyar las patas.');
  $('cAv').innerHTML = av.map(a => '<p class="nota roja">'+a+'</p>').join('');
}
for (const id of ['cH','cE','cP']) $(id).addEventListener('input', calc);
calc();
`;

const pagina = `<!DOCTYPE html>
<html lang="es-AR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>La escalera de Olivia · tutorial de gomaespuma</title>
<meta name="description" content="Cómo hacer una escalera de gomaespuma de 4 escalones para un perro salchicha.">
<style>${css}</style></head>
<body><main>
<p class="mono" style="font-size:12px;letter-spacing:.14em;color:var(--tinta2);margin:6px 0 0">TUTORIAL · GOMAESPUMA · PARA SALCHICHAS</p>
<h1>La escalera de Olivia</h1>
<p class="lead">Una escalera de gomaespuma para el pie de la cama, para que Olivia suba sin saltar y cuide la columna. Se hace con un solo almohadón de 48 cm de ancho, un cuchillo eléctrico y pegamento.</p>
<ul class="chips"><li><b>4</b> escalones</li><li><b>40</b> cm de alto</li><li><b>96 × 48</b> cm de base</li><li><b>12</b> cm de pisada</li><li><b>10</b> cm por escalón</li></ul>

${figura(FIGS[0])}

<h2><small>La idea</small>¿Triángulos? Casi: rectángulos con las esquinas cortadas</h2>
<p>Cada escalón es una capa de 10 cm de espuma. Cada capa es un <b>rectángulo</b> al que se le cortan las <b>dos esquinas de adelante</b> con un triángulo a 45°. Queda medio octógono: recto atrás, contra la cama, y “redondeado” adelante para que Olivia pueda subir de frente o en diagonal.</p>
<p>Las 4 capas se apilan alineadas atrás y centradas. Cada una es 12 cm más chica que la de abajo por todos lados, y eso forma los escalones.</p>
<div class="idea">
  <div class="dibujo">${capaSvg(capas[0], { escala: 3.3 })}<p class="pie">Capa 1: se cortan los 2 triángulos rayados (28 cm de cada lado).</p></div>
  <div class="dibujo">${plantaArmadaSvg()}<p class="pie">Vista de arriba, ya armada: cada anillo es un escalón de 12 cm.</p></div>
</div>
<p class="nota"><b>Regla fácil para los triángulos:</b> de arriba hacia abajo miden 7, 14, 21 y 28 cm de lado. Medís esa distancia desde la esquina sobre los dos bordes y unís las dos marcas.</p>

<h2><small>Medidas</small>Las 4 capas</h2>
<div class="tabla"><table>
<thead><tr><th>Capa</th><th>Altura</th><th>Rectángulo</th><th>Triángulo</th><th>Lateral</th><th>Cara 45°</th><th>Frente</th></tr></thead>
<tbody>${capas.map(filaCapa).join('')}</tbody></table></div>
<p style="font-size:13px;color:var(--tinta2)">Todo en cm. “Triángulo” es lo que medís desde cada esquina delantera sobre los dos bordes. Lateral, cara a 45° y frente son los lados que quedan después de cortar, para controlar.</p>
<div class="piezas">${capas.map(c => `<div class="dibujo">${capaSvg(c, { escala: c.n === 1 ? 3.3 : 4.2, conCotas: true })}</div>`).join('')}</div>

<h2><small>Materiales</small>Qué necesitás</h2>
<div class="prog" data-g="mat"><i></i></div>
<ul class="check">
${[
  ['Almohadón de gomaespuma de 48 × 10 cm', `de al menos 1,83 m de largo (o dos más cortos: la capa 1 de uno y las otras tres del otro)`],
  ['Regla larga o cinta métrica, y una escuadra', 'una caja o un cartón con esquina recta también sirve'],
  ['Fibrón', 'para marcar las dos caras de la espuma'],
  ['Cuchillo eléctrico', 'o un serrucho de pan largo y bien afilado'],
  ['Adhesivo de contacto para gomaespuma', 'en aerosol es lo más cómodo'],
  ['1,2 m de pana', 'en una tela de 1,50 m de ancho alcanza para toda la funda con costuras'],
  ['Tela antideslizante para la base', 'un rectángulo de 1 m × 50 cm, o goma antideslizante de alfombra'],
  ['Cierre de 80 cm o abrojo', 'va abajo, en la cara de atrás'],
  ['Máquina de coser, hilo y alfileres', 'si no cosés, se puede forrar pegando la tela, aunque no queda lavable'],
].map(([t, d], i) => `<li><input type="checkbox" data-k="mat${i}" aria-label="${t}"><div class="t"><b>${t}</b><br><span style="font-size:14px;color:var(--tinta2)">${d}</span></div></li>`).join('\n')}
</ul>

<h2><small>Plan de corte</small>Las 4 piezas salen de un solo almohadón</h2>
<p>Las piezas van alternadas: una con el lado recto en un borde y la siguiente en el borde de enfrente, así los cortes a 45° encastran y casi no se desperdicia espuma. Entre pieza y pieza queda 1 cm para el corte.</p>
<div class="dibujo">${corteSvg()}<p class="pie">Necesitás unos 183 cm de largo. Lo rayado es sobrante.</p></div>
${figura(FIGS[1])}
<h3>Dónde marcar</h3>
<p style="font-size:14px">Medí <b>x</b> a lo largo del almohadón, desde la punta, e <b>y</b> desde el borde A, a lo ancho. Marcá los puntos en orden y unilos con la regla.</p>
<div class="marcar">${marcado.map(m => `<div><b>Capa ${m.n}</b> · lado recto en el borde ${m.borde}<ol>${m.puntos.map(([x, y], i) => `<li>x ${x} · y ${y}</li>`).join('')}</ol></div>`).join('')}</div>

<h2><small>Paso a paso</small>Cómo se hace</h2>
<div class="prog" data-g="paso"><i></i></div>
<ol class="pasos">
${PASOS.map(([t, d], i) => `<li><span class="n">${i + 1}</span><div class="t"><b>${t}</b><span>${d}</span></div><input type="checkbox" data-k="paso${i}" aria-label="Paso ${i + 1} hecho" style="margin-left:auto"></li>`).join('\n')}
</ol>

<h2><small>Calculadora</small>¿Y si la cama es más alta?</h2>
<p>Mové la altura de la cama y la pisada: te dice cuántos escalones salen y las medidas de cada capa.</p>
<div class="calc js-only">
  <label>Altura de la cama (arriba del colchón) <input id="cH" type="range" min="25" max="90" value="50"><output id="oH"></output></label>
  <label>Espesor de cada capa <input id="cE" type="range" min="5" max="15" value="10"><output id="oE"></output></label>
  <label>Pisada de cada escalón <input id="cP" type="range" min="8" max="25" value="12"><output id="oP"></output></label>
  <div class="res">
    <div><b id="rN"></b><span>escalones</span></div><div><b id="rA"></b><span>alto de la escalera</span></div>
    <div><b id="rU"></b><span>último escalón hasta la cama</span></div><div><b id="rF"></b><span>fondo</span></div><div><b id="rW"></b><span>ancho</span></div>
  </div>
  <div id="cAv"></div>
  <div class="tabla"><table><thead><tr><th>Capa</th><th>Altura</th><th>Rectángulo</th><th>Triángulo</th><th>Lateral</th><th>Cara 45°</th></tr></thead><tbody id="cT"></tbody></table></div>
</div>
<noscript><p class="nota">Abrí este archivo en el navegador para usar la calculadora. La cuenta es así: escalones = altura de la cama ÷ 10, menos 1. Cada capa mide (pisada × escalones que tiene encima, más uno) de fondo y el doble de ancho.</p></noscript>

<h2><small>Para salchichas</small>Consejos</h2>
<ul class="check">
<li><span class="t">Los salchichas tienen la espalda larga y las patas cortas: saltar de la cama les castiga la columna. Por eso los escalones son bajos, de 10 cm.</span></li>
<li><span class="t">La base antideslizante es clave: si la escalera se corre cuando Olivia apoya, se asusta y deja de usarla.</span></li>
<li><span class="t">El lado recto tiene que quedar bien pegado a la cama, sin hueco donde pueda meter una pata.</span></li>
<li><span class="t">Entrenala con premios, de a un escalón, y festejá cada vez que la use. Si sigue saltando, poné la escalera justo donde salta siempre.</span></li>
<li><span class="t">Lavá la funda cada tanto: por eso el cierre.</span></li>
</ul>

<footer>Hecho para Olivia · Medidas en centímetros. El video del paso a paso va aparte, en el mismo chat.</footer>
</main>
<script>${js}</script>
</body></html>`;

writeFileSync(join(ent, 'rampa-perro-tutorial.html'), pagina);

// Versión web (GitHub Pages): igual, con el video embebido al principio.
const docs = join(RAIZ, 'docs'); mkdirSync(docs, { recursive: true });
const conVideo = pagina
  .replace('<footer>Hecho para Olivia · Medidas en centímetros. El video del paso a paso va aparte, en el mismo chat.</footer>', '<footer>Hecho para Olivia · Medidas en centímetros.</footer>')
  .replace('<ul class="chips">', '<video class="video" src="rampa-perro-tutorial.mp4" controls playsinline preload="metadata" poster="poster.jpg"></video>\n<ul class="chips">')
  .replace('</style>', '.video{display:block;width:100%;max-width:420px;margin:16px auto;border:1.5px solid var(--tinta);border-radius:14px;box-shadow:4px 4px 0 var(--tinta);background:#000}</style>');
writeFileSync(join(docs, 'index.html'), conVideo);
for (const f of ['rampa-perro-tutorial.mp4', 'plano-de-corte.png']) if (existsSync(join(ent, f))) writeFileSync(join(docs, f), readFileSync(join(ent, f)));

// Lámina vertical para la galería del celular (se captura a PNG con Chrome).
const lamina = `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><style>
${css}
body{width:1080px;height:1920px;overflow:hidden}main{max-width:none;padding:40px 60px}
h1{font-size:76px;margin:0 0 4px}.lead{font-size:28px;margin-bottom:18px}
.chips li{font-size:24px;padding:10px 18px}
.l2{display:grid;grid-template-columns:1fr 1fr;gap:16px}.dibujo{margin:16px 0;padding:10px}
h2{font-size:38px;margin:22px 0 6px}
table{font-size:24px;min-width:0}th{font-size:17px}th,td{padding:8px 10px}
.marcar{grid-template-columns:repeat(4,1fr);gap:10px}.marcar div{font-size:18px;padding:10px}.marcar b{font-size:21px}
</style></head><body><main>
<h1>La escalera de Olivia</h1>
<p class="lead">4 capas de gomaespuma de 10 cm · contra el pie de la cama · pisada de 12 cm</p>
<ul class="chips" style="margin:8px 0 0"><li><b>40</b> cm alto</li><li><b>96 × 48</b> cm base</li><li>triángulos <b>7 · 14 · 21 · 28</b></li></ul>
<div class="l2"><div class="dibujo">${capaSvg(capas[0], { escala: 3.3 })}</div><div class="dibujo">${plantaArmadaSvg()}</div></div>
<div class="tabla"><table><thead><tr><th>Capa</th><th>Altura</th><th>Rectángulo</th><th>Triángulo</th><th>Lateral</th><th>Cara 45°</th><th>Frente</th></tr></thead><tbody>${capas.map(filaCapa).join('')}</tbody></table></div>
<h2>Plan de corte · almohadón de 48 cm</h2>
<div class="dibujo">${corteSvg()}</div>
<div class="marcar">${marcado.map(m => `<div><b>Capa ${m.n}</b> · borde ${m.borde}<ol>${m.puntos.map(([x, y]) => `<li>${x} · ${y}</li>`).join('')}</ol></div>`).join('')}</div>
<p style="font-size:20px;color:var(--tinta2);margin-top:10px">Puntos en orden: x a lo largo desde la punta · y desde el borde A · todo en cm · 1 cm de margen entre piezas</p>
<h2>Paso a paso</h2>
<ol class="pasos" style="columns:2;column-gap:28px;display:block">${PASOS.map(([t], i) => `<li style="break-inside:avoid;border:0;padding:3px 0"><span class="n" style="width:36px;height:36px;font-size:17px">${i + 1}</span><div class="t"><b style="font-size:22px">${t}</b></div></li>`).join('')}</ol>
</main></body></html>`;
writeFileSync(join(RAIZ, 'pagina', 'plano.html'), lamina);
console.log('ok', (pagina.length / 1024).toFixed(0) + ' KB', FIGS.map(f => `${f.id}:${f.html ? 'html' : '-'}/${f.img ? 'img' : '-'}`).join(' '));
