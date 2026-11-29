# 🛠️ Guía de configuración · Teatro UCB

Sigue estos pasos **en orden**. Al final tendrás:

- Tu **propia base de datos** en Supabase (obras, funciones, reservas, usuarios, reseñas, talleres).
- **Cuentas reales**: al registrarse, el usuario recibe en su **Gmail** un correo para confirmar la cuenta.
- **Correos de confirmación** de cada compra, cancelación e inscripción, que llegan al usuario y con copia al **administrador**.
- **Panel de administración** (`/admin`) con reportes exportables a **PDF** y Excel, y carga de obras con imágenes y videos.

Tiempo estimado: 25–30 minutos.

---

## 0. Abrir el proyecto en Visual Studio Code

1. Descomprime el `.zip` y abre la carpeta **`Tecno-Web1-Teatro`** con VS Code (*Archivo → Abrir carpeta*).
2. Abre la terminal de VS Code (`Ctrl + ñ` o *Terminal → Nueva terminal*) y ejecuta:

```bash
npm install
```

> Necesitas **Node.js 20 o superior** (https://nodejs.org).

---

## 1. Crear tu base de datos en Supabase

1. Entra a https://supabase.com, inicia sesión con GitHub o con tu Gmail y pulsa **New project**.
   - *Name*: `teatro-ucb` · *Database password*: inventa una y guárdala · *Region*: **South America (São Paulo)**.
2. Espera 1–2 minutos a que el proyecto se cree.
3. Menú izquierdo → **SQL Editor** → **New query**.
4. Abre el archivo `supabase/schema.sql` en VS Code, **copia todo**, pégalo en el editor y pulsa **Run**.
   Debe decir *Success. No rows returned*. Esto crea las tablas, la seguridad (RLS), las funciones, el bucket de archivos `media` y 7 obras de ejemplo con sus funciones.
5. Ve a **Project Settings → API** (o *Data API*) y copia:
   - **Project URL** → en `.env` como `VITE_SUPABASE_URL`
   - **anon public** key → en `.env` como `VITE_SUPABASE_ANON_KEY`

El archivo `.env` ya existe en la carpeta (es una copia de `.env.example`). Solo reemplaza los valores.

### 1.1 Direcciones permitidas (para que funcionen los enlaces de los correos)

**Authentication → URL Configuration**:

- **Site URL**: `http://localhost:5173` (cuando publiques en GitHub Pages, cámbiala por esa dirección; ver paso 6).
- **Redirect URLs** → *Add URL*:
  - `http://localhost:5173/**`
  - `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/**` (cuando publiques)

### 1.2 Confirmación de cuenta por correo

**Authentication → Sign In / Providers → Email**: deja activado **Confirm email**.
Así, cuando alguien se registra, Supabase le envía un correo para confirmar la cuenta.

> ⚠️ El servidor de correo incluido en Supabase solo permite **unos pocos correos por hora** y a veces llegan a Spam.
> Para la defensa, configura tu Gmail como servidor (paso 2).

---

## 2. Que los correos de Supabase salgan desde TU Gmail (recomendado)

### 2.1 Crear una "contraseña de aplicación" en Gmail

1. Entra a https://myaccount.google.com/security y activa la **Verificación en 2 pasos**, si no la tienes.
2. Entra a https://myaccount.google.com/apppasswords, escribe el nombre `Supabase Teatro` y pulsa **Crear**.
3. Copia la clave de 16 letras. Es una contraseña especial: **no** es la de tu Gmail.

### 2.2 Configurar SMTP en Supabase

**Authentication → Emails → SMTP Settings → Enable custom SMTP**:

| Campo | Valor |
|---|---|
| Sender email | `tu-correo@gmail.com` |
| Sender name | `Teatro UCB` |
| Host | `smtp.gmail.com` |
| Port | `587` |
| Username | `tu-correo@gmail.com` |
| Password | la clave de 16 letras del paso 2.1 |

Guarda los cambios. En **Authentication → Rate Limits** puedes subir *Rate limit for sending emails* a 30 por hora.

### 2.3 Plantillas con el diseño del teatro (opcional)

**Authentication → Emails → Templates**:

- *Confirm signup*: pega el contenido de `supabase/plantillas-correo/confirmar-cuenta.html`.
- *Reset Password*: pega el contenido de `supabase/plantillas-correo/recuperar-contrasena.html`.

---

## 3. Correos de compra, cancelación e inscripción (EmailJS + Gmail)

La app usa **EmailJS** para enviar estos correos desde tu Gmail, sin servidor propio. El plan gratuito permite 200 correos al mes.

1. Crea una cuenta en https://www.emailjs.com.
2. **Email Services → Add New Service → Gmail → Connect Account**: elige tu Gmail y acepta los permisos.
   Copia el **Service ID** en `.env` como `VITE_EMAILJS_SERVICE_ID`.
3. **Email Templates → Create New Template** y configúrala como dice `supabase/plantillas-correo/emailjs-plantilla.md`:
   - Subject: `{{subject}}`
   - To Email: `{{to_email}}`
   - Content (en el *Code Editor*): `{{{html}}}`

   Guarda y copia el **Template ID** en `VITE_EMAILJS_TEMPLATE_ID`.
4. **Account → General** → copia la **Public Key** en `VITE_EMAILJS_PUBLIC_KEY`.
5. En `.env`, pon tu correo en `VITE_ADMIN_EMAIL`. Ese correo recibe una copia de cada compra, cancelación e inscripción.

Tu `.env` final se verá así:

```env
VITE_SUPABASE_URL=https://abcdefghijk.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
VITE_EMAILJS_SERVICE_ID=service_ab12cd3
VITE_EMAILJS_TEMPLATE_ID=template_xy98zz1
VITE_EMAILJS_PUBLIC_KEY=AbCdEfGhIjKlMnOp
VITE_ADMIN_EMAIL=tu-correo@gmail.com
VITE_SITE_URL=http://localhost:5173
```

---

## 4. Ejecutar la página

```bash
npm run dev
```

Abre http://localhost:5173.

> Si cambias el archivo `.env`, detén el servidor con `Ctrl + C` y vuelve a ejecutar `npm run dev`.

---

## 5. Convertirte en administrador

1. En la página pulsa **Ingresar → Crear cuenta** y regístrate con tu Gmail.
2. Abre el correo de confirmación y pulsa **Confirmar mi cuenta**.
3. En Supabase → **SQL Editor** ejecuta (con tu correo):

```sql
update public.perfiles set rol = 'admin' where email = 'tu-correo@gmail.com';
```

4. Cierra sesión y vuelve a entrar. Verás el botón **⚙ Panel**, que lleva a `/admin`.
5. Ve a **Panel → Correo y sistema** y pulsa **Enviar prueba** para comprobar que llegan los correos.

Desde **Panel → Usuarios** puedes nombrar a otros administradores (por ejemplo, a tus compañeros) sin usar SQL.

---

## 6. Publicar en GitHub Pages (gratis)

El proyecto ya trae el archivo `.github/workflows/deploy.yml`: cada vez que haces `git push` a `main`, GitHub compila y publica la página automáticamente.

**Una sola vez, en tu repositorio de GitHub:**

1. **Settings → Pages → Build and deployment → Source:** elige **GitHub Actions**.
2. **Settings → Secrets and variables → Actions →** pestaña **Variables → New repository variable**. Agrega una por una (los mismos valores de tu `.env`):

| Name | Value |
|---|---|
| `VITE_SUPABASE_URL` | `https://xxxx.supabase.co` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_...` |
| `VITE_EMAILJS_SERVICE_ID` | `service_...` |
| `VITE_EMAILJS_TEMPLATE_ID` | `template_...` |
| `VITE_EMAILJS_PUBLIC_KEY` | tu public key |
| `VITE_ADMIN_EMAIL` | tu correo |

   (`VITE_SITE_URL` no hace falta: el workflow la calcula sola.)
3. **Actions →** *Publicar en GitHub Pages* **→ Run workflow** (o haz cualquier `git push`).
4. En 1–2 minutos tu página estará en **`https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`**.
5. En **Supabase → Authentication → URL Configuration**:
   - **Site URL:** `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO`
   - **Redirect URLs → Add URL:** `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/**` (deja también la de `localhost`).

> Las claves `VITE_` (publishable de Supabase y public de EmailJS) quedan visibles en la página publicada: están hechas para eso y las protege la seguridad RLS. **Nunca** pongas la *secret key* de Supabase ni la *private key* de EmailJS.

## 7. ¿Qué hace cada observación del docente?

| Observación | Dónde está |
|---|---|
| **Mejorar gestión de reportes** | `/admin` (Resumen): ingresos, entradas, ocupación, cancelaciones, ventas por día, por obra, por función, por zona y mejores clientes. Tiene filtros por periodo y obra. `/admin/reservas`: búsqueda, filtros, paginación y cancelación. |
| **Exportación a PDF** | Botón **Exportar PDF** en cada reporte (resumen, reservas, usuarios, talleres) y **Excel (CSV)**. Cada usuario descarga su **entrada en PDF con código QR**. |
| **Carga de obras** | `/admin/obras`: crear, editar, ocultar, destacar y eliminar obras. Se suben póster, banner y avance en video a Supabase Storage. Funciones una por una o un fin de semana completo con un clic. |
| **Correo para usuarios** | Confirmación de cuenta (Supabase), recuperación de contraseña, comprobante de compra, aviso de cancelación e inscripción a talleres (EmailJS). El administrador recibe copia de todo. |
| **Base de datos propia** | `supabase/schema.sql`: tablas, RLS, funciones RPC seguras (`crear_reserva`, `cancelar_reserva`, `asientos_ocupados`, `cambiar_rol`), vista de reportes y bucket de archivos. |

---

## 8. Problemas frecuentes

| Problema | Solución |
|---|---|
| "Supabase no está configurado" | Revisa que el archivo se llame exactamente `.env` (no `.env.txt`) y reinicia `npm run dev`. |
| No llega el correo de confirmación | Revisa Spam y Promociones. Configura el SMTP de Gmail (paso 2). El servidor por defecto de Supabase envía muy pocos correos por hora. |
| "Correo o contraseña incorrectos" justo después de registrarte | Primero debes confirmar el correo desde tu Gmail. |
| No aparece el botón **Panel** | Ejecuta el `update ... rol = 'admin'` del paso 5, cierra sesión y vuelve a entrar. |
| No llegan los correos de compra | Ve a **Panel → Correo y sistema**: los 4 puntos deben estar en verde. Revisa que la plantilla de EmailJS tenga `{{to_email}}` en *To Email*. |
| Error al subir imágenes | Vuelve a ejecutar `schema.sql`: crea el bucket `media` y sus permisos. Tu usuario debe ser admin. |
| Las funciones ya pasaron | Ejecuta `supabase/actualizar-funciones.sql` o agrega funciones desde **Panel → Obras → Funciones**. |
| El enlace del correo abre `localhost` en el celular | Cambia `VITE_SITE_URL` y la *Site URL* de Supabase por tu URL de GitHub Pages. |
