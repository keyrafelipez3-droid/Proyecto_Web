# Cómo subir el avance al repositorio del equipo

El trabajo está en la rama `main` de este repositorio local, con un commit por parte (ver `docs/AVANCE.md`).
Cuando te agreguen como colaboradora al repositorio del equipo, haz esto en PowerShell desde `Desktop\BAB`:

```powershell
git remote add origin https://github.com/<dueño>/<repositorio>.git
git fetch origin
```

**Si el repositorio está vacío:**

```powershell
git push -u origin main
```

**Si el repositorio ya tiene commits (por ejemplo un README):** sube el avance en una rama y abre un pull request:

```powershell
git checkout -b avance/88-por-ciento
git push -u origin avance/88-por-ciento
```

En GitHub: *Compare & pull request* → título `Avance del proyecto (88 %+)` → en la descripción copia el resumen de `docs/AVANCE.md`.

> Nunca subas los archivos `.env`: ya están en `.gitignore`. Las claves de Atlas y Cloudinary se comparten por mensaje privado.
