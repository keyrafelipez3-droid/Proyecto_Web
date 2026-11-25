# Revisión técnica, normas y roles

Revisión del sistema completo hecha el 25 de noviembre de 2026: arquitectura, seguridad, permisos por rol, normas aplicables y accesibilidad. Cada hallazgo indica cómo se corrigió y la prueba automática que lo verifica (`npm run test:e2e`, **84 de 84 correctas**).

## 1. Hallazgos y correcciones

| # | Hallazgo | Riesgo | Corrección |
|---|---|---|---|
| 1 | 30 rutas de lectura (donantes, aportes, compras, lotes, organizaciones…) aceptaban a **cualquier usuario con sesión**. Un donante podía ver el saldo y los datos de otros donantes. | Alto: exposición de datos personales y financieros | Cada lectura declara sus roles. Donantes y organizaciones solo acceden a `/api/mi/...` con sus propios datos. |
| 2 | Una organización podía ver o cancelar la solicitud de otra si conocía su id. | Alto | Se comprueba que la solicitud sea de su organización (403 si no). |
| 3 | Al desactivar un usuario o cambiarle el rol, su token seguía valiendo hasta 8 horas. | Alto | El guard consulta el usuario en cada petición: el cambio rige al instante (401). |
| 4 | Contraseñas de 6 caracteres sin más reglas. | Medio | Mínimo 8, con letras y números, en la API y en la web. Cambio de contraseña desde **Mi cuenta**. |
| 5 | Un administrador podía desactivarse o quitarse el rol a sí mismo y dejar el sistema sin administrador. | Medio | Se impide. |
| 6 | Se podía guardar leche o fruta en una bodega a temperatura ambiente. | Alto (inocuidad) | Productos de categorías con frío solo entran o se trasladan a ubicaciones refrigeradas o congeladas. |
| 7 | Se podía registrar como lote un producto ya vencido. | Alto (inocuidad) | La API lo rechaza: debe registrarse como rechazo. |
| 8 | El registro público no pedía consentimiento para tratar datos personales. | Medio (privacidad) | Registro con aceptación obligatoria del aviso de privacidad; se guarda la fecha del consentimiento. |
| 9 | Los roles donante y organización no tenían vistas propias. | Funcional | Portal del donante y portal de la organización en la web y en la app. |
| 10 | El voluntario veía el botón de crear productos aunque la API se lo negaba. | Bajo | La web oculta las acciones que el rol no puede hacer. |
| 11 | Sin límite de intentos de login ni cabeceras de seguridad. | Medio | Máximo 10 intentos por minuto, límite general por IP, registro público limitado y cabeceras de seguridad. |

## 2. Matriz de roles

**A** = administrador · **C** = coordinador · **V** = voluntario · **D** = donante · **O** = organización. ✔ = puede, — = no puede.

| Módulo | Ver | Crear / editar / desactivar |
|---|---|---|
| Usuarios y roles | A | A |
| Bitácora | A, C | — (no se edita) |
| Donantes | A, C, V | A, C |
| Convenios | A, C, V | A, C |
| Aportes, proveedores, compras | A, C | A, C |
| Categorías, productos, ubicaciones | A, C, V (productos también O) | A, C |
| Donaciones y recepción | A, C, V | A, C, V |
| Lotes y movimientos | A, C, V | A, C, V |
| Organizaciones y emergencias | A, C, V | A, C |
| Solicitudes | A, C, V; O solo las suyas | Crear: A, C, O · Aprobar/rechazar: A, C · Cancelar: A, C, O (las suyas) |
| Entregas y comprobante | A, C, V | A, C, V |
| Informes | Donaciones y entregas: A, C · Kardex e inventario: A, C, V | — |
| Portal del donante (`/api/mi/donante`) | D (solo sus datos) | — |
| Portal de la organización (`/api/mi/organizacion`) | O (solo sus datos) | — |
| Mi cuenta (cambiar contraseña) | Todos | Todos (solo la propia) |
| Subir archivos | A, C, V, D, O | — |

