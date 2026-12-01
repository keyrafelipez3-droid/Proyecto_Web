# Traspaso — para continuar el trabajo desde otra cuenta

Última actualización: 30 de noviembre de 2026, 23:15 (hora de Bolivia).

## Dónde está todo

- Carpeta del proyecto: `C:\Users\LENOVO\Desktop\BAB` (repositorio git propio, rama `main`).
- Repositorio en GitHub (privado, compartido con sus colegas): `https://github.com/sebas1654/Proyecto_Web`, remoto `origin`, rama `main`. Kiara es colaboradora con permiso de escritura.
- **Commits locales sin subir**: `git log origin/main..main` los muestra. Subirlos solo cuando Kiara lo apruebe (`git push origin main`).
- Ojo: `C:\Users\LENOVO` es OTRO repositorio git (web-tienda). No hacer commits ahí.
- Documentos: `docs/AVANCE.md` (avance 92,5 %), `docs/CUMPLIMIENTO-Y-ROLES.md` (roles, normas, revisión), `docs/MANUAL.md`, `docs/DESPLIEGUE.md`, `docs/SUBIR-AL-REPOSITORIO.md`.
- Logos: `diseno/logos/` (el elegido es `jucumari.svg` y `jucumari-icono.svg`).

## Cómo arrancar

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\api
npm run build
npm start                 # API conectada a Atlas: http://localhost:3001/api · Swagger /docs
```

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\web
npm run dev               # http://localhost:3000
```

- **Antes de `test:e2e`, comprobar que el puerto 3001 lo ocupa la API en memoria y NO la conectada a Atlas** (el 30/11 una prueba se corrió por error contra Atlas; esos datos ya se borraron).
- Para pruebas sin tocar la base real: `npm run start:memoria` (MongoDB en memoria con seed) y luego `npm run test:e2e` → **98 de 98** deben pasar. Para no chocar con la API de Atlas en el puerto 3001, se puede levantar en otro puerto: `PORT=3002 npm run start:memoria` y `API_URL=http://localhost:3002/api npm run test:e2e`. **No correr `test:e2e` contra Atlas**: crea datos de prueba en la base real.
- El login tiene límite de 10 intentos por minuto: si una prueba da 429, esperar un minuto.
- App móvil: `cd apps/mobile`, `npx expo start` (falta probar en un teléfono real).

## Configuración (sin secretos)

- MongoDB Atlas: proyecto de Kiara, clúster **Cluster0** (M0, São Paulo), host `cluster0.ipxviny.mongodb.net`, usuario `fakiara4100_db_user`, base `bab`. Datos iniciales ya cargados (`npm run seed`).
- La cadena completa está en `apps/api/.env` (no está en git). La contraseña la maneja Kiara: no leerla ni escribirla.
- Cloudinary: **pendiente**. Sin sus claves, los archivos se guardan en `apps/api/uploads/`.
- Usuarios de prueba: ver `README.md`. Recomendado que Kiara cambie la clave de `admin@bab.bo`.

## Reglas que pidió Kiara

- Responder en español, en lenguaje sencillo.
- Código **sin comentarios**, ordenado y coherente (las explicaciones van en `docs/`).
- Colores oficiales del BAB: rojo `#C02126`, verde `#379542`, naranja `#F39900`; fuentes Onest y DM Serif Display.
- Pedir permiso antes de hacer push. Commits con formato `tipo(modulo): descripción`.

## Plan de diseño (en orden, aprobado por Kiara)

| # | Mejora | Estado |
|---|---|---|
| 1 | Íconos en el menú, botones y tarjetas (web) | hecho |
| 2 | Página de detalle por registro, sobre todo la historia del lote (donación → movimientos → entregas) | hecho para lotes (`/lotes/[id]`); falta detalle de donación y de solicitud |
| 3 | Tablero con alertas (lotes por vencer, solicitudes urgentes) y avance de campañas | hecho |
| 4 | Formularios por pasos en recepción y entrega, con resumen antes de guardar | hecho |
| 5 | Tablas como tarjetas en el celular (web) | hecho |
| 6 | App móvil: íconos, barra inferior y aviso animado al guardar | hecho (falta probar en un teléfono real) |

Al terminar cada mejora: compilar (`npx tsc --noEmit` en web, `npm run build` en api), probar en el navegador, actualizar esta tabla y hacer commit.

