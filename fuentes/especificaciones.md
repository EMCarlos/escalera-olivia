# Especificaciones — Escalera de gomaespuma para Olivia (salchicha)

## Fuentes
- Fotos de referencia (Mercado Libre): semicírculo facetado de 96 × 48 cm, 40 cm de alto, con base de 10 cm.
- Audio 1: "cortarlos y poner cada escaloncito; la parte que va contra la cama tiene que quedar recta y el semicírculo del otro lado para que Olivia vaya subiendo. Va en la cama, donde están los pies. Cortar los triángulos y después forrarlos."
- Audio 2: "el ancho del escalón (del almohadón) no es de 10, es de 12. 4 escalones que sumen 48."
- Video: "estos son los almohadones que vamos a usar: 10 de altura y 48 de ancho. Ir recortándolos y apilándolos para que formen la escalera. Yo pensé que eran triángulos y no entiendo bien cómo hacerlo."
  Fotogramas: almohadones blancos largos (tipo colchoneta, con funda), apilados en el piso.

## Lugar
El lugar que se ve en el video NO es el definitivo: el lugar final es más chico y todavía no hay medidas exactas. Ya saben que la escalera de 4 escalones (96 × 48 cm) entra: el tutorial no pide medir el lugar.

## Material
Almohadones de gomaespuma de **10 cm de alto × 48 cm de ancho** (largo estimado de unos 1,8–1,9 m).

## Diseño
- 4 capas apiladas de 10 cm → **40 cm** de alto.
- Cada capa es medio octógono: **un rectángulo al que se le cortan las 2 esquinas delanteras en triángulo** (rectángulo isósceles, 45°). Esos son "los triángulos".
- El lado recto va contra la cama, al pie, y el frente facetado mira hacia afuera.
- Pisada de **12 cm** al frente y a los costados: 4 × 12 = **48 cm** de fondo.

| Capa | Altura | Rectángulo (ancho × fondo) | Triángulo a cortar (catetos) | Lateral recto | Cara a 45° | Frente |
|---|---|---|---|---|---|---|
| 1 (piso) | 0–10 | 96 × 48 | 28 cm | 20 cm | 40 cm | 40 cm |
| 2 | 10–20 | 72 × 36 | 21 cm | 15 cm | 30 cm | 30 cm |
| 3 | 20–30 | 48 × 24 | 14 cm | 10 cm | 20 cm | 20 cm |
| 4 (arriba) | 30–40 | 24 × 12 | 7 cm | 5 cm | 10 cm | 10 cm |

Regla fácil: el cateto del triángulo es 7 cm × el número de capas que quedan por debajo + 1 (de arriba hacia abajo: 7, 14, 21, 28).
Valores exactos: cateto = 0,586·r; lateral = 0,414·r; cara a 45° = frente = 0,828·r (r = fondo de la capa).

Todas las capas van alineadas atrás (contra la cama) y centradas a lo ancho.

## Plan de corte en un almohadón de 48 cm de ancho (piezas alternadas para encastrar los chaflanes; 1 cm de margen entre piezas)
x se mide a lo largo del almohadón; el borde A es un lado largo y el B el opuesto. La fuente de verdad es `shared/geometry.mjs` (export `corte`).
- Capa 1: lado recto sobre el borde A, x = 0 → 96.
- Capa 2: lado recto sobre el borde B, x = 84,2 → 156,2 (su chaflán encastra con el de la capa 1).
- Capa 3: lado recto sobre el borde A, x = 134,4 → 182,4.
- Capa 4: lado recto sobre el borde B, x = 157,2 → 181,2.
- **Largo necesario: unos 183 cm.** Si el almohadón es más corto, la capa 1 sale de uno y las demás de otro.

## Terminación
Funda de pana con cierre atrás y base antideslizante. Pegar las capas con adhesivo de contacto para gomaespuma.

## Paleta compartida (HTML, figuras y video)
- Papel: `#f2efe7` · Papel más oscuro/tarjetas: `#e8e2d3` · Tinta: `#231e16`
- Gomaespuma (espuma amarilla clara): luz `#fbf0c4`, medio `#f1dc8e`, sombra `#d9bd62`
- Pana gris oscuro (funda): luz `#6b6f78`, medio `#4f535c`, sombra `#383b42`
- Acento (lo que hay que mirar, cortes, triángulos): `#f4b829` · Corte/peligro: `#e2483d`
- Sombra proyectada: azul `#41538f`
- Olivia (salchicha negra y fuego): `#2a2420` + fuego `#b5652b`
- Tipografía: system-ui para texto; ui-monospace para medidas/cotas.
