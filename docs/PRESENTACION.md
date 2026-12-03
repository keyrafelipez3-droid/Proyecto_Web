# Presentación al ingeniero — guía rápida

Sistema de trazabilidad del Banco de Alimentos de Bolivia (Programación Web III).
Tres aplicaciones: **API** (NestJS + MongoDB Atlas), **web** (Next.js) y **móvil** (Expo).
Avance: **92,5 %**. Pruebas automáticas: **98 de 98** (último registro, 30/11).

---

## 1. Un día antes (o una hora antes)

1. **Atlas con la red donde vas a presentar.** En MongoDB Atlas → *Network Access* → *Add IP Address* → *Add Current IP Address*. Si la red de la universidad cambia de IP, la API no se conecta. Si no hay forma, usa el plan B (sección 5).
2. **Instala Expo Go** en el celular (Play Store o App Store) y actualízalo.
3. **Celular y laptop en la misma red Wi-Fi.** Muchas redes de universidad no dejan que los equipos se vean entre sí. Lo más seguro: **comparte internet desde tu celular (zona Wi-Fi) y conecta la laptop a esa red.**
4. **Abre el puerto de la API en el firewall de Windows** (PowerShell **como administrador**, una sola vez):

```powershell
New-NetFirewallRule -DisplayName "BAB API 3001" -Direction Inbound -Protocol TCP -LocalPort 3001 -Action Allow -Profile Any
New-NetFirewallRule -DisplayName "BAB Expo 8081" -Direction Inbound -Protocol TCP -LocalPort 8081 -Action Allow -Profile Any
```

## 2. Arrancar todo (3 ventanas de PowerShell)

**Ventana 1 — API (conectada a Atlas)**

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\api
npm run build
npm start
```

Debe decir que escucha en el puerto 3001. Swagger: http://localhost:3001/docs

**Ventana 2 — Web**

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\web
npm run dev
```

Abrir http://localhost:3000

**Ventana 3 — Móvil**

```powershell
ipconfig
```

Busca **Dirección IPv4** del adaptador Wi-Fi (por ejemplo `192.168.0.102`). Escríbela en el `.env` del móvil y arranca Expo:

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\mobile
Set-Content .env "EXPO_PUBLIC_API_URL=http://192.168.0.102:3001/api"
npx expo start -c
```

Cambia `192.168.0.102` por tu IP. El `-c` limpia la caché para que tome la IP nueva.

**En el celular**

1. Abre el navegador del celular y entra a `http://TU-IP:3001/api/salud`. Si se ve un texto con `"baseDeDatos": true`, el celular llega a la API.
2. Abre **Expo Go** → *Scan QR code* (en iPhone, con la cámara) y escanea el QR de la ventana 3.
3. Entra con `voluntario@bab.bo` / `Volun123!`.

**Si el QR no carga:** prueba `npx expo start -c --tunnel` (sirve para la app, pero la API igual tiene que estar en la misma red).
**Si Expo Go dice que la versión del SDK no es compatible:** actualiza Expo Go desde la tienda.

## 3. Usuarios para la demostración

| Rol | Correo | Contraseña | Qué mostrar |
|---|---|---|---|
| Administrador | admin@bab.bo | Admin123! | Usuarios, bitácora, archivos, todo el menú |
| Coordinador | coordinador@bab.bo | Coord123! | Tablero, aprobar solicitudes, informes, dinero |
| Voluntario | voluntario@bab.bo | Volun123! | Recepción por pasos, entregas, stock (web y **móvil**) |
| Donante | donante@bab.bo | Donan123! | Su portal: impacto de sus donaciones |
| Organización | organizacion@bab.bo | Organ123! | Pedir alimentos, ver sus entregas |

El login bloquea por un minuto después de 10 intentos fallidos. Si sale el error 429, espera un minuto.

## 4. Guion sugerido (10–12 minutos)

1. **Login y roles (web):** entra como voluntario y muestra que el menú es más corto; intenta abrir `/usuarios` y no te deja.
2. **Tablero (coordinador):** indicadores, alertas de lotes por vencer, avance de campañas y gráficas.
3. **Recepción en el celular (voluntario):** Recepción → elige una donación → peso, **foto con la cámara**, guardar. Aparece el aviso animado.
4. **Ver el resultado en la web:** Lotes → abre el lote nuevo → **historia del lote** (donación → movimientos → entregas).
5. **Solicitud y entrega:** como organización pide alimentos; como coordinador apruébala; como voluntario entrega por pasos. El sistema elige los lotes que vencen primero. Imprime el **comprobante**.
6. **Informes:** kardex de un producto, descarga en Excel (CSV) e impresión en PDF.
7. **Portales:** donante y organización ven solo sus datos.
8. **Seguridad y calidad:** Swagger en `/docs`, y la bitácora con quién hizo qué.

