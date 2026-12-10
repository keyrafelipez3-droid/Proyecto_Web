# Entrega final — Banco de Alimentos de Bolivia (BAB)

Proyecto de Programación Web III. Sistema de trazabilidad de donaciones: cada alimento donado se sigue desde que entra al Banco hasta que llega a una organización.

## Enlaces

| Qué | Enlace |
|---|---|
| Repositorio (rama `main`) | https://github.com/keyrafelipez3-droid/Proyecto_Web |
| Web publicada (Vercel) | https://bab-web-five.vercel.app |
| Portada pública | https://bab-web-five.vercel.app/bienvenida |
| API publicada (Render) | https://bab-api-gb1o.onrender.com/api |
| Documentación de la API (Swagger) | https://bab-api-gb1o.onrender.com/docs |
| Verificar un certificado | https://bab-web-five.vercel.app/reconocimientos |
| App móvil (APK Android) | _(pegar aquí el enlace de EAS Build)_ |
| Video explicativo | _(pegar aquí el enlace del video)_ |
| Tablero Trello | _(pegar aquí el enlace del tablero)_ |

> La API usa el plan gratis de Render: duerme tras 15 minutos sin uso y la primera petición tarda unos 50 segundos. Abre `/docs` un minuto antes de probar.

Cuentas de prueba (una por rol): tabla **Usuarios de prueba** del [README](../README.md#usuarios-de-prueba-los-crea-el-seed).

## Equipo y aporte de cada integrante

Cada integrante trabajó en su propia rama y su trabajo entró a `main` por pull request.

| Integrante | Rama | Parte del proyecto | Pull requests |
|---|---|---|---|
| Keyra | `rama_Keyra` | Web (diseño "Jucumari", portada 3D, panel del administrador, avisos, mensajes, firmas y contrato, certificados), API y app móvil base | #1, #2, #4, #5, #6 |
| Sebas | `rama_Sebas` | Web y API: ubicación en el registro, filtro por departamento en cinco listas, detalle e historial de organizaciones, pruebas de ubicación | #3 (integrado con #7) |
| Sidny | `rama_Sidny` | App móvil: ubicación con GPS y gráfica en el móvil | _(su PR)_ |

## Tecnologías

| Parte | Tecnología | Carpeta |
|---|---|---|
| API | NestJS + Fastify, MongoDB Atlas (Mongoose), JWT, Swagger, Cloudinary | `apps/api` |
| Web | Next.js (React), Three.js para la portada 3D | `apps/web` |
| Móvil | Expo (React Native) | `apps/mobile` |
| Pruebas | Jest (unitarias) y pruebas e2e con MongoDB en memoria, en GitHub Actions | `.github/workflows/ci.yml` |
| Despliegue | Render (API), Vercel (web), EAS Build (APK) | `render.yaml`, [DESPLIEGUE.md](DESPLIEGUE.md) |

## Funciones principales por rol

| Rol | Qué hace |
|---|---|
| Administrador | Usuarios y roles, bitácora con antes/después, firmas de términos y contrato PDF, certificados de reconocimiento, informes y tablero |
| Coordinador | Donantes, convenios, aportes y compras; recibir donaciones y compras (lotes); aprobar solicitudes; entregas con comprobante; retiros de producto; visitas de monitoreo |
| Voluntario | Recepción en bodega, movimientos (traslado, ajuste, merma), temperaturas, agenda de recojos |
| Donante | Portal con lo que donó, constancias de donación, certificado, mensajes con el Banco |
| Organización | Solicitudes de alimento, entregas recibidas, reportes mensuales de personas atendidas, mensajes |

## Documentación

- [README](../README.md): cómo correr el proyecto, reglas de la API y endpoints.
- [MANUAL.md](MANUAL.md): manual de uso.
- [PRESENTACION.md](PRESENTACION.md): historias de usuario y tablas.
- [CUMPLIMIENTO-Y-ROLES.md](CUMPLIMIENTO-Y-ROLES.md): normas y permisos por rol.
- [DESPLIEGUE.md](DESPLIEGUE.md): cómo se publicó (Atlas, Cloudinary, Render, Vercel, APK).
- [RESPALDOS.md](RESPALDOS.md): respaldo diario cifrado.

## Capturas

| | |
|---|---|
| Portada con la canasta 3D ![](capturas/portada-canasta-3d.png) | Tablero con gráficas ![](capturas/tablero-todos-los-graficos.png) |
| Mapa de Bolivia y red de organizaciones ![](capturas/mapa-bolivia-y-red.png) | Recorrido 3D de un alimento ![](capturas/recorrido-3d.png) |
| Registro con ubicación ![](capturas/registro-paso1-escritorio.png) | Informes ![](capturas/informes-pastel-y-campo-ubicacion.png) |
| Panel de avisos ![](capturas/avisos.png) | Mensajes con el Banco ![](capturas/mensajes.png) |
| Ficha del donante ![](capturas/ficha.png) | Modo oscuro ![](capturas/oscuro-donaciones.png) |
| Móvil: registro ![](capturas/registro-paso1-celular.png) | Móvil: certificado en PDF ![](capturas/certificado-movil-ejemplo.png) |

## Cómo generar el APK

```powershell
cd apps/mobile
npm install
npx eas-cli@latest login
npx eas-cli@latest build -p android --profile preview
```

El perfil `preview` de `eas.json` ya apunta a la API publicada. Al terminar, EAS da un enlace para descargar el APK: pégalo en la tabla de enlaces.
