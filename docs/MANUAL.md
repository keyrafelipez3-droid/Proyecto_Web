# Manual de usuario — Sistema del Banco de Alimentos de Bolivia

Este manual explica cómo usar el sistema día a día. Cada sección dice **quién** puede hacerlo.

## 1. Entrar al sistema

1. Abre la dirección del sistema en el navegador.
2. Escribe tu **email** y **contraseña** y pulsa **Entrar**. Con **Mostrar** puedes ver la contraseña mientras la escribes.
3. Si te equivocas, el sistema te dice qué corregir debajo de cada campo.

Cada rol ve solo el menú que necesita:

| Rol | Qué hace |
|---|---|
| Administrador | Todo, más usuarios y permisos. |
| Coordinador | Donantes, convenios, dinero, inventario, solicitudes, entregas, informes y bitácora. |
| Voluntario | Recibir donaciones, mover inventario y registrar entregas. |
| Organización | Pedir alimentos y ver el estado de sus pedidos. |
| Donante | Ver sus donaciones (próximamente desde la app). |

> Las cuentas que se registran solas (donantes y organizaciones) quedan **pendientes** hasta que un administrador las aprueba en **Usuarios → Aprobar**.

## 2. Tablero

Al entrar ves los números principales: kilos recibidos, personas beneficiadas, solicitudes por atender, entregas, lotes con stock y saldo. Abajo están el **stock por producto**, los **lotes que vencen en 30 días** y los **convenios por vencer**. Cada tarjeta lleva a su pantalla.

## 3. Pantallas de registro (todas funcionan igual)

- **Buscar:** escribe en el cuadro “Buscar…”.
- **Filtrar:** usa el selector al lado (por estado o tipo).
- **Nuevo:** botón arriba a la derecha. Los campos con `*` son obligatorios. Si algo está mal, el campo se marca en rojo con el motivo.
- **Editar:** botón en la fila.
- **Desactivar:** nada se borra. El registro queda gris y sigue en el historial y la bitácora.

## 4. Donantes, convenios y dinero (coordinador)

- **Donantes:** registra empresas, instituciones (con NIT) y personas.
- **Convenios:** acuerdo con un donante, con los productos comprometidos, la frecuencia, la vigencia y el PDF firmado. Para cambiar un convenio vigente usa **Nueva versión**: se guarda la versión anterior como *reemplazada*.
- **Aportes:** dinero recibido, con su comprobante. Arriba se ve el **saldo disponible**.
- **Compras:** elige el proveedor y los productos. El sistema calcula el total y **no deja comprar si el saldo no alcanza**.

## 5. Recibir una donación

**En la web (voluntario o coordinador):**
1. **Donaciones → Nueva donación**: donante, punto (bodega, recojo o acopio), ubicación y fecha.
2. En la fila de la donación pulsa **Recibir**.
3. Escribe el **peso total**, agrega cada **producto aceptado** con su cantidad y vencimiento, los **productos rechazados** con el motivo, y las **fotos**.
4. Al guardar, cada producto aceptado se convierte en un **lote** del inventario. Lo rechazado no entra.

**En el celular (app BAB Recepción):**
1. Entra con tu cuenta.
2. **Recibir donación** muestra las donaciones pendientes. Si la donación llegó sin aviso, usa **Nueva donación**.
3. Toca los productos, escribe las cantidades, toma fotos con **Tomar foto** y pulsa **Guardar recepción**.

## 6. Inventario (voluntario o coordinador)

- **Lotes:** cada lote tiene un código (por ejemplo `L-20261126-001`), lo disponible y el vencimiento.
  - **Movimiento:** salida, traslado a otra ubicación, ajuste (con motivo) o merma (con motivo). Nunca deja el lote en negativo.
  - **Verificar:** confirma que lo disponible cuadra con todos sus movimientos.
- **Movimientos:** historial completo. No se edita ni se borra.
- **Productos, categorías y ubicaciones:** catálogo de la bodega. Las ubicaciones de tipo *acopio* guardan los datos de la campaña.

## 7. Solicitudes y entregas

**La organización (con su propia cuenta):**
1. **Solicitudes → Nueva solicitud**: los productos y cantidades que necesita, la prioridad y para cuándo.
2. Ve el estado: pendiente, aprobada, parcial, entregada o rechazada (con el motivo).

**El coordinador:**
1. Revisa las solicitudes **pendientes** y pulsa **Aprobar** o **Rechazar** (con el motivo).
2. Para una emergencia, crea la solicitud eligiendo la emergencia: queda como **urgente**.

**La entrega (voluntario o coordinador):**
1. En una solicitud aprobada pulsa **Entregar**.
2. Escribe quién recibe (nombre, CI y teléfono), las personas beneficiadas y la fecha. Si dejas la lista de productos vacía, se entrega **todo lo que falta**.
3. El sistema elige solo los lotes que **vencen primero** y no usa lotes vencidos. Si no hay stock suficiente, avisa y no descuenta nada.
4. En **Entregas → Comprobante** imprime el acta para que la firmen quien entrega y quien recibe.

## 8. Informes (coordinador; el voluntario ve kardex e inventario)

En **Informes** elige la pestaña:
- **Donaciones por donante:** donaciones, kilos, rechazos y aportes en Bs.
- **Entregas por beneficiario:** entregas y personas beneficiadas.
- **Kardex por producto:** entradas, salidas y saldo, movimiento por movimiento.
- **Inventario actual:** cada lote con su ubicación y si está por vencer.

Elige las fechas y usa **Descargar Excel** o **Imprimir / PDF**.

## 9. Administración (administrador)

- **Usuarios:** crear cuentas, cambiar el rol, aprobar cuentas pendientes y desactivar.
- **Archivos:** todos los documentos y fotos subidos.
- **Bitácora:** quién hizo cada cambio y cuándo.

## 10. Preguntas frecuentes

- **“El saldo no alcanza para esta compra”**: registra primero el aporte en **Aportes**.
- **“No hay stock suficiente”** al entregar: revisa en **Informes → Inventario** qué hay y qué está vencido, o entrega una parte.
- **“Solo las organizaciones verificadas pueden pedir alimentos”**: en **Organizaciones** pulsa **Verificar**.
- **No me deja entrar**: tu cuenta puede estar pendiente o desactivada; habla con el administrador.
