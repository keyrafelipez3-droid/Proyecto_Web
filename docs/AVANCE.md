# Informe de avance — Sistema de trazabilidad del Banco de Alimentos de Bolivia

**Materia:** Programación Web III  
**Fecha del corte:** 7 de diciembre de 2026 (entrega final)  
**Avance:** **100 %** de lo comprometido en el perfil del proyecto (detalle al final)

El sistema tiene tres aplicaciones en un solo repositorio:

| App | Tecnología | Para qué |
|---|---|---|
| `apps/api` | NestJS 11 + Fastify + MongoDB (Mongoose) + JWT | Reglas del negocio, seguridad y datos. Documentada con Swagger en `/docs`. |
| `apps/web` | Next.js 15 (React 19) | Panel de gestión para administradores, coordinadores, voluntarios y organizaciones. |
| `apps/mobile` | Expo SDK 58 (React Native) | Recepción con cámara, lotes, movimientos, solicitudes y entregas desde el teléfono. |

Calidad: una prueba automática de punta a punta (`npm run test:e2e` en `apps/api`) recorre los flujos completos con usuarios de cada rol. **Resultado del corte: 98 de 98 comprobaciones correctas.** La revisión técnica completa, la matriz de roles y las normas están en `docs/CUMPLIMIENTO-Y-ROLES.md`.

---

## Parte 1 — Base del proyecto y seguridad

**Qué se hizo**
- Monorepo con las tres apps, `.env.example` en cada una, `.gitignore` y fin de línea normalizado.
- API con prefijo `/api`, CORS configurable, validación global de datos (class-validator) y Swagger con autenticación.
- Login con **JWT** (8 horas), contraseñas cifradas con **bcrypt**, y dos guardas: `JwtAuthGuard` (401 sin sesión) y `RolesGuard` (403 si el rol no tiene permiso). Atajo `@Protegido('coordinador')` en cada ruta.
- Servicio base de CRUD reutilizable: listar con búsqueda y páginas, ver, crear, editar y **desactivar** (nada se borra).
- Transacciones de MongoDB para todo lo que toca inventario.
- Endurecimiento: cabeceras de seguridad (helmet), límite de 300 peticiones por minuto por IP y **máximo 10 intentos de login por minuto** (frena a quien adivina contraseñas). Chequeo de salud público en `GET /api/salud`.

**Cómo probarlo:** `POST /api/auth/login` con `admin@bab.bo` / `Admin123!` → copiar `access_token` → *Authorize* en Swagger. Sin token cualquier ruta responde 401; con un voluntario, `GET /api/usuarios` responde 403.

## Parte 2 — Usuarios, roles, bitácora y archivos (tablas 1, 2, 3 y 19)

- **Roles (2):** administrador, coordinador, voluntario, donante y organización, con su lista de permisos. Los crea `npm run seed`.
- **Usuarios (1):** CRUD, email único en minúsculas, la contraseña nunca sale en las respuestas. Registro público (`POST /api/auth/registro`) para donantes y organizaciones, que quedan **pendientes** hasta que se aprueban.
- **Bitácora (3):** cada crear, editar, desactivar e inicio de sesión deja una fila (quién, qué, en qué tabla, cuándo). Solo lectura.
- **Archivos (19):** subida a **Cloudinary** (o a la carpeta `uploads/` en desarrollo). Acepta pdf, docx, xlsx, jpg y png hasta 10 MB y mp4 hasta 100 MB; un `.exe` o un archivo grande se rechaza con un mensaje claro.

## Parte 3 — Beneficiarios (tablas 15 y 16)

- **Organizaciones (15):** hogares, asilos, comedores y centros de acogida, con responsable y personas atendidas. Estados pendiente → **verificada** → inactiva. Solo las verificadas pueden pedir alimentos.
- **Emergencias (16):** inundaciones, incendios, sequías y crisis, con zona, afectados y autoridad de contacto. Activa o cerrada.

## Parte 4 — Donantes y dinero (tablas 4, 5, 6, 10 y 11)

- **Donantes (4):** empresa, institución o persona; NIT obligatorio para empresas e instituciones.
- **Convenios (5):** productos comprometidos, frecuencia, vigencia y PDF firmado. `POST /api/convenios/:id/nueva-version` crea la versión siguiente y deja la anterior como **reemplazada**; historial de versiones y aviso de convenios por vencer.
- **Aportes (6):** dinero en Bs con forma de pago y comprobante. `GET /api/aportes/saldo` = aportes − compras.
- **Proveedores (10)** y **Compras (11):** la API calcula subtotales y total, y **rechaza la compra si el saldo no alcanza**.

