# Respaldos de la base de datos

**Qué se respalda:** toda la base `bab` de MongoDB Atlas (donaciones, lotes, entregas, constancias, bitácora, usuarios…).
**Cada cuánto:** todos los días a las 03:00 (hora de Bolivia), con el flujo `.github/workflows/respaldo.yml`.
**Dónde queda:** como artefacto de GitHub Actions (pestaña *Actions* → *Respaldo de la base de datos* → la ejecución del día), **cifrado con AES-256** y guardado **30 días**.
**Prueba:** cada respaldo se descifra y se restaura en una base vacía; si la restauración falla, el flujo falla y GitHub avisa por correo.

> Atlas gratis (M0) no tiene copias automáticas: este flujo es el respaldo del sistema. Cumple el principio de “respaldo probado” de la GFN y el resguardo de datos personales (CPE art. 21 y 130).

## Configurar (una sola vez)

En GitHub: *Settings → Secrets and variables → Actions → New repository secret*:

| Secreto | Valor |
|---|---|
| `MONGODB_URI` | La misma cadena de conexión que usa Render (`mongodb+srv://…/bab`). Conviene crear en Atlas un usuario **solo lectura** para el respaldo. |
| `CLAVE_RESPALDO` | Una frase larga (20+ caracteres) que solo conozcan la coordinación y el administrador. **Sin ella el respaldo no se puede abrir.** Guárdala fuera de GitHub. |

En Atlas → *Network Access*, la IP de GitHub Actions cambia: permite `0.0.0.0/0` (ya está así si Render se conecta) o usa un usuario con clave fuerte.

Para probarlo sin esperar: *Actions → Respaldo de la base de datos → Run workflow*.

## Restaurar

1. Descarga el artefacto del día que necesitas y descomprime el `.zip`.
2. Revisa que no se dañó: `sha256sum -c bab-AAAA-MM-DD.sha256`
3. Descifra:
   ```bash
   openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in bab-AAAA-MM-DD.archive.gz.enc -out bab.archive.gz
   ```
   (pide la `CLAVE_RESPALDO`).
4. Restaura (primero en una base de prueba; `--drop` reemplaza las colecciones):
   ```bash
   mongorestore --uri="mongodb+srv://USUARIO:CLAVE@cluster/…" --gzip --archive=bab.archive.gz --drop
   ```
5. Avisa en la bitácora/acta qué día se restauró y por qué.