## Revisión del 30/11 (noche)

- Gráficas del tablero e informes con datos reales de la base (`components/graficos/GraficoBarras.tsx`): ejes, valores y detalle al pasar el mouse. Una gráfica por medida (kg y personas por separado).
- Todas las pantallas centradas (ancho máximo 1200 px) y revisadas en celular (390 px) y escritorio (1366 px), incluido el comprobante.
- Fechas en hora de Bolivia (`apps/api/src/common/fechas.ts`): lo registrado después de las 20:00 ya no cae en el día o mes siguiente en informes, tendencia, códigos de lote/entrega y CSV.
- Reglas nuevas en la API: una donación recibida no se edita ni se desactiva; recibir productos exige el peso; un aporte no se puede bajar ni desactivar si el saldo quedaría negativo; aportes y rechazos deben ser mayores a cero; los convenios pasan solos a "vencido"; no se desactiva un lote, producto o ubicación con stock, una categoría con productos activos ni una organización con solicitudes en curso; la fecha "se necesita para" de una solicitud no puede ser pasada.

## Estado al 30/11, 23:15 — para la cuenta E

**Lo último que pidió Kiara:** "que se vea más futurista pero conservando el color rojo".

Hecho (sin commit hasta este registro, ahora guardado en git local, sin subir):
- Tema oscuro futurista en `apps/web/app/tema-futurista.css`, importado después de `globals.css` en `apps/web/app/layout.tsx`. Fondo casi negro con cuadrícula sutil y brillo rojo, paneles de vidrio, botones rojos con brillo, menú lateral oscuro con el ítem activo en rojo, títulos con degradado, gráficas con brillo, formularios oscuros con foco rojo.
- Fuente de títulos cambiada de DM Serif Display a **Space Grotesk** (más moderna). El texto sigue en Onest. Si Kiara prefiere volver a la anterior, se cambia en `layout.tsx`.
- El comprobante de entrega y la impresión siguen claros (papel blanco).
- Revisado en capturas: tablero, donaciones, informes (escritorio 1366 px y celular 390 px).

Falta del rediseño:
1. Revisar en capturas el login, el registro, el aviso de privacidad, un formulario abierto (modal), la historia de un lote, el comprobante y los portales de donante y organización. Ajustar lo que se vea mal con el tema oscuro (textos oscuros sobre fondo oscuro, fondos blancos sueltos).
2. Mandarle capturas a Kiara y esperar su visto bueno.
3. Pedir permiso y subir los commits a GitHub.

Otros pendientes del proyecto: cuenta de Cloudinary (Kiara pega las 3 claves en `apps/api/.env`), probar la app móvil en un teléfono real (ya existe `apps/mobile/.env` con la IP de la laptop `192.168.0.102`), publicar en Render y Vercel (`docs/DESPLIEGUE.md`).

Cómo ver la web con datos de prueba sin tocar Atlas: levantar la API en memoria en el puerto 3002 (`PORT=3002 CORS_ORIGINS=http://localhost:3005 npm run start:memoria`), llenarla con `API_URL=http://localhost:3002/api npm run test:e2e`, y correr una copia de la web con `NEXT_PUBLIC_API_URL=http://localhost:3002/api` en otro puerto. La web normal (puerto 3000) usa la API de Atlas (3001).

### Mensaje para pegar en la cuenta E

```
Trabaja en la carpeta Desktop\BAB de mi laptop. Primero lee docs/TRASPASO.md (sobre todo "Estado al 30/11, 23:15"), docs/AVANCE.md y docs/CUMPLIMIENTO-Y-ROLES.md. El repositorio es github.com/sebas1654/Proyecto_Web (rama main); hay commits locales sin subir. Continúa el rediseño futurista de la web (tema oscuro con el rojo del BAB): revisa las pantallas que faltan en celular y escritorio, corrige lo que se vea mal y mándame capturas. Nunca corras pruebas contra Atlas, no leas ni escribas contraseñas, responde en español sencillo, deja el código sin comentarios y pídeme permiso antes de subir cambios (push).
```

## Pendiente con Kiara

- Hecho el 30/11: se borraron de Atlas los 33 documentos de prueba creados por error (desde las 21:38 hora Bolivia, 01:38 UTC del 1/12). Atlas quedó solo con los datos iniciales. La bitácora no se tocó.
