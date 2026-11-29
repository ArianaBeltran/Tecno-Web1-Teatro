# Guía de la defensa técnica (12 a 15 minutos)

Estructura según la ficha de evaluación de la Unidad III. Antes de empezar:

- [ ] Abrir la URL de GitHub Pages en el celular o con DevTools en modo 360 px.
- [ ] Borrar el localStorage del sitio (DevTools → Application → Storage → *Clear site data*) para mostrar el flujo completo desde cero.
- [ ] Si las funciones de Supabase ya pasaron, ejecutar `supabase/actualizar-funciones.sql`.
- [ ] Tener VS Code abierto en el proyecto con los archivos de la sección 3.

---

## 1. Introducción · 1 min

> “Somos el equipo del **Portal Web Teatro UCB**. La compañía de teatro necesita difundir su cartelera, vender butacas sin filas en boletería y mostrar su archivo histórico. Construimos una **SPA en React** que consume una **API REST** y funciona desde el celular.”

## 2. Live demo · 5 min (recorrido sugerido)

1. **Inicio** → telón animado, próximas funciones (vienen de la API).
2. **Cartelera** → indicador “Cartelera en vivo”, filtro *Comedia*, búsqueda “lorca”. Mostrar que la URL cambia y que no se recarga la página.
3. **Ficha de Hamlet** → reproducir el avance y señalar las funciones finalizadas.
4. **Reservas** → elegir 7 butacas (aparece el mensaje del límite), ver el total. Pulsar *Ingresar y confirmar* → crear cuenta → vuelve con las butacas guardadas → confirmar → código `TUCB-…`.
5. **Mis reservas** → cancelar con el `<dialog>`.
6. **Galería** → lightbox con flechas del teclado → publicar una reseña.
7. **Talleres** → probar un correo `@gmail.com` (error) y luego uno `@ucb.edu.bo` (éxito): los cupos bajan.
8. **Errores de la API** → DevTools → Network → *Offline* → recargar *Cartelera*: aparece el aviso con la copia guardada y **Reintentar**. Volver a *Online* y reintentar.

## 3. Arquitectura en VS Code · 3 min

| Mostrar | Qué decir |
|---|---|
| `src/App.jsx` | Rutas anidadas con un `Layout` común, ruta dinámica `/cartelera/:slug` y ruta protegida con `RequireAuth`. |
| `src/context/AppProviders.jsx` | Estado global con Context: avisos → sesión → cartelera → reservas. |
| `src/services/apiClient.js` | `fetch` con `async/await`, *timeout* de 8 s, `AbortController` y errores traducidos. |
| `src/hooks/useFetch.js` | Custom hook con los estados `loading / success / error` y `recargar()`. |
| `src/context/ObrasProvider.jsx` | Decide la fuente de datos: API, caché, respaldo o modo local. |
| `src/hooks/useSeleccionButacas.js` | Toda la lógica del mapa fuera del componente: ocupadas, límite, total y persistencia. |
| `src/components/reserva/MapaButacas.jsx` | Componente presentacional. `memo` evita re-renderizar las 96 butacas. |
| `src/hooks/useValidacion.js` | Validación HTML5 nativa reutilizada en 4 formularios. |
| `src/styles/` | CSS modular y mobile-first con `min-width`. |

## 4. Retos y soluciones · 2 min

Elegir 2 o 3 de la tabla “Retos y soluciones” del README. Recomendados:
1. **Migración de JS puro a React** (por qué se hizo y qué se ganó).
2. **Claves de Supabase en el header `apikey`** (bug real resuelto con la documentación).
3. **Resiliencia ante fallos de la API** (caché + respaldo + reintentar).

**Lección aprendida:** separar la lógica en hooks hizo que cambiar la fuente de datos no obligara a tocar ningún componente.

## 5. Preguntas teóricas · 2 a 4 min

**¿Qué es el Virtual DOM?**
Es una representación en memoria de la interfaz. Al cambiar el estado, React genera un nuevo árbol virtual, lo compara con el anterior (*reconciliación* o *diffing*) y aplica en el DOM real solo los cambios mínimos. Por eso las `key` estables son importantes: en el mapa, `key={id}` permite a React saber qué butaca cambió.

**¿Qué son los Hooks? ¿Qué reglas tienen?**
Son funciones que permiten a los componentes funcionales usar estado (`useState`), efectos (`useEffect`), contexto (`useContext`), memorización (`useMemo`, `useCallback`) y referencias (`useRef`). Reglas: se llaman solo en el nivel superior (nunca dentro de `if` o bucles) y solo desde componentes o desde otros hooks. Un **custom hook** es una función `useAlgo` que combina hooks para reutilizar lógica, como `useSeleccionButacas`.

**¿Qué son los Signals? ¿En qué se diferencian de los Hooks?**
Los Signals (Angular, Solid, Preact, Vue con `ref`) son valores reactivos que avisan a quien los lee cuando cambian: la actualización es **granular**, solo se recalcula lo que depende de ese valor, sin volver a ejecutar todo el componente. En React con hooks, un cambio de estado **vuelve a renderizar el componente** y el Virtual DOM decide qué cambiar en el DOM. Los Signals evitan ese render. React lo optimiza con `memo`, `useMemo` y `useCallback`.

**¿Qué es la reactividad?**
Que la interfaz se actualice sola cuando cambian los datos. En la app: al elegir una butaca cambia el estado, y React vuelve a renderizar el mapa, el resumen y el total, sin manipular el DOM a mano.

**¿Cómo manejan la asincronía?**
Con `fetch` y `async/await` en `apiClient.js`. `useFetch` ejecuta la petición en un `useEffect`, guarda `status`, `data` y `error`, y cancela con `AbortController` si el componente se desmonta (evita actualizar un componente que ya no existe). Hay *timeout* de 8 s y manejo de errores con `try/catch`.

**¿Cómo manejan el estado?**
- **Local** (`useState`): selección del lightbox, mensajes y formularios.
- **Global** (Context): sesión, cartelera y reservas, cada uno con su Provider y su hook.
- **En la URL** (`useSearchParams`): filtros y obra/función elegidas.
- **Persistente** (`useLocalStorage`): reservas, sesión, selección, reseñas, inscripciones y caché.

**¿Por qué el workflow copia `index.html` como `404.html`?**
En una SPA solo existe `index.html`. Si el usuario recarga `/cartelera/hamlet`, GitHub Pages buscaría ese archivo y daría 404. Como Pages muestra `404.html` cuando no encuentra una ruta, al ser una copia de `index.html` carga la app y React Router dibuja la vista correcta. Además, la app se compila con `base: /teatro-ucb/` y `BrowserRouter basename` porque vive en una subcarpeta.

**¿Por qué no `useEffect` + `fetch` dentro de cada página?**
Para no repetir la misma petición en cuatro páginas. `ObrasProvider` carga una vez y comparte el resultado por contexto.

---

## Versión 3: preguntas probables sobre las correcciones

**¿Cómo evitan que dos personas compren la misma butaca?**
La compra se hace con la función `crear_reserva` en PostgreSQL (`supabase/schema.sql`). La tabla `reserva_asientos` tiene clave primaria `(funcion_id, asiento)`: si dos compras llegan a la vez, la segunda falla con `unique_violation` y el usuario ve "Una de las butacas elegidas acaba de ser reservada".

**¿Cómo se protege el panel de administración?**
Hay dos capas. En el front, `RequireAuth soloAdmin` oculta las rutas `/admin`. En la base de datos, las políticas **RLS** usan `es_admin()`, así que aunque alguien llame a la API a mano no puede leer reservas ajenas ni editar obras. Nadie puede darse el rol a sí mismo, porque la columna `rol` no se puede actualizar y solo la función `cambiar_rol` (que exige ser admin) la modifica.

**¿Cómo llegan los correos?**
La confirmación de cuenta y la recuperación de contraseña las envía **Supabase Auth** por SMTP de Gmail. Los comprobantes de compra, cancelación e inscripción los envía **EmailJS** (`src/services/emailService.js`) con una plantilla HTML, al usuario y con copia al administrador.

**¿Cómo se generan los PDF?**
Con **jsPDF + autoTable** (`src/services/pdfService.js`). Se cargan con `import()` dinámico (`services/pdf.js`) solo cuando se pulsa el botón, así la página inicial no los descarga. La entrada incluye un **QR** que apunta a `/validar/CODIGO`.

**¿De dónde salen los números de los reportes?**
De funciones puras en `src/utils/reportes.js` (`resumenGeneral`, `ventasPorObra`, `ocupacionPorFuncion`, `ventasPorDia`, `ventasPorZona`, `mejoresClientes`) aplicadas sobre la vista `reservas_detalle`.