## 5. Plan B si no hay conexión con Atlas

La API se levanta con una base en memoria, con los mismos usuarios y datos iniciales. Lo que se registre se borra al cerrar.

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\api
npm run start:memoria
```

Para llenarla con más datos de ejemplo (solo en este modo, **nunca con la API de Atlas**), en otra ventana:

```powershell
cd C:\Users\LENOVO\Desktop\BAB\apps\api
npm run test:e2e
```

Esto además muestra al ingeniero las **98 comprobaciones automáticas** pasando.

---

## 6. Historias de usuario terminadas

Están escritas a partir de lo que el sistema ya hace. **W** = web, **M** = móvil, **A** = API.

### Épica 1 — Acceso y seguridad

| HU | Historia | Dónde | Estado |
|---|---|---|---|
| HU-01 | Como **usuario** quiero iniciar sesión con mi correo y contraseña para entrar a las funciones de mi rol. | W, M, A | Hecha |
| HU-02 | Como **donante u organización** quiero registrarme aceptando el aviso de privacidad para pedir una cuenta (queda pendiente hasta que la aprueben). | W, A | Hecha |
| HU-03 | Como **administrador** quiero crear, editar, aprobar y desactivar usuarios y asignarles un rol. | W, A | Hecha |
| HU-04 | Como **usuario** quiero cambiar mi contraseña desde *Mi cuenta*. | W, A | Hecha |
| HU-05 | Como **administrador o coordinador** quiero ver la bitácora de quién creó, editó o desactivó cada registro. | W, A | Hecha |
| HU-06 | Como **usuario** quiero subir PDF, fotos y documentos, y que el sistema rechace archivos peligrosos o muy grandes. | W, M, A | Hecha |

### Épica 2 — Donantes y dinero

| HU | Historia | Dónde | Estado |
|---|---|---|---|
| HU-07 | Como **coordinador** quiero registrar donantes (empresa, institución o persona) con su NIT o CI. | W, A | Hecha |
| HU-08 | Como **coordinador** quiero registrar convenios con su PDF firmado, crear nuevas versiones y ver los que están por vencer. | W, A | Hecha |
| HU-09 | Como **coordinador** quiero registrar aportes en dinero con su comprobante y ver el saldo disponible. | W, A | Hecha |
| HU-10 | Como **coordinador** quiero registrar proveedores y compras que se descuenten del saldo, y que una compra sin saldo se rechace. | W, A | Hecha |

### Épica 3 — Bodega e inventario

| HU | Historia | Dónde | Estado |
|---|---|---|---|
| HU-11 | Como **coordinador** quiero mantener el catálogo de categorías (con o sin frío), productos y ubicaciones con sus campañas de acopio. | W, A | Hecha |
| HU-12 | Como **voluntario** quiero registrar una donación anunciada o una que llega sin aviso. | W, M, A | Hecha |
| HU-13 | Como **voluntario** quiero recibir una donación paso a paso (peso, fotos, productos rechazados con motivo) y que se creen los lotes solos. | W, M (con cámara), A | Hecha |
| HU-14 | Como **voluntario** quiero ver la historia completa de un lote: de qué donación vino, sus movimientos y a quién se entregó. | W, A | Hecha |
| HU-15 | Como **voluntario** quiero registrar salidas, traslados, ajustes y mermas sin que el stock quede negativo ni se rompa la cadena de frío. | W, A | Hecha |
| HU-16 | Como **voluntario** quiero consultar el stock por producto. | W, M, A | Hecha |

### Épica 4 — Beneficiarios, solicitudes y entregas

| HU | Historia | Dónde | Estado |
|---|---|---|---|
| HU-17 | Como **coordinador** quiero registrar y verificar organizaciones beneficiarias (hogares, comedores, asilos). | W, A | Hecha |
| HU-18 | Como **coordinador** quiero registrar emergencias (inundación, incendio, sequía) para atenderlas con prioridad. | W, A | Hecha |
| HU-19 | Como **organización** quiero pedir alimentos y ver solo mis propias solicitudes. | W, M, A | Hecha |
| HU-20 | Como **coordinador** quiero aprobar o rechazar solicitudes con un motivo. | W, A | Hecha |
| HU-21 | Como **voluntario** quiero entregar paso a paso, con lotes elegidos por "primero en vencer, primero en salir", entregas parciales y comprobante imprimible. | W, A | Hecha |

### Épica 5 — Tablero, informes y portales

| HU | Historia | Dónde | Estado |
|---|---|---|---|
| HU-22 | Como **coordinador** quiero un tablero con indicadores, alertas (lotes por vencer, solicitudes urgentes), campañas y gráficas. | W, M, A | Hecha |
| HU-23 | Como **coordinador** quiero informes de donaciones por donante, entregas por beneficiario, kardex e inventario, con descarga en Excel e impresión. | W, A | Hecha |
| HU-24 | Como **donante** quiero ver mis donaciones y a cuántas familias llegaron. | W, M, A | Hecha |
| HU-25 | Como **organización** quiero ver mis entregas recibidas y las personas beneficiadas. | W, M, A | Hecha |

### En curso

| HU | Historia | Estado |
|---|---|---|
| HU-26 | Como **coordinador** quiero abrir el detalle de una donación y de una solicitud. | Hecha: `/donaciones/[id]` y `/solicitudes/[id]` con su recorrido |
| — | Página pública de presentación (`/bienvenida`) con cifras reales y calculadora | Hecha |
| HU-27 | Como **visitante o voluntario** quiero ver en 3D el viaje de un alimento, de la donación a la mesa, en la web y en el celular. | Hecha: `/bienvenida` en la web y "El viaje de un alimento" en la app (desde el login y el inicio) |
| — | Probar la app en un teléfono real | Se hace en la presentación |
| — | Fotos en Cloudinary | Falta crear la cuenta; mientras tanto se guardan en `apps/api/uploads/` |
| — | Publicar en Render y Vercel | Configuración lista (`render.yaml`, `docs/DESPLIEGUE.md`) |

---

## 7. Tablas (colecciones) creadas y en uso

Base `bab` en MongoDB Atlas (clúster Cluster0). Son **19 colecciones**; todas tienen modelo, rutas y reglas en la API, y pantalla en la web.

| # | Colección | Para qué sirve | Web | Móvil |
|---|---|---|---|---|
| 1 | `usuarios` | Cuentas con contraseña cifrada (bcrypt) y su rol | ✔ | ✔ login |
| 2 | `roles` | Administrador, coordinador, voluntario, donante y organización | ✔ | — |
| 3 | `bitacora` | Quién hizo qué, en qué tabla y cuándo (solo lectura) | ✔ | — |
| 4 | `donantes` | Empresas, instituciones y personas que donan | ✔ | ✔ |
| 5 | `convenios` | Acuerdos con donantes, con versiones y PDF | ✔ | — |
| 6 | `aportes` | Donaciones en dinero (Bs) con comprobante | ✔ | — |
| 7 | `donaciones` | Donaciones de alimentos: anunciada → programada → recibida o rechazada | ✔ | ✔ |
| 8 | `categorias` | Tipos de alimento e indicador de cadena de frío | ✔ | — |
| 9 | `productos` | Alimentos con su unidad (kg, litros, unidades) | ✔ | ✔ |
| 10 | `proveedores` | A quién se le compra | ✔ | — |
| 11 | `compras` | Compras con el dinero de los aportes | ✔ | — |
| 12 | `ubicaciones` | Bodegas, cámaras de frío y centros de acopio con campañas | ✔ | ✔ |
| 13 | `lotes` | Cada producto recibido, con código `L-AAAAMMDD-NNN` y vencimiento | ✔ | ✔ stock |
| 14 | `movimientos` | Entradas, salidas, traslados, ajustes y mermas (nunca se editan) | ✔ | — |
| 15 | `organizaciones` | Hogares, comedores y asilos beneficiarios | ✔ | ✔ portal |
| 16 | `emergencias` | Desastres que se atienden con prioridad | ✔ | — |
| 17 | `solicitudes` | Pedidos de alimentos de organizaciones o emergencias | ✔ | ✔ portal |
| 18 | `entregas` | Entregas con comprobante `E-AAAAMMDD-NNN` | ✔ | ✔ portal |
| 19 | `archivos` | Fotos, PDF y documentos subidos | ✔ | ✔ fotos |

Reglas que se pueden mostrar: nada se borra (todo se desactiva), las operaciones de inventario usan transacciones y cada cambio deja una fila en `bitacora`.
