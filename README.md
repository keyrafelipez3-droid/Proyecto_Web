# Banco de Alimentos de Bolivia — trazabilidad de donaciones

Sistema web y móvil para registrar donaciones, inventario y dinero del Banco de Alimentos de Bolivia.
Proyecto de Programación Web III.

```
banco-alimentos/
└── apps/
    ├── api/      NestJS + Fastify + MongoDB (Mongoose)   → http://localhost:3001/api  ·  Swagger en /docs
    ├── web/      Next.js (panel de gestión)              → http://localhost:3000
    └── mobile/   Expo (recepción de donaciones con foto)
```

## Avance (100 %)

Guía para la presentación, historias de usuario y tablas: [docs/PRESENTACION.md](docs/PRESENTACION.md). Detalle del avance: [docs/AVANCE.md](docs/AVANCE.md).

| Área | Tablas | API | Web | Móvil |
|---|---|---|---|---|
| Base, usuarios y archivos | usuarios (1), roles (2), bitácora (3), archivos (19) | ✔ login JWT, guard de roles, bcrypt, subida con validación | ✔ login, usuarios, archivos, bitácora | ✔ login que guarda el token |
| Beneficiarios | organizaciones (15), emergencias (16) | ✔ CRUD | ✔ | — |
| Donantes y dinero | donantes (4), convenios (5), aportes (6), proveedores (10), compras (11) | ✔ CRUD, versiones de convenio, saldo, compra rechazada sin saldo | ✔ | — |
| Bodega e inventario | categorías (8), productos (9), ubicaciones (12), donaciones (7), lotes (13), movimientos (14) | ✔ CRUD, recepción con lotes en una transacción, movimientos que nunca dejan negativo | ✔ | ✔ recepción con foto, nueva donación, stock |
| Tablero | — | ✔ `GET /api/informes/resumen`, stock, por vencer | ✔ | ✔ |
| Solicitudes y entregas | solicitudes (17), entregas (18) | ✔ aprobar/rechazar, entregas que descuentan lotes (primero en vencer), sin entregar más de lo pedido | ✔ con comprobante imprimible | — |
| Marca | — | — | ✔ logo Jucumari, colores y tipografías oficiales del BAB | ✔ ícono y pantalla de carga |

La prueba automática `npm run test:e2e` (en `apps/api`) revisa los criterios de “terminado” de la guía (sección 9): **98 de 98 correctas**. Además `npm test` corre las pruebas unitarias con Jest y GitHub Actions las ejecuta en cada push (`.github/workflows/ci.yml`).

## Cómo correrlo

Necesitas **Node.js 20 o más nuevo** y Git.

### 1. API

```powershell
cd apps/api
npm install
```

**Opción A — sin internet ni Atlas (demo):** levanta MongoDB en memoria, carga el seed y arranca la API. Los datos se borran al cerrarla.

```powershell
npm run start:memoria
```

**Opción B — con MongoDB Atlas:**

```powershell
copy .env.example .env      # y completa MONGODB_URI, JWT_SECRET y (opcional) Cloudinary
npm run seed                # 5 roles, un usuario por rol y datos de ejemplo
npm run start:dev
```

Abre http://localhost:3001/docs, usa `POST /api/auth/login`, copia el `access_token` y pulsa **Authorize**.

Si `CLOUDINARY_*` está vacío, los archivos se guardan en `apps/api/uploads/` (modo desarrollo). Con las claves de Cloudinary se suben a la nube.

**Probar los criterios del avance** (con la API corriendo):

```powershell
npm run test:e2e
```

### 2. Web

```powershell
cd apps/web
copy .env.example .env.local   # NEXT_PUBLIC_API_URL=http://localhost:3001/api
npm install
npm run dev                    # http://localhost:3000
```

### 3. Móvil

```powershell
cd apps/mobile
copy .env.example .env         # EXPO_PUBLIC_API_URL=http://<IP-de-tu-PC>:3001/api
npm install
npx expo start                 # escanea el QR con Expo Go
```

En el teléfono no funciona `localhost`: usa la IP de tu PC (`ipconfig`) y el mismo Wi-Fi.
Si la web o el móvil dan error de CORS, agrega su dirección en `CORS_ORIGINS` del `.env` de la API.

## Usuarios de prueba (los crea el seed)

| Rol | Email | Contraseña |
|---|---|---|
| administrador | admin@bab.bo | Admin123! |
| coordinador | coordinador@bab.bo | Coord123! |
| voluntario | voluntario@bab.bo | Volun123! |
| donante | donante@bab.bo | Donan123! |
| organización | organizacion@bab.bo | Organ123! |

Son solo para desarrollo: cámbialos o desactívalos antes de usar datos reales.

## Reglas de la API (resumen de la guía)

- Rutas en plural: `GET /api/donantes?q=texto&page=1&limit=20` → `{ data, total, page, limit }`.
- Crear `POST`, editar `PATCH /:id`, desactivar `PATCH /:id/desactivar`. **No hay DELETE**: nada se borra.
- `movimientos` y `bitacora` no tienen `PATCH`.
- Proteger una ruta: `@Protegido('administrador', 'coordinador')` (equivale a `@UseGuards(JwtAuthGuard, RolesGuard)` + `@Roles(...)`). Sin token → 401; rol sin permiso → 403.
- Crear, editar y desactivar dejan una fila en la bitácora (`BitacoraService.registrar`).
- Archivos: `POST /api/archivos` (multipart: `archivo`, `tabla`) → `{ _id, url }`; luego `PATCH /api/archivos/:id` con `{ registroId }`.
  Se aceptan pdf, docx, xlsx, jpg, png (máx. 10 MB) y mp4 (máx. 100 MB).

## Endpoints especiales

| Ruta | Qué hace |
|---|---|
| `POST /api/auth/login` | Devuelve el token JWT |
| `POST /api/auth/registro` | Donantes y organizaciones crean su cuenta (queda pendiente) |
| `POST /api/convenios/:id/nueva-version` | Copia el convenio, sube la versión y marca el anterior como reemplazado |
| `GET /api/convenios/:id/historial` · `GET /api/convenios/por-vencer` | Versiones y convenios que vencen pronto |
| `GET /api/aportes/saldo` | Suma de aportes − suma de compras |
| `POST /api/compras` | Calcula subtotales y total; rechaza si el saldo no alcanza |
| `POST /api/compras/:id/recibir` | Recibe cada producto comprado en uno o varios lotes, verifica cantidades, actualiza stock y bloquea una segunda recepción |
| `POST /api/donaciones/:id/recibir` | Marca recibida, guarda rechazos y fotos, y crea los lotes (una transacción) |
| `POST /api/lotes` | Crea un lote con origen de donación; los lotes de compras se crean obligatoriamente desde `POST /api/compras/:id/recibir` |
| `GET /api/lotes/:id/verificacion` | ¿El disponible cuadra con la suma de movimientos? |
| `GET /api/lotes/stock` · `GET /api/lotes/por-vencer` | Stock por producto y lotes que vencen pronto |
| `POST /api/movimientos` | Solo traslado, ajuste o merma. Las entradas se generan en recepciones y las salidas únicamente en entregas |
| `POST /api/solicitudes` · `PATCH /api/solicitudes/:id/aprobar` · `PATCH /api/solicitudes/:id/rechazar` | Pedidos de organizaciones verificadas o emergencias activas |
| `POST /api/entregas` | Entrega una solicitud aprobada: elige lotes por vencimiento, crea salidas y genera el comprobante E-AAAAMMDD-NNN |
| `GET /api/informes/resumen` | Números del tablero |
