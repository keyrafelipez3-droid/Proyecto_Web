# Traspaso — para continuar el trabajo desde otra cuenta

Última actualización: 30 de noviembre de 2026.

## Dónde está todo

- Carpeta del proyecto: `C:\Users\LENOVO\Desktop\BAB` (repositorio git propio, rama `main`, sin remoto todavía).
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

## Pendiente con Kiara

- Hecho el 30/11: se borraron de Atlas los 33 documentos de prueba creados por error (desde las 21:38 hora Bolivia, 01:38 UTC del 1/12). Atlas quedó solo con los datos iniciales. La bitácora no se tocó.
