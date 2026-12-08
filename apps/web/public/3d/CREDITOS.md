# Recursos 3D

| Archivo | Qué es | Origen | Licencia |
| --- | --- | --- | --- |
| studio.exr | Luz de estudio (HDRI) para la canasta de la portada | Poly Haven, vía el paquete `@pmndrs/assets` (reducido a 512 px) | CC0 1.0 |
| park.exr | Luz de cielo (HDRI) para el recorrido 3D | Poly Haven, vía el paquete `@pmndrs/assets` (reducido a 512 px) | CC0 1.0 |
| aguacate.glb | Palta cortada | Khronos glTF Sample Assets, modelo "Avocado" (Microsoft, 2017), con texturas reducidas a 512 px | CC0 1.0 |
| trabajador.glb | Persona trabajadora con casco y chaleco, animada (Quieto, Caminar, Cargar, Comer, Celebrar) | Modelada por el equipo en Blender; el archivo fuente está en `diseno/blender/trabajador.blend` | Propio |

El resto de la canasta (mimbre, aguayo, frutas, pan, leche) se genera con código en `components/canasta/escena-canasta.ts`.

## Mapa de Bolivia

| Recurso | Fuente | Licencia |
|---|---|---|
| Límites de los 9 departamentos (`components/graficos/bolivia.ts`) | Natural Earth, vía el paquete npm `datamaps` 0.5.10 | Dominio público (Natural Earth) / MIT (datamaps) |
