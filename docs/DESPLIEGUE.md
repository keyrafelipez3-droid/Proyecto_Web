# Publicar el sistema en internet

Orden recomendado: **1. Base de datos → 2. API → 3. Web → 4. App móvil.** Todo con planes gratuitos.

| Pieza | Servicio | Dirección de ejemplo |
|---|---|---|
| Base de datos | MongoDB Atlas (M0, São Paulo) | `cluster0.xxxx.mongodb.net` |
| Fotos y documentos | Cloudinary | `res.cloudinary.com/...` |
| API | Render | `https://bab-api-gb1o.onrender.com/api` |
| Web | Vercel | `https://bab-web.vercel.app` |
| Móvil | Expo Go / EAS Build | APK para Android |

## 1. MongoDB Atlas

1. Clúster **Cluster0** (ya creado), usuario de base de datos `bab_api` con contraseña generada.
2. **Network Access → Add IP Address**: tu IP para desarrollar. Para Render agrega `0.0.0.0/0` (Render no tiene IP fija en el plan gratis); la base sigue protegida por usuario y contraseña.
3. Cadena de conexión: `mongodb+srv://bab_api:<clave>@cluster0.xxxx.mongodb.net/bab?retryWrites=true&w=majority`.
4. Carga los datos iniciales una sola vez desde tu PC: en `apps/api`, con la cadena en `.env`, corre `npm run seed`.

## 2. Cloudinary

1. Crea la cuenta gratis en cloudinary.com.
2. En **Dashboard** copia *Cloud name*, *API Key* y *API Secret*.
3. En producción es obligatorio: Render borra los archivos del disco en cada reinicio, así que sin Cloudinary las fotos se perderían.

## 3. API en Render

1. Entra a render.com con tu cuenta de GitHub → **New → Blueprint** → elige el repositorio. Render lee `render.yaml`.
2. Completa las variables secretas:
   - `MONGODB_URI`: la cadena de Atlas.
   - `CORS_ORIGINS`: la dirección de la web en Vercel (por ejemplo `https://bab-web.vercel.app`).
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`.
   - `JWT_SECRET` lo genera Render solo.
3. Al terminar, prueba `https://<tu-api>.onrender.com/api/salud` → debe decir `"estado": "ok"`. Swagger queda en `/docs`.

> En el plan gratis la API "duerme" tras 15 minutos sin uso; la primera petición tarda unos 50 segundos en despertarla.

## 4. Web en Vercel

1. vercel.com → **Add New → Project** → elige el repositorio.
2. **Root Directory:** `apps/web` (Vercel detecta Next.js solo).
3. Variable de entorno: `NEXT_PUBLIC_API_URL = https://<tu-api>.onrender.com/api`.
4. **Deploy**. Luego vuelve a Render y pon esa dirección en `CORS_ORIGINS`.

## 5. App móvil

- **Para la demo:** en `apps/mobile/.env` pon `EXPO_PUBLIC_API_URL=https://<tu-api>.onrender.com/api`, corre `npx expo start` y escanea el QR con Expo Go.
- **APK instalable:** `npx eas-cli@latest build -p android --profile preview` (necesita cuenta gratuita de Expo).

## 6. Antes de usarlo con datos reales

1. Entra como `admin@bab.bo` y **cambia las contraseñas** de los usuarios de prueba, o desactívalos y crea los reales.
2. Revisa en **Usuarios** que cada persona tenga el rol correcto.
3. Haz una donación, una entrega y un informe de prueba, y luego desactiva esos registros.
