# Registro de traspaso: de la cuenta A a la cuenta C

Última actualización: 2 de diciembre de 2026, 20:00 (hora de Bolivia).

Este archivo es el punto de partida para seguir el trabajo desde otra cuenta de Claude. Léelo completo antes de tocar nada. Después lee `docs/TRASPASO.md` (historia anterior), `docs/AVANCE.md` (avance por partes) y `docs/DESPLIEGUE.md` (guía de publicación).

## 1. Reglas de Keyra (obligatorias)

- Responder en **español sencillo**.
- **Primero `cd C:\Users\LENOVO\Desktop\BAB`.** Ojo: `C:\Users\LENOVO` es OTRO repositorio git (web-tienda); no hacer commits ahí.
- **Todo el trabajo va en la rama `rama_Keyra`.** Nunca commits directos en `main`.
- Commits con el **nombre de Keyra** (la identidad git de la laptop ya es `keyrafelipez3-droid`), formato `tipo(modulo): descripción`, **sin líneas de Claude** (nada de `Co-Authored-By: Claude`).
- **Keyra hace el push** y abre el PR (el modo automático suele bloquear el push). Darle el comando listo para copiar.
- Código **sin comentarios**, ordenado. Las explicaciones van en `docs/`.
- **Nunca correr `npm run test:e2e` contra Atlas** (crea datos en la base real). Solo contra la API en memoria.
- No leer, escribir ni pegar contraseñas o claves. Las variables secretas las pega Keyra.
- Antes de cambiar algo en Atlas, Render, Vercel o GitHub, confirmarlo con Keyra.

## 2. Repositorio y ramas

- GitHub: `https://github.com/sebas1654/Proyecto_Web` (privado, dueño Sebas; Keyra es colaboradora).
- Ramas: `main`, `rama_Keyra` (Keyra), `rama_Sebas`, `rama_Sidny`.
- **PR #1** (`rama_Keyra` → `main`) ya se fusionó: `main` tiene todo hasta la calculadora de costo por plato (`e7ff1cd`).
- En `rama_Keyra` y todavía **no en `main`** (falta otro PR): perfil de EAS para el APK, HU-26 en la documentación, recorrido 3D del viaje de un alimento y el pulido del diorama 3D de la página de presentación.
- Comando para que Keyra suba su rama: `git push origin rama_Keyra`.

## 3. Estado de cada app

| App | Estado |
|---|---|
| `apps/api` (NestJS + Fastify + MongoDB) | 19 tablas con reglas, JWT, roles, bitácora, transacciones, informes y portales. Compila. **98 de 98** pruebas automáticas (en memoria). |
| `apps/web` (Next.js 15) | Todas las pantallas por módulo, historia del lote, **detalle de donación** (`/donaciones/[id]`) y **detalle de solicitud** (`/solicitudes/[id]`), comprobante, informes, gráficas, tema «Jucumari», página pública de presentación con recorrido 3D y calculadora. Compila y `next build` pasa. |
| `apps/mobile` (Expo SDK 58) | Login, recepción con foto, nueva donación, stock, lotes con historia, movimientos, solicitudes (aprobar, rechazar, entregar), entregas y "Pedir alimentos" para organizaciones. **Probada en el teléfono de Keyra el 2/12: funciona.** |

## 4. Lo hecho el 2 de diciembre

1. Revisión completa de código y base de datos (solo lectura): todo compila, 98/98 pruebas, integridad de Atlas correcta (cada lote cuadra con sus movimientos, sin referencias rotas).
2. Web: páginas de detalle de donación y de solicitud, con botón "Ver" en cada lista. Probadas con coordinador y organización, en escritorio y celular.
3. Móvil: trabajo nuevo guardado en git, IP corregida en `apps/mobile/.env` (`192.168.0.102`), perfil `apps/mobile/eas.json` para el APK y `android.package` = `bo.org.bab.recepcion`.
4. Documentos: `AVANCE.md` actualizado (98/98, pantallas nuevas, pendientes de Atlas).
5. Atlas:
   - Copia de seguridad completa en `C:\Users\LENOVO\Desktop\BAB-respaldo-atlas-2026-12-02` (19 colecciones en JSON con sus índices). **Tiene las contraseñas cifradas de los usuarios: no subirla a GitHub.**
   - Network Access: se agregó `0.0.0.0/0` ("Render (API del BAB)") para que Render pueda conectarse.
   - Usuario nuevo **`bab_api`** con permiso **`readWrite` solo sobre la base `bab`**. Es el que debe usar la API publicada. Keyra tiene su contraseña y la va a cambiar.
   - El usuario viejo `fakiara4100_db_user` (atlasAdmin) lo usa la API local; no ponerlo en Render.
