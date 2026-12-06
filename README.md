# La escalera de Olivia

Tutorial para hacer una escalera de gomaespuma de 4 escalones (96 × 48 cm, 40 cm de alto, pisada de 12 cm) para una perra salchicha, cortada de un solo almohadón de 48 × 10 cm.

- **Tutorial web:** `docs/index.html` (GitHub Pages), con el video, las figuras interactivas, la calculadora y el paso a paso.
- **Para WhatsApp:** `entregar/` tiene el video (720×1280), la lámina `plano-de-corte.png` y el HTML autocontenido.
- **Geometría:** `shared/geometry.mjs` es la única fuente de las medidas; la usan la página, las figuras y el video.

## Regenerar
```bash
node pagina/build.mjs          # HTML de entregar/ y docs/
cd figuras/corte && node build.mjs --light   # figura del plan de corte
cd video && npm run render     # video (HyperFrames)
```
