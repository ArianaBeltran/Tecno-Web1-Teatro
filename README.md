# 🎭 Portal Web Teatro UCB

**Single Page Application en React** para la Compañía de Teatro UCB: cartelera con avances en video, reserva de butacas en un mapa interactivo, archivo histórico con reseñas e inscripción a talleres.

> Proyecto 4 · Tecnologías Web I (SIS-214) · Unidad III: Aplicaciones Web SPA · Universidad Católica Boliviana “San Pablo”, La Paz

| | |
|---|---|
| 🌐 **Demo** | https://noelcondori-cloud.github.io/teatro-ucb/ |
| 📦 **Repositorio** | https://github.com/ArianaBeltran/Tecno-Web1-Teatro |
| 🧑‍🏫 **Docente** | Ing. M.Sc. Miguel Angel Pacheco Arteaga |

**Equipo:** Ilsen Ariana Beltrán Soliz · Christian López · Noel Fernando Condori Quispe

---

## Contenido

1. [Requerimientos implementados](#1-requerimientos-implementados)
2. [Stack tecnológico](#2-stack-tecnológico)
3. [Arquitectura](#3-arquitectura)
4. [Rutas](#4-rutas)
5. [Custom Hooks](#5-custom-hooks)
6. [Consumo de la API REST](#6-consumo-de-la-api-rest)
7. [Persistencia](#7-persistencia)
8. [UI/UX, responsive y accesibilidad](#8-uiux-responsive-y-accesibilidad)
9. [Instalación y ejecución](#9-instalación-y-ejecución)
10. [Despliegue en la nube](#10-despliegue-en-la-nube)
11. [Retos y soluciones](#11-retos-y-soluciones)
12. [Limitaciones conocidas](#12-limitaciones-conocidas)

Documentación adicional: **[Guía de configuración (Supabase + Gmail)](GUIA-CONFIGURACION.md)** · [Historias de usuario](docs/historias-usuario.md) · [Guía de la defensa técnica](docs/defensa.md)

## ✨ Versión 3 — correcciones de la revisión docente

| Observación | Implementación |
|---|---|
| Mejorar gestión de reportes | Panel `/admin` con indicadores (ingresos, entradas, ocupación, cancelaciones), gráficos por día/obra/función, ventas por zona, mejores clientes, filtros por periodo y obra, y listado de reservas con búsqueda, paginación y cancelación. |
| Exportación a PDF | Reportes en PDF (jsPDF + autoTable) y Excel/CSV desde cada sección del panel. Entrada del usuario en PDF con **código QR** que abre `/validar/:codigo`. |
| Carga de obras | CRUD de obras en `/admin/obras` con subida de póster, banner y avance a **Supabase Storage**, gestión de funciones y carga rápida de fin de semana. |
| Correo para usuarios | Confirmación de cuenta y recuperación de contraseña (**Supabase Auth**), comprobante de compra, cancelación e inscripción (**EmailJS desde Gmail**), con copia al administrador. |
| Base de datos propia | `supabase/schema.sql`: perfiles con roles, obras, funciones, reservas atómicas (`crear_reserva` evita la doble venta de una butaca), reseñas, inscripciones, vista de reportes y RLS. |
| Diseño | Estilo boletería en línea: buscador, categorías, carrusel de destacados, tarjetas con fecha y botón **Comprar**, ficha de la obra con compra lateral, y pósters, banners y avances propios en `public/media`. |

---

## 1. Requerimientos implementados

| RF | Módulo | Implementación |
|---|---|---|
| **RF-01** | Cartelera teatral | Obras desde la API REST, fechas de función con `<time>`, sinopsis en acordeón `<details>`, dramaturgo, **avance en video** (`<video>`), filtro por género y búsqueda en tiempo real. El filtro se guarda en la URL (`/cartelera?genero=drama&q=lorca`). Ficha por obra en `/cartelera/:slug`. |
| **RF-02** | Reserva y mapa de sillas | Mapa gráfico de 96 butacas (3 zonas y precios) con estados **Disponible / Ocupada / Seleccionada**, máximo 6 por reserva, total dinámico, código de reserva (`TUCB-XXXXXXXX`), “Mis reservas” con cancelación. |
| **RF-03** | Galería y obras pasadas | Imágenes adaptativas con `<picture>` (WebP/JPG), visor *lightbox* con `<dialog>` y teclado, y reseñas del público (solo con una reserva confirmada, una por reserva). |
| **RF-04** | Talleres y convocatorias | Tarjetas con cupos en tiempo real e inscripción en **ventana modal nativa `<dialog>`**, con validación HTML5: correo `@ucb.edu.bo`, teléfono boliviano, edad y control de duplicados. |

Estética exigida por el pliego: fondo nocturno `#121212`, telón borgoña `#800020` y dorado `#D4AF37`, con acordeones `<details>/<summary>`.

## 2. Stack tecnológico

| Capa | Tecnología |
|---|---|
| UI | **React 19** (componentes funcionales y hooks) |
| Enrutamiento | **React Router 7** (`BrowserRouter`, rutas anidadas, rutas dinámicas y protegidas) |
| Build / dev server | **Vite 6** |
| Datos | **Supabase** (PostgreSQL + PostgREST + Auth + Storage) con `@supabase/supabase-js` |
| Correo | **Supabase Auth** (cuentas) y **EmailJS** (compras, cancelaciones, talleres) desde Gmail |
| PDF / QR | **jsPDF** + **jspdf-autotable** + **qrcode** (cargados solo al exportar) |
| Estado global | Context API + custom hooks |
| Persistencia | `localStorage` (reservas, sesión, selección, reseñas, inscripciones, caché) |
| Estilos | CSS3 modular con Custom Properties, Flexbox, Grid y Media Queries (mobile-first) |
| Seguridad local | Web Crypto API (PBKDF2-SHA-256) para las contraseñas de demostración |
| Despliegue | **GitHub Pages** con GitHub Actions |

## 3. Arquitectura

```
Tecno-Web1-Teatro/
├── index.html                 # Punto de entrada HTML (Vite)
├── vite.config.js
├── .github/workflows/         # Publicación automática en GitHub Pages
├── .env.example               # Variables de entorno de la API
├── public/                    # Archivos estáticos (imágenes, videos, favicon)
├── supabase/                  # schema.sql y script para reprogramar funciones
├── docs/                      # Historias de usuario y guía de defensa
└── src/
    ├── main.jsx               # Monta <App/> con Router y Providers
    ├── App.jsx                # Mapa de rutas
    ├── config/                # Variables de entorno y reglas de negocio
    ├── services/              # Capa de datos: apiClient, obrasService, authService, storage
    ├── context/               # Providers: Auth, Obras (API), Reservas, Toast
    ├── hooks/                 # Custom hooks reutilizables
    ├── components/
    │   ├── layout/            # Header, Footer, Layout
    │   ├── ui/                # Modal, ConfirmDialog, estados (carga/error/vacío), encabezados
    │   ├── auth/              # RequireAuth (ruta protegida)
    │   ├── obras/             # ObraCard, Filtros, TrailerObra, EstadoCartelera…
    │   ├── reserva/           # MapaButacas, ResumenReserva, SelectorFuncion, TicketCard
    │   ├── galeria/           # ImagenAdaptativa, Lightbox, FormularioResena, Estrellas
    │   └── talleres/          # TallerCard, ModalInscripcion
    ├── pages/                 # Una página por ruta
    ├── data/                  # Contenido estático y cartelera de respaldo
    ├── utils/                 # Fechas, textos y lógica de butacas (funciones puras)
    └── styles/                # variables · base · layout · components · pages
```

**Flujo de datos:**

```mermaid
flowchart LR
  API[(API REST<br/>Supabase)] -->|fetch + AbortController| S[services/obrasService]
  S --> F[useFetch]
  F --> OP[ObrasProvider]
  LS[(localStorage)] <--> ULS[useLocalStorage]
  ULS --> OP
  ULS --> RP[ReservasProvider]
  ULS --> AP[AuthProvider]
  OP -->|useObras| P1[Cartelera / Detalle / Inicio]
  OP -->|useObras| P2[Reserva]
  RP -->|useReservas + useSeleccionButacas| P2
  RP --> P3[Mis reservas]
  AP -->|useAuth| P2
  AP --> P3
```

Principios aplicados:

- **Separación de responsabilidades:** las páginas componen; los componentes dibujan; los hooks contienen la lógica; los servicios hablan con la API y el navegador; las utilidades son funciones puras.
- **Una sola petición para toda la app:** `ObrasProvider` carga la cartelera una vez y la comparten Inicio, Cartelera, Detalle y Reservas.
- **Estado en la URL:** filtros y obra/función de la reserva viven en los *query params*, así que los enlaces se pueden compartir y el botón “atrás” funciona.

## 4. Rutas

| Ruta | Página | Notas |
|---|---|---|
| `/` | `HomePage` | Hero con telón, próximas funciones y accesos rápidos |
| `/cartelera` | `CarteleraPage` | Filtro `?genero=` y búsqueda `?q=` |
| `/cartelera/:slug` | `ObraDetallePage` | Ruta dinámica: avance en video y funciones |
| `/reservas` | `ReservaPage` | `?obra=&funcion=`. Pide sesión solo al confirmar |
| `/mis-reservas` | `MisReservasPage` | **Protegida** con `RequireAuth` |
| `/galeria` | `GaleriaPage` | Galería, lightbox y reseñas |
| `/talleres` | `TalleresPage` | Inscripción en `<dialog>` |
| `/ingresar` | `LoginPage` | Ingreso, registro con confirmación por correo y recuperación |
| `/restablecer` | `RestablecerPage` | Nueva contraseña desde el enlace del correo |
| `/validar/:codigo` | `ValidarPage` | Destino del QR de la entrada |
| `/admin` … | `AdminLayout` + páginas | **Solo admin**: resumen, reservas, obras, usuarios, talleres, correo (carga diferida con `React.lazy`) |
| `*` | `NotFoundPage` | 404 “Telón cerrado” |

## 5. Custom Hooks

| Hook | Responsabilidad |
|---|---|
| `useFetch(peticion)` | Ciclo de vida de una petición asíncrona: `loading → success / error`, cancelación con `AbortController` y `recargar()` |
| `useLocalStorage(clave, inicial)` | `useState` persistente y sincronizado entre pestañas |
| `useObras()` · `useReservas()` · `useAuth()` · `useToast()` | Acceso tipado a cada contexto global (en `useContexto.js`) |
| `useSeleccionButacas(funcionId)` | Lógica del mapa: ocupadas, selección persistente, límite de 6 y total |
| `useValidacion(mensajes)` | Validación con la Constraint Validation API nativa y mensajes en español |
| `useResenas()` | Reseñas, promedio y reservas que todavía pueden reseñarse |
| `useTalleres()` | Cupos disponibles e inscripción sin duplicados |
| `useDialogo(abierto, alCerrar)` | Control declarativo de `<dialog>` (`showModal`, Esc, clic fuera) |
| `useScrollDirection()` | Oculta el header al bajar y muestra “volver arriba” |
| `useContador(meta)` | Animación numérica que respeta `prefers-reduced-motion` |
| `useDocumentTitle(titulo)` | Título de pestaña por ruta |

## 6. Consumo de la API REST

```
GET {VITE_SUPABASE_URL}/rest/v1/obras
    ?select=id,nombre,genero,autor,sinopsis,funciones(id,fecha_hora)
    &activo=eq.true&order=nombre.asc
Header: apikey: <clave publishable>
```

- La clave *publishable* va **solo** en el header `apikey`: las claves nuevas de Supabase no son JWT y se rechazan en `Authorization`. Las políticas RLS de `supabase/schema.sql` permiten únicamente lectura pública de `obras` y `funciones`.
- `apiClient.getJson()` corta la petición a los **8 s**, la cancela si el componente se desmonta y convierte cada fallo (red, tiempo agotado, 401/403, 5xx) en un `ApiError` con un mensaje claro para el usuario.
- **Estados visibles en la interfaz:**

| Situación | Lo que ve el usuario |
|---|---|
| Primera carga | Esqueletos de tarjetas / spinner |
| Éxito | “● Cartelera en vivo · actualizada a las hh:mm” |
| Recargando con datos guardados | “Actualizando la cartelera…” |
| Error con caché | Aviso + última cartelera guardada + botón **Reintentar** |
| Error sin caché | Aviso + cartelera de respaldo incluida + **Reintentar** |
| Sin `.env` | “Modo demostración” con datos locales |

## 7. Persistencia

| Dónde | Qué se guarda |
|---|---|
| **Supabase (PostgreSQL)** | Obras, funciones, reservas y butacas ocupadas, perfiles y roles, reseñas, inscripciones |
| **Supabase Storage** (`media`) | Pósters, banners y avances subidos desde el panel |
| `localStorage` `teatroUCB.auth` | Sesión de Supabase Auth (la renueva automáticamente) |
| `localStorage` `teatroUCB.cacheObras.v3` | Última cartelera válida (respaldo sin conexión) |
| `localStorage` `teatroUCB.seleccion.v3` | Butacas elegidas antes de iniciar sesión |

## 8. UI/UX, responsive y accesibilidad

- **Mobile-first desde 360 px:** los estilos base son para móvil y se amplían con `min-width` en 600, 768 y 960 px. El mapa de 12 butacas por fila calcula su tamaño con `clamp()` para entrar completo en 360 px.
- **Feedback completo:** avisos *toast* de éxito, error e información; mensajes de validación por campo; estados de carga, vacío y error; confirmaciones con `<dialog>` en lugar de `confirm()`.
- **Accesibilidad:** HTML5 semántico (`header`, `nav`, `main`, `section`, `article`, `aside`, `footer`), un `<h1>` por ruta, enlace “Saltar al contenido”, foco gestionado al cambiar de ruta, `aria-pressed` en butacas y filtros, `aria-live` en resultados, `aria-invalid` y `aria-describedby` en formularios, navegación por teclado y `prefers-reduced-motion`.
- **Estilos modulares:** `variables.css` (tokens) → `base.css` → `layout.css` → `components.css` → `pages.css`, unificados en `styles/index.css`.

## 9. Instalación y ejecución

Requisitos: **Node.js 20 o superior** y npm.

```bash
git clone https://github.com/ArianaBeltran/Tecno-Web1-Teatro.git
cd Tecno-Web1-Teatro
npm install
cp .env.example .env      # en Windows: copy .env.example .env
npm run dev               # http://localhost:5173
```

| Script | Acción |
|---|---|
| `npm run dev` | Servidor de desarrollo con recarga en caliente |
| `npm run build` | Compilación optimizada en `dist/` |
| `npm run preview` | Sirve `dist/` para probar la versión de producción |

## 10. Despliegue en la nube (GitHub Pages)

El workflow `.github/workflows/deploy.yml` compila y publica la app en **GitHub Pages** en cada `git push` a `main`:

1. **Settings → Pages → Source:** *GitHub Actions*.
2. **Settings → Secrets and variables → Actions → Variables:** las mismas variables del `.env` (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_EMAILJS_*`, `VITE_ADMIN_EMAIL`).
3. El workflow compila con `BASE_PATH=/teatro-ucb/` (la app vive en una subcarpeta) y copia `index.html` como `404.html`, de modo que recargar `/cartelera/hamlet` o abrir el enlace de un correo no da 404.
4. En Supabase → *Authentication → URL Configuration* agregar la URL pública como *Site URL* y en *Redirect URLs*.

Detalle paso a paso: [GUIA-CONFIGURACION.md](GUIA-CONFIGURACION.md#6-publicar-en-github-pages-gratis).

**Base de datos:** si las funciones de Supabase ya pasaron, ejecutar `supabase/actualizar-funciones.sql` en el SQL Editor de Supabase para programar los próximos fines de semana.

## 11. Retos y soluciones

| Reto | Solución |
|---|---|
| La versión anterior era HTML/JS puro (1 400 líneas en un archivo) y no cumplía la Unidad III | Migración a React con componentes, custom hooks, Context y React Router |
| Las claves `sb_publishable_` fallaban al enviarlas como `Bearer` | Se envían solo en el header `apikey` (documentación de Supabase) |
| Si la API falla, la demo queda vacía | Caché en localStorage + cartelera de respaldo + botón Reintentar |
| Los filtros de género no coincidían con la base de datos (“drama” vs “tragedia”) | Los chips se generan a partir de los datos recibidos |
| Al iniciar sesión se perdían las butacas elegidas | La selección se guarda en localStorage y la ruta de origen viaja en `location.state` |
| 12 butacas por fila no entraban en 360 px | Tamaño de butaca con `clamp()` y variables CSS |
| Los `<dialog>` dentro de secciones claras heredaban colores de papel | Variables CSS redefinidas en `.modal` |
| Los avances de video del repositorio pesaban 0 bytes | Avances de muestra en MP4 H.264 (~70 KB) y póster |
| `js/local-auth.js` nunca se subió a Git y el sitio publicado fallaba al iniciar | Autenticación reescrita como `authService` + `AuthProvider` dentro del repositorio |

## 12. Limitaciones conocidas

- EmailJS envía desde el navegador (plan gratuito: 200 correos/mes). Para alto volumen convendría una Edge Function de Supabase.
- Los pósters, banners y avances de `public/media` son **piezas ilustrativas** generadas para el proyecto: se reemplazan desde `/admin/obras` subiendo los reales.
- Sin `.env` la app funciona en **modo demostración** (cartelera local, sin cuentas ni compras).

---

Proyecto académico — Tecnologías Web I (SIS-214), UCB San Pablo, La Paz, 2026.