## Parte 5 — Bodega e inventario (tablas 7, 8, 9, 12, 13 y 14)

- **Categorías (8), productos (9) y ubicaciones (12):** bodegas, zonas refrigeradas y centros de acopio con su campaña (meta en kg y fechas).
- **Donaciones (7):** anunciada → programada → recibida/rechazada. La **recepción** guarda pesaje, fotos, productos rechazados con motivo, y crea un lote por cada producto aceptado, todo en una sola transacción. Lo rechazado no entra al inventario.
- **Lotes (13):** código automático `L-AAAAMMDD-NNN`; la cantidad inicial no cambia y el disponible nunca es negativo.
- **Movimientos (14):** entrada (automática al crear el lote), salida, traslado, ajuste y merma. Nunca se editan ni se borran. **Control de calidad:** `GET /api/lotes/:id/verificacion` confirma que el disponible es igual a la suma de sus movimientos.

## Parte 6 — Solicitudes y entregas (tablas 17 y 18)

- **Solicitudes (17):** las pide una organización verificada (desde su propia cuenta, viendo solo las suyas) o el coordinador para una emergencia (prioridad urgente). Pendiente → aprobada/rechazada (con motivo) → parcial → entregada.
- **Entregas (18):** descuentan inventario con la regla **“primero en vencer, primero en salir”**: elige solos los lotes, no usa lotes vencidos, no entrega más de lo pedido y, si falta stock, no descuenta nada. Cada entrega crea sus movimientos de salida y un **comprobante imprimible** `E-AAAAMMDD-NNN` con espacio para firmas.

## Parte 7 — Informes y tablero

- **Tablero:** kg recibidos, personas beneficiadas, solicitudes por atender, entregas, lotes con stock, saldo, organizaciones verificadas y emergencias activas; stock por producto, lotes por vencer y convenios por vencer.
- **Informes** (`/api/informes/...`, pantalla *Informes*): donaciones y aportes por donante, entregas y personas por beneficiario, **kardex** por producto con saldo acumulado, e inventario por lote con estado de vencimiento. Filtros por fechas, **descarga para Excel** (CSV con tildes) e **impresión/PDF**.

## Parte 8 — Aplicación web

- Login con validación y la animación del banco (camión → bodega → familias).
- Una pantalla por módulo con búsqueda, filtros, páginas, formularios y **validaciones campo por campo** (email, teléfono boliviano, NIT/CI, fechas, rangos, cantidades, stock disponible).
- El menú se adapta al rol: la organización solo ve sus solicitudes; el voluntario, bodega y entregas.
- Comprobante de entrega e informes listos para imprimir.
- Páginas de detalle con su recorrido: **historia del lote** (donación → movimientos → entregas), **detalle de la donación** (lotes creados, rechazos y fotos) y **detalle de la solicitud** (avance de lo pedido, aprobación y entregas con su comprobante).
- Tablero con alertas y avance de campañas, formularios por pasos en recepción y entrega, tablas como tarjetas en el celular y tema visual con el rojo del BAB.

## Parte 9 — Aplicación móvil

- Login que guarda la sesión, tablero corto, **recepción de donaciones con fotos de la cámara**, registro de donaciones que llegan sin aviso y consulta de stock.
- Lotes con su historia y registro de movimientos internos (merma, ajuste, traslado; las salidas las crean las entregas); solicitudes con aprobar, rechazar y entregar; lista de entregas; y "Pedir alimentos" para organizaciones. Barra inferior con íconos y aviso animado al guardar.
- Compila sin errores (`expo export`) y `expo-doctor` pasa los 20 controles. Probada en el teléfono de Keyra el 2/12.
- Evidencias desde el teléfono: fotos, videos de hasta 60 s y documentos PDF, Word o Excel en la recepción; foto o PDF del acta firmada en la entrega.

## Parte 10 — Identidad visual

- Colores y tipografías oficiales del BAB tomados de bab.org.bo: rojo `#C02126`, verde `#379542`, naranja `#F39900`; Onest y DM Serif Display.
- Logo propio **Jucumari** (oso andino de anteojos abrazando un corazón con un brote), con versión ícono para tamaños chicos, favicon, ícono de la app y pantalla de carga. Las otras opciones evaluadas están en `diseno/logos/`.

---

## Revisión final contra el perfil del proyecto (7/12)

Se comparó el sistema con el *Perfil del Proyecto Final* (objetivos específicos, tecnologías, seguridad y colecciones). Lo que faltaba y se completó:

| Pedido en el perfil | Qué faltaba | Qué se hizo |
|---|---|---|
| Objetivo 6: tomar fotos **y videos** con la cámara y **adjuntar documentos** del teléfono (expo-image-picker y expo-document-picker) | El móvil solo tomaba fotos | Componente `Evidencias` en el móvil: tomar foto, grabar video (hasta 60 s) y adjuntar PDF, Word o Excel. Se usa en la recepción de donaciones y en la entrega (acta firmada). |
| Objetivo 4: archivos vinculados a convenios, donaciones, entregas **y organizaciones** | Las organizaciones no tenían archivo | Campo `documentoId` (respaldo de la verificación: personería, acta o foto) en la API y en la web, con columna "Respaldo". |
| Objetivo 7: consulta inversa **entrega → lote → donación → convenio** | La donación no mostraba su convenio | El detalle de la donación muestra el convenio, su versión, su estado y el PDF firmado. |
| Tabla 3: planillas Excel de pesaje | La recepción web solo aceptaba fotos y videos | La recepción acepta también PDF y Excel. |
| Tabla 4: **Jest** y **GitHub Actions** | No había ninguno | Pruebas unitarias con Jest (`npm test` en `apps/api`: reglas de archivos y fechas de Bolivia) y el flujo `.github/workflows/ci.yml`, que en cada push compila la API, corre Jest y la prueba de punta a punta con MongoDB en memoria, compila la web y revisa los tipos del móvil. |

## Cálculo del avance

| Componente | Peso | Avance | Aporte |
|---|---:|---:|---:|
| API: 19 colecciones con reglas de negocio | 35 % | 100 % | 35 % |
| Web: pantallas de todos los módulos, validaciones, informes Excel y PDF | 25 % | 100 % | 25 % |
| Móvil: recepción con fotos, videos y documentos; entrega con acta; probada en teléfono | 10 % | 100 % | 10 % |
| Seguridad, bitácora, transacciones y pruebas automáticas (Jest, e2e y GitHub Actions) | 10 % | 100 % | 10 % |
| Base de datos en la nube (Atlas) y archivos (Cloudinary) | 10 % | 100 % | 10 % |
| Manual de usuario (`docs/MANUAL.md`) | 5 % | 100 % | 5 % |
| Publicación en internet (API en Render, web en Vercel) | 5 % | 100 % | 5 % |
| **Total** | **100 %** | | **100 %** |

Direcciones publicadas: web `https://bab-web-five.vercel.app` (presentación en `/bienvenida`) y API `https://bab-api-gb1o.onrender.com/api` (Swagger en `/docs`). Revisado el 7/12: `/api/salud` responde `"estado":"ok"` con la base conectada y la presentación muestra las cifras reales de Atlas.

## Fuera del alcance de esta entrega

- **Google Play:** el perfil pide una prueba cerrada de 14 días con 12 testers y una cuenta de 25 dólares. Para la defensa se entrega el APK (`npx eas-cli@latest build -p android --profile preview` en `apps/mobile`).
- **Servidores siempre encendidos y respaldos automáticos:** son los planes pagados de la Tabla 8 del perfil. Con el plan gratis la API se duerme a los 15 minutos (abrirla un minuto antes de presentar) y el respaldo de Atlas se hace a mano con `mongodump`.
- La web se publicó en Vercel en lugar de Render: el código es el mismo (Next.js) y Vercel es gratis sin dormirse.

## Historial de commits (orden de trabajo)

| Commit | Parte |
|---|---|
| `a0e5cb7` | API: base, seguridad, usuarios, archivos, donantes, dinero e inventario |
| `6bacfc2` | API: referencias guardadas como ObjectId; pruebas de stock y filtros |
| `e7c212b` | Web: login, tablero y pantallas de todos los módulos |
| `ac2b787` | Móvil: login, recepción con foto, nueva donación y stock; README |
| `7b2c8d5` | Web: animación del login, validaciones por campo, diseño |
| `8bf032a` | Colores y tipografías oficiales del BAB |
| `bc2b3ff` | Logo Jucumari en web y móvil |
| `f8d5579` | API: solicitudes y entregas (FEFO) |
| `cfd2f18` | Web: solicitudes, entregas y comprobante |
| `fda7c06` | API: informes con descarga Excel |
| `200bee0` | Web: pantalla de informes |
