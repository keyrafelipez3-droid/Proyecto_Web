# Revisión de coherencia funcional — Banco de Alimentos de Bolivia

**Fecha:** 7 de diciembre de 2026  
**Origen:** `Proyecto_Web-main(1).zip` (versión recibida).  
**Alcance:** aplicación web Next.js, contratos afectados de API NestJS y un ajuste de compatibilidad en la pantalla móvil de movimientos.  
**Objetivo:** corregir funciones prácticamente iguales, eliminar acciones engañosas y sostener la trazabilidad ante la demostración al docente.

> **Integración (8/12/2026):** estos cambios se integraron en `rama_Keyra` sobre el trabajo posterior (firmas, CORS, integridad referencial). Se corrigieron 3 errores de tipos que traía la versión recibida (compras web, compras API y movimientos API); `tsc` pasa en API, web y móvil, y las pruebas unitarias (Jest) pasan. Las pruebas e2e corren en GitHub Actions al subir la rama.

## 1. Qué se corrigió

| Antes de la revisión | Corrección | Motivo |
|---|---|---|
| Inicio repetía numerosas visualizaciones de datos que ya aparecen en Informes. | Inicio reducido a indicadores operativos, alertas, stock, vencimientos y dos tendencias. | Inicio sirve para decidir qué atender; Informes sirve para analizar y exportar. |
| Movimientos ofrecía un formulario para registrar salidas, mientras Entregas también las generaba. | Movimientos es historial; las operaciones internas se hacen desde Lotes. La API solo acepta `merma`, `ajuste` y `traslado` de forma manual. | Las salidas a beneficiarios deben quedar relacionadas con una entrega, solicitud y comprobante. |
| Convenios ofrecía **Editar** y **Nueva versión**. | Solo **Nueva versión** modifica el contenido de un convenio; `PATCH /convenios/:id` responde 400. Una nueva versión conserva la anterior, impide cambiar de donante y usa una transacción donde la base la admite. | La edición directa habría perdido el historial del acuerdo. |
| Compras descontaba el saldo económico pero la web no tenía una acción de recepción. | Se añadió **Recibir en inventario**, `POST /api/compras/:id/recibir`, con cantidades exactas por producto, opción de varios lotes y validación de almacenamiento. | Permite completar compra → almacén sin inventar stock ni ingresar lo mismo dos veces. |
| Era posible marcar el estado de una compra como `recibida` sin lotes. | El estado se fija al crear en `registrada` y solo cambia durante la recepción. | El estado de inventario debe corresponder con existencias físicas registradas. |
| Una compra recibida podía editarse o anularse. | Se bloquean estos cambios y se rechaza una segunda recepción. | Evita alterar cantidades ya contabilizadas en el almacén. |
| Las listas podían mostrar resultados desactualizados al cambiar filtros o buscar rápido. | Se cancelan solicitudes anteriores y se limpia el listado durante la nueva búsqueda. | Evita mostrar datos de una consulta anterior. |
| Varios encabezados y controles sugerían búsqueda/ordenamiento inexistentes. | Se ocultaron búsquedas no soportadas y la ordenación solo aparece en columnas con campos reales en la API. | Los controles visibles deben realizar lo que prometen. |
| Una sesión almacenada con JSON inválido podía dejar la web en blanco. | Se valida la sesión y se descarta el dato dañado. | La web debe recuperarse de una sesión antigua o corrupta. |
| Algunos fallos de API quedaban ocultos, y la exportación CSV se llamaba Excel. | Se muestran errores de consulta/verificación y la exportación se identifica correctamente como CSV. | Comunicación veraz con el usuario. |

## 2. Para explicar al ingeniero: por qué no son módulos duplicados

| Módulo | Pregunta que responde | Operación exclusiva |
|---|---|---|
| Donantes | ¿Quién aporta? | Identificación y datos del donante. |
| Convenios | ¿Qué compromiso existe? | Frecuencia, vigencia, PDF e historial de versiones. |
| Aportes | ¿Qué dinero ingresó? | Registro y comprobante del aporte económico. |
| Compras | ¿En qué se gastó el dinero y qué se recibió? | Proveedor, costo, factura y recepción de lotes comprados. |
| Donaciones | ¿Qué alimentos se recibieron de donantes? | Pesaje, aceptación, rechazo y evidencias. |
| Lotes | ¿Qué cantidad física existe y dónde está? | Existencias por producto, ubicación y vencimiento; merma, ajuste y traslado contextualizados. |
| Movimientos | ¿Qué ocurrió en el almacén y cuándo? | Historial inalterable de entradas, salidas y operaciones internas. |
| Solicitudes | ¿Qué necesita un beneficiario? | Pedido, aprobación y habilitación de una entrega. |
| Entregas | ¿Qué alimentos salieron y quién los recibió? | Asignación de lotes, descuento de stock y comprobante. |
| Inicio | ¿Qué requiere atención hoy? | Indicadores y alertas de un vistazo. |
| Informes | ¿Cómo evoluciona la actividad? | Análisis por periodos, kardex y exportaciones. |