6. Cuentas creadas por Keyra en su perfil de Chrome **keyra**: Render ("My Workspace"), Vercel y Cloudinary (cloud name **`swyberc0`**).
7. El hilo de diseño hizo el tema «Jucumari», la página de presentación, la calculadora y el recorrido 3D (el pulido 3D sigue en curso).

## 5. Datos de Atlas (sin secretos)

- Proyecto `Project 0`, clúster **Cluster0** (M0 gratis, MongoDB 8.0, AWS), host `cluster0.ipxviny.mongodb.net`, base **`bab`**.
- Contenido al 2/12: 5 usuarios (uno por rol), 11 productos, 12 lotes, 22 movimientos, 8 donaciones, 3 solicitudes, 2 entregas, 3 aportes, 1 compra; saldo Bs 6.590. Son datos de demostración realistas cargados el 1/12 (campaña Navidad Solidaria): **no borrarlos**.
- El plan gratuito no tiene respaldos automáticos: repetir la copia antes de la presentación.

## 6. Publicación (pendiente)

### Bloqueo actual
- El repositorio es de Sebas: **Render y Vercel no lo ven hasta que Sebas apruebe** sus apps de GitHub en `Proyecto_Web`.
- El Render de Keyra quedó conectado por error a la cuenta de GitHub **@S0laReX (de Sebas)**. Cuando Sebas apruebe: Render → Account Settings → Git Providers → desconectar S0laReX y conectar **keyrafelipez3-droid** (confirmar con Keyra antes).
- La extensión Claude in Chrome está en **dos perfiles**. Usar siempre el perfil **keyra** (Render "My Workspace"), no el perfil "F" ("Kiara's workspace", que tiene la sesión de Atlas).

### API en Render (Blueprint con `render.yaml`)
1. New → Blueprint → `Proyecto_Web`, rama **`rama_Keyra`** (o `main` cuando esté fusionado).
2. `render.yaml` ya define: carpeta `apps/api`, Node 20, `npm ci --include=dev && npm run build`, `npm start`, salud en `/api/salud`, `JWT_SECRET` generado por Render.
3. Variables que pega Keyra:
   - `MONGODB_URI` = `mongodb+srv://bab_api:<contraseña>@cluster0.ipxviny.mongodb.net/bab?retryWrites=true&w=majority`
   - `CORS_ORIGINS` = la dirección de la web en Vercel (al principio `http://localhost:3000`)
   - `CLOUDINARY_CLOUD_NAME` = `swyberc0`
   - `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` = de Cloudinary → Go to API Keys
4. Probar `https://<api>.onrender.com/api/salud` → `"estado":"ok"`.

### Web en Vercel
1. Add New → Project → `Proyecto_Web`, **Root Directory `apps/web`**, rama `rama_Keyra` o `main`.
2. Variable `NEXT_PUBLIC_API_URL` = `https://<api>.onrender.com/api`.
3. Después, en Render, poner la dirección de Vercel en `CORS_ORIGINS`.

### Móvil
1. Cambiar `EXPO_PUBLIC_API_URL` en `apps/mobile/eas.json` (hoy dice `https://bab-api.onrender.com/api`, provisorio) por la dirección real de Render, y en `apps/mobile/.env` para Expo Go.
2. APK: `cd apps/mobile` y `npx eas-cli@latest build -p android --profile preview` (Keyra necesita cuenta gratis de Expo y hace el login ella).

## 7. Lista de pendientes en orden

1. Aprobación de Sebas en GitHub para Render y Vercel.
2. Reconectar el GitHub de Render a la cuenta de Keyra.
3. Publicar la API en Render y comprobar `/api/salud`.
4. Publicar la web en Vercel y actualizar `CORS_ORIGINS`.
5. Apuntar el móvil a la API publicada y generar el APK.
6. Probar subida de fotos con Cloudinary en la versión publicada.
7. PR de `rama_Keyra` a `main` con lo que falta (Keyra lo abre).
8. Antes de usar con datos reales: cambiar las contraseñas de los usuarios de prueba y la de `bab_api`.
9. Rediseño: terminar el pulido del recorrido 3D (lo lleva el hilo de diseño).