### Vistas por rol

| Rol | Web | App móvil |
|---|---|---|
| Administrador | Todo el menú, incluidos Usuarios, Archivos y Bitácora | Recepción, nueva donación, stock |
| Coordinador | Tablero, informes, donantes y dinero, inventario, solicitudes, entregas, beneficiarios, bitácora | Recepción, nueva donación, stock |
| Voluntario | Tablero, kardex e inventario, donaciones, lotes, movimientos, catálogo en solo lectura, solicitudes, entregas | Recepción, nueva donación, stock |
| Donante | **Mi portal**: impacto de sus donaciones (a cuántas entregas llegaron), sus donaciones con los lotes que generaron, sus aportes y convenios | Mi portal de donante |
| Organización | **Mi organización**: solicitudes en curso, entregas recibidas, personas beneficiadas; pedir alimentos | Mis solicitudes y entregas |

## 3. Normas consideradas

> Hasta donde pudimos verificar, Bolivia no tiene una ley específica de donación de alimentos ni una ley general de protección de datos personales (en 2024 la AGETIC presentó un anteproyecto). El sistema se apoya en la Constitución y en buenas prácticas reconocidas. **Conviene que el docente o el BAB confirmen la normativa vigente.**

| Norma o práctica | Cómo la cumple el sistema |
|---|---|
| **Constitución Política del Estado, art. 21** (privacidad e intimidad) | Cada rol ve solo los datos que necesita; contraseñas cifradas con bcrypt; aviso de privacidad público; datos mínimos. |
| **Constitución, art. 130** (Acción de Protección de Privacidad: conocer, rectificar o eliminar datos) | El aviso de privacidad explica cómo pedir acceso, corrección o eliminación. Los registros se desactivan en lugar de borrarse para conservar la trazabilidad. |
| **Consentimiento informado** | El registro público exige aceptar el aviso y guarda la fecha. |
| **Inocuidad alimentaria** (buenas prácticas de almacenamiento; control sanitario del SENASAG) | Cadena de frío obligatoria por categoría, no ingresan productos vencidos, entregas por “primero en vencer, primero en salir” sin lotes vencidos, aviso de lotes por vencer y trazabilidad lote → donación → entrega. |
| **Trazabilidad y transparencia** | Cada movimiento queda registrado y nunca se edita; el disponible de cada lote se puede verificar; bitácora de quién hizo qué; comprobante de entrega firmado. |
| **Alimentos donados no se venden** | Leyenda en el comprobante de entrega. |
| **Accesibilidad web (WCAG 2.1 nivel AA)** como referencia, en línea con la Ley N.º 223 General para Personas con Discapacidad | Etiquetas en todos los campos, errores anunciados (`role="alert"`), enlace “Saltar al contenido”, navegación con teclado (Escape cierra formularios, foco visible), contraste suficiente, estados con texto y color, animaciones que respetan “reducir movimiento”. |
| **Seguridad de la información** (buenas prácticas OWASP) | JWT con vencimiento, guard de roles en cada ruta, validación de todos los datos de entrada, límite de intentos, cabeceras de seguridad, archivos validados por tipo y tamaño, CSV protegido contra fórmulas, secretos fuera del repositorio. |

## 4. Arquitectura

- **Capas por módulo** (controlador → servicio → modelo), un módulo por tabla, DTOs con validación y documentación Swagger.
- **Servicio base de CRUD** reutilizado por todos los módulos: listar, ver, crear, editar y desactivar con bitácora.
- **Transacciones** en recepción, lotes, movimientos y entregas: o se guarda todo o nada.
- **Reglas de negocio en la API**, no solo en la pantalla: la web y el móvil validan para ayudar al usuario, pero la API vuelve a validar todo.
- **Sin borrados**: todo se desactiva, para no romper la trazabilidad.