### Demostración lógica sugerida

**Ruta de donación de alimentos:** Donante → Donación (recibir) → Lotes (stock) → Solicitud (aprobar) → Entrega (descontar stock) → Movimientos (ver la entrada y salida) → Informe.

**Ruta de donación en dinero:** Donante → Aporte económico → Compra a proveedor → **Recibir compra** → Lotes → Solicitud → Entrega.

Estos dos recorridos convergen en el inventario, pero **no representan operaciones duplicadas**: uno proviene de donaciones físicas y otro de compras pagadas con aportes.

## 3. Comprobaciones realizadas

- **257 archivos TypeScript/TSX** (web, API, scripts y móvil) analizados sintácticamente sin errores de análisis.
- **180 importaciones internas** de la web verificadas: no se detectaron referencias a archivos locales faltantes.
- **9 casos simulados** de reglas de negocio de Compras ejecutados correctamente: estado inicial protegido, cantidades incompletas/excesivas, producto ajeno, validación previa de ubicación, recepción repartida, bloqueo de doble recepción, edición y anulación posterior.
- **5 casos simulados** de Convenios ejecutados correctamente: edición directa prohibida, donante inmutable, control de fechas, versión nueva y bloqueo de acuerdos reemplazados.
- **Pruebas de integración adicionales escritas** en `apps/api/scripts/prueba-avance.ts` para el nuevo flujo de compra y para impedir la edición directa de convenios; **no ejecutadas**.

**Limitación importante:** en este entorno no fue posible completar `npm ci` por indisponibilidad del registro de paquetes. **No se pudo ejecutar `next build`, el servidor NestJS, el test e2e completo ni una prueba real contra MongoDB Atlas, Render o Vercel**. La revisión estática y las pruebas simuladas no garantizan ausencia total de fallos en producción. Las transacciones son indispensables para operaciones completamente atómicas de inventario: MongoDB Atlas admite transacciones; una instancia local independiente puede ejecutar el modo de desarrollo sin esa garantía.

## 4. Cómo comprobar la versión antes de mostrarla

Instala Node.js 20 o superior. Desde la raíz del proyecto, con tres terminales:

**Terminal API** (necesita dependencias y MongoDB, Atlas o memoria):

```powershell
cd apps/api
npm ci
npm run start:memoria
```

**Terminal pruebas API** (con API levantada):

```powershell
cd apps/api
npm run test:e2e
npm test
```

**Terminal web:**

```powershell
cd apps/web
Copy-Item .env.example .env.local
npm ci
npm run typecheck
npm run build
npm run dev
```

Abre `http://localhost:3000`; Swagger: `http://localhost:3001/docs`.

**Pruebas manuales esenciales:**

1. En Convenios verifica que **Nueva versión** conserve ambas versiones y no ofrezca edición directa.
2. Registra una compra con un producto, recíbela una vez y verifica el aumento de stock y la creación de un movimiento de entrada.
3. Intenta recibir la misma compra de nuevo: debe rechazarse.
4. En Lotes registra una merma y verifica el descenso de disponible; comprueba que en Movimientos solo hay historial.
5. Aprueba una Solicitud, realiza una Entrega y revisa la salida generada automáticamente en Movimientos.
6. Abre Inicio e Informes: el primero debe ser un resumen y el segundo permitir el análisis y la exportación.
7. Prueba con las cuentas de coordinador, voluntario y donante para comprobar los permisos por rol.

## 5. Publicación segura

**No se actualizó GitHub, Render ni Vercel desde esta revisión.** El paquete contiene cambios tanto en `apps/web` como en `apps/api`, por lo que **no se debe desplegar solo la web**: el nuevo botón Recibir compra requiere el endpoint del backend. Integra los cambios en una rama, comprueba los tests y publica primero Render (API) y después Vercel (web).

Antes de publicar para usuarios reales, cambia o elimina las contraseñas de prueba y configura credenciales de MongoDB y Cloudinary **solo en variables de entorno**, nunca en el repositorio.