## 8. Cómo levantar todo en la laptop

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\api
npm run build
npm start                 # API con Atlas: http://localhost:3001/api · Swagger /docs
```

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\web
npm run dev               # http://localhost:3000
```

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\mobile
npx expo start --lan      # en Expo Go: exp://192.168.0.102:8081 (mismo Wi-Fi)
```

Pruebas sin tocar Atlas (en otra ventana, puerto 3002):

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\api
$env:PORT='3002'; npm run start:memoria
```

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\api
$env:API_URL='http://localhost:3002/api'; npm run test:e2e    # 98 de 98
```

Usuarios de prueba: ver `README.md`. El login se bloquea un minuto después de 10 intentos.

## 9. Mensaje para pegar en la cuenta C

```
Trabaja en la carpeta C:\Users\LENOVO\Desktop\BAB de mi laptop (haz cd ahí primero) y en la rama rama_Keyra. Lee primero docs/REGISTRO_TRASPASO.md completo y respeta sus reglas: español sencillo, todo en rama_Keyra, commits con mi nombre sin líneas de Claude, yo hago el push, nunca pruebas contra Atlas, no escribas contraseñas. Sigue con la lista de pendientes de la sección 7: publicar la API en Render y la web en Vercel desde mi perfil de Chrome "keyra", y luego el APK del móvil.
```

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

## Corte del 3 de diciembre de 2026 (presentación de avance, 15:14)

- El repositorio ahora es de Keyra: `https://github.com/keyrafelipez3-droid/Proyecto_Web`. El remote `origin` ya apunta ahí.
- Web: el diorama 3D de `/bienvenida` quedó más suave: la base es una isla con esquinas redondas, los árboles y arbustos son redondeados (sin caras planas), hay sombras de contacto suaves bajo edificios, mesas, personas y vehículos, y la luz es más cálida.
- Móvil: pantalla nueva "El viaje de un alimento" (`apps/mobile/src/viaje/ViajeScreen.tsx`). Usa la misma escena 3D de la web dentro de un WebView, con tarjeta por parada y botones Anterior / Siguiente. Se abre desde el login (sin sesión) y desde el inicio. Si el teléfono no tiene 3D, muestra los 5 pasos en tarjetas. Funciona sin internet: la escena va empaquetada.
- Si cambias `apps/web/components/viaje/escena.ts`, regenera la escena del móvil: `cd apps/mobile` y `npm run viaje`.
- Ramas por integrante (reparto propuesto, por app): Keyra = web y diseño (`rama_Keyra`, tiene todo), Sidny = app móvil (`rama_Sidny`), Sebas = API y base de datos (`rama_Sebas`). Las ramas de Sidny y Sebas se pusieron al día con `main` y llevan su parte.
- Presentación al estilo "Awwwards" sin cambiar el stack (Next.js + motion + lucide, sin Tailwind ni fotos de Unsplash): barra de vidrio flotante que se compacta con barra de avance de lectura, botón "Donar ahora" con destello, título revelado palabra por palabra, parallax con el mouse en la ilustración y línea de progreso en el recorrido 3D. Las cifras que cuentan desde 0, la calculadora con números suaves (Bs 15 por plato) y los botones magnéticos ya estaban.
- Móvil: animaciones de entrada en el login y el inicio, cifras del inicio que cuentan desde 0 y pulso suave en el botón del viaje (`apps/mobile/src/componentes/Movimiento.tsx`, respeta "reducir movimiento").

## Publicado el 3 de diciembre de 2026

- API en Render (plan gratis, Blueprint `bab`, rama `main`): `https://bab-api-gb1o.onrender.com/api` · salud en `/api/salud`. Usa el usuario `bab_api` de Atlas. Si pasa 15 minutos sin uso se duerme y la primera visita tarda unos 50 segundos.
- Web en Vercel (proyecto `bab-web`, carpeta `apps/web`, rama de producción **`rama_Keyra`**): `https://bab-web-five.vercel.app` (página pública en `/bienvenida`).
- `CORS_ORIGINS` en Render = `https://bab-web-five.vercel.app,http://localhost:3000,http://localhost:8081`.
- GitHub: las apps de Render y Vercel están instaladas en la cuenta de Keyra solo para `Proyecto_Web`.
- `apps/mobile/eas.json` ya apunta a la API publicada para el APK. `apps/mobile/.env` sigue con la IP local para Expo Go.
- Pendiente: pegar `CLOUDINARY_API_KEY` y `CLOUDINARY_API_SECRET` en Render (sin ellas las fotos se guardan en el disco de Render y se pierden al reiniciar), generar el APK y cambiar las contraseñas que se escribieron en el chat (`bab_api` y Cloudinary).
