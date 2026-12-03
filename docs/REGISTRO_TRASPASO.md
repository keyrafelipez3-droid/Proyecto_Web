
## Rediseño de la página de presentación (/bienvenida), al 2/12/2026, 20:05

Todo está en la rama `rama_Keyra`, commits con el nombre de Keyra y sin líneas de Claude. Nada se sube a `main`; Keyra hace el push (`git push origin rama_Keyra`).

### Hecho

| Commit | Qué |
|---|---|
| `4019682` | Recorrido 3D "El viaje de un alimento" (5 paradas, botones por parada, "Saltar el recorrido"). Si el equipo es lento, ahorra datos o pide "reducir movimiento", muestra los 3 pasos de antes. |
| `5fce443` | Escena 3D rehecha como diorama pulido (bordes redondeados, luz suave con RoomEnvironment, sombras suaves VSM, tono ACES): almacén con estantes y semáforo, balanza "12,5 kg", montacargas, tarimas, camión de caja, furgón naranja, comedor con techo a dos aguas, mesas con gente sentada, cocina, guirnalda de luces, pinos y arbustos. Portada con ilustración andina nueva (montañas, sol, camino, almacén de techo rojo, camión animado, grano). Cifras en tarjetas con ícono y animación, calculadora con botones y deslizador nuevos y tarjeta de resultado, tarjetas de "Súmate a la red" con hover, pie de página en 3 columnas. |

Archivos: `apps/web/components/viaje/escena.ts` (escena three.js), `apps/web/components/viaje/Viaje.tsx` (sección con scroll), `apps/web/components/IlustracionAndina.tsx` (portada), `apps/web/app/bienvenida/page.tsx` y `bienvenida.css`.

Librerías: `three` y `@types/three` (solo se descargan al llegar al recorrido). Ya estaban `motion` y `lucide-react`. Skills del proyecto: `.claude/skills/frontend-design` e `impeccable`. No se descargaron modelos 3D ni imágenes de internet: todo está hecho con figuras de three.js y SVG.

Referencias que dio Keyra (en la biblioteca del proyecto): un diorama isométrico de almacén + comedor (dirección del 3D), una ilustración de montañas andinas con almacén rojo y camión (dirección de la portada) y una foto de voluntarios armando cajas.

### Cómo probar

API en 3001 y web en 3000, abrir http://localhost:3000/bienvenida y bajar después de las cifras. En el código, `CAMARA` (en `escena.ts`) tiene el encuadre de cada parada y `posPaquete` el camino de la caja.

### Falta

1. Revisar en celular el diorama nuevo y la portada (la versión anterior sí se probó en 375 px).
2. Ver el diorama con Keyra: quizá acercar más la parada 3 (estantes) y que la caja propia se distinga más.
3. Opcional: oclusión ambiental (GTAOPass de three) solo en escritorio, si el equipo lo aguanta.
4. `npm run build` de la web antes de publicar (hasta ahora solo `tsc --noEmit`, que pasa).
