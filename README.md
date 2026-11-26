# 🎭 Portal Web Teatro UCB

Proyecto 4 · Tecnologías Web I · Universidad Católica Boliviana

Portal de la Compañía de Teatro UCB para difusión de cartelera, reserva de butacas y archivo histórico.

🔗 **Demo:** https://ArianaBeltran.github.io/teatro-ucb/

## Requerimientos funcionales
| RF | Módulo | Implementación |
|---|---|---|
| RF-01 | Cartelera | Fechas, sinopsis, dramaturgos, avances en video, filtros por género |
| RF-02 | Reserva y mapa de sillas | Reservas guardadas localmente por navegador; no se sincronizan entre dispositivos |
| RF-03 | Galería y obras pasadas | `<picture>` adaptativo (WebP/JPG), lightbox, reseñas del público |
| RF-04 | Talleres y convocatorias | Modal nativo `<dialog>`, validación, control de cupos |

## UI/UX y técnica
- Estética teatral: fondo `#121212`, telón `#800020`, dorado `#D4AF37`
- Acordeón nativo `<details>` / `<summary>`
- HTML5 semántico: `header`, `nav`, `main`, `section`, `article`, `footer`
- CSS3 modular con Custom Properties, Flexbox, Grid y Media Queries
- JavaScript ES6+ (Vanilla), validación con Constraint Validation API
- Accesibilidad: roles ARIA, foco visible, navegación por teclado, `prefers-reduced-motion`

## Estructura
​```
teatro-ucb/
├── index.html
├── 404.html
├── css/  (variables, base, layout, components, styles)
├── js/main.js
├── js/local-auth.js
├── js/database.js
└── assets/ (images, icons, videos)
​```

## Ejecución local
Abrir con la extensión **Live Server** de VS Code.

## Configuración de Supabase
La aplicación usa Supabase únicamente para leer la cartelera pública. La URL y la
clave pública del proyecto están configuradas en `js/database.js`; no se usa
Supabase Auth para iniciar sesión, registrar cuentas ni validar administradores.

### Acceso y administrador
Los usuarios y administradores se registran en el almacenamiento local del navegador.
La primera cuenta creada desde el modo Administrador recibe ese rol; después se
deshabilita el autorregistro de administradores. Las contraseñas se guardan como
hashes, pero el almacenamiento local puede modificarse desde el navegador y no debe
considerarse una protección real ni utilizarse para datos sensibles.

El panel muestra la cartelera remota en modo de solo lectura y no permite guardar
cambios. Las reservas se guardan localmente por navegador; no se sincronizan con
Supabase ni entre dispositivos y no deben usarse para gestionar ventas reales.
Las cuentas antiguas y los datos previamente guardados en Supabase no se eliminan
ni se migran a este navegador.

`schema.sql` conserva la configuración anterior de Supabase Auth, reservas y roles.
No vuelvas a ejecutarlo solo para configurar cuentas locales: esta versión de la app
no utiliza esos mecanismos de autenticación.

## Autora
Ilsen Ariana Beltrán Soliz