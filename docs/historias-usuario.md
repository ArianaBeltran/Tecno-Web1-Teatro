# Historias de usuario — Portal Web Teatro UCB

Formato oficial: **Plantilla A** del pliego de proyectos SIS-214. Criterios de aceptación en Gherkin (Dado / Cuando / Entonces).

---

### HU-01 · Explorar la cartelera
**Como** espectador **quiero** ver las obras en cartelera con sus fechas, dramaturgo y sinopsis **para** decidir a qué función asistir.

**Criterios de aceptación**
- **Dado que** el usuario se encuentra en la pantalla *Cartelera*,
- **cuando** la página termina de cargar los datos de la API,
- **entonces** el sistema muestra una tarjeta por obra con género, autor, próxima función, fechas (`<time>`) y sinopsis en un acordeón `<details>`.
- **Dado que** la API no responde, **cuando** se carga la cartelera, **entonces** se muestra un aviso con el motivo, la última cartelera guardada (o la de respaldo) y un botón **Reintentar**.

**Validaciones de interfaz:** esqueletos durante la carga e indicador “Cartelera en vivo” al cargar con éxito. Las funciones pasadas aparecen tachadas.

---

### HU-02 · Filtrar y buscar obras
**Como** espectador **quiero** filtrar por género y buscar por título o autor **para** encontrar rápido la obra que me interesa.

- **Dado que** el usuario está en *Cartelera*, **cuando** pulsa el chip “Comedia”, **entonces** solo se muestran las comedias, el chip queda marcado (`aria-pressed="true"`) y la URL cambia a `?genero=comedia`.
- **Dado que** escribe “lorca” en el buscador, **cuando** escribe cada letra, **entonces** la lista se filtra en tiempo real, sin importar tildes ni mayúsculas.
- **Dado que** ninguna obra coincide, **entonces** se muestra “Sin resultados” con un botón para ver todas.

**Validaciones de interfaz:** contador de resultados con `aria-live`.

---

### HU-03 · Ver el avance de una obra
**Como** espectador **quiero** ver el avance en video y todas las funciones de una obra **para** conocerla antes de reservar.

- **Dado que** el usuario está en la ficha `/cartelera/hamlet`, **cuando** pulsa reproducir, **entonces** el `<video>` reproduce el avance con controles nativos.
- **Dado que** el video no puede cargarse, **entonces** se muestra el mensaje “El avance estará disponible pronto”.
- **Dado que** la URL corresponde a una obra inexistente, **entonces** se muestra “No encontramos esta obra” con un enlace a la cartelera.

---

### HU-04 · Elegir butacas en el mapa
**Como** espectador **quiero** seleccionar mis butacas en un mapa de la sala **para** saber exactamente dónde me sentaré y cuánto pagaré.

- **Dado que** el usuario está en *Reservas* con una obra y una función elegidas, **cuando** pulsa una butaca disponible, **entonces** esta cambia a “seleccionada” y el resumen actualiza la lista y el total (VIP Bs 80, Platea Bs 60, Balcón Bs 40).
- **Dado que** ya eligió 6 butacas, **cuando** intenta elegir otra, **entonces** el sistema la rechaza con el mensaje “Puedes elegir hasta 6 butacas por reserva”.
- **Dado que** una butaca está ocupada, **entonces** se muestra con ✕ y no puede pulsarse.

**Validaciones de interfaz:** leyenda de colores por zona, `aria-label` descriptivo en cada butaca y selección guardada en localStorage.

---

### HU-05 · Confirmar una reserva
**Como** espectador registrado **quiero** confirmar mi reserva **para** obtener un código que presentaré en boletería.

- **Dado que** el usuario no inició sesión, **cuando** pulsa “Ingresar y confirmar”, **entonces** el sistema lo lleva a */ingresar* y, al iniciar sesión, lo devuelve a la reserva con sus butacas intactas.
- **Dado que** el nombre del asistente contiene números o tiene menos de 3 letras, **cuando** confirma, **entonces** se muestra el error junto al campo (`pattern`, `minlength`).
- **Dado que** los datos son válidos, **cuando** confirma, **entonces** se genera un código `TUCB-XXXXXXXX`, las butacas pasan a “ocupadas” y aparece un aviso de éxito.

---

### HU-06 · Gestionar mis reservas
**Como** espectador **quiero** ver y cancelar mis reservas **para** liberar butacas si no podré asistir.

- **Dado que** el usuario no inició sesión, **cuando** entra a */mis-reservas*, **entonces** se le redirige a */ingresar* (ruta protegida).
- **Dado que** tiene reservas próximas, **cuando** pulsa “Cancelar reserva”, **entonces** se abre un `<dialog>` de confirmación. Al aceptar, la reserva pasa al historial como “Cancelada” y las butacas quedan libres.

---

### HU-07 · Explorar la galería y opinar
**Como** espectador **quiero** ver las producciones pasadas y dejar mi reseña **para** compartir mi experiencia.

- **Dado que** el usuario está en *Galería*, **cuando** pulsa una imagen, **entonces** se abre un visor `<dialog>` que se navega con botones o con las flechas ← → y se cierra con Esc.
- **Dado que** el usuario tiene una reserva confirmada sin reseña, **cuando** envía el formulario sin elegir estrellas o con menos de 10 caracteres, **entonces** se muestran los errores. Con datos válidos, la reseña se publica y el promedio se actualiza.
- **Dado que** no tiene reservas disponibles, **entonces** se le invita a reservar.

**Validaciones de interfaz:** imágenes con `<picture>` (WebP/JPG según el ancho) y contador de caracteres 0/200.

---

### HU-08 · Inscribirse a un taller
**Como** estudiante UCB **quiero** inscribirme a un taller de la compañía **para** formarme y participar en la convocatoria 2027.

- **Dado que** el usuario está en *Talleres*, **cuando** pulsa “Inscribirme”, **entonces** se abre un `<dialog>` modal con el formulario.
- **Dado que** el correo no termina en `@ucb.edu.bo`, el teléfono no tiene 8 dígitos empezando con 6 o 7, o la edad está fuera de 14–99, **cuando** confirma, **entonces** se muestra el error en el campo correspondiente.
- **Dado que** el correo ya está inscrito en ese taller, **entonces** se indica “Este correo ya está inscrito en este taller”.
- **Dado que** los datos son válidos, **entonces** se muestra la confirmación y la barra de cupos se actualiza. Si no quedan cupos, el botón se deshabilita (“Sin cupos”).

**Validaciones de interfaz:** `required`, `pattern`, `type="email"`, `min/max` y la casilla de aceptación obligatoria.
