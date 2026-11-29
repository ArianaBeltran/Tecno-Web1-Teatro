import { API_CONFIGURADA } from '../config/env.js';
import { SALA } from '../config/constants.js';
import { CONTENIDO_OBRAS, crearCarteleraRespaldo } from '../data/obras.js';
import { normalizar, rutaPublica, slugify } from '../utils/texto.js';
import { ejecutar, requerirSupabase, supabase } from './supabase.js';

const CAMPOS_OBRA =
  'id,slug,nombre,genero,autor,sinopsis,duracion_min,clasificacion,poster_url,banner_url,trailer_url,destacada,activo,created_at';

/** Une el registro de la base de datos con el contenido local de respaldo. */
export function normalizarObra(cruda) {
  const slug = cruda.slug || slugify(cruda.nombre);
  const local = CONTENIDO_OBRAS.find((obra) => obra.slug === slug);

  const vistas = new Set();
  const funciones = (cruda.funciones ?? [])
    .filter((f) => f.fecha_hora && !vistas.has(f.id) && vistas.add(f.id))
    .map((f) => ({ id: String(f.id), fecha: new Date(f.fecha_hora).toISOString(), sala: f.sala || SALA }))
    .sort((a, b) => a.fecha.localeCompare(b.fecha));

  return {
    id: String(cruda.id ?? slug),
    slug,
    nombre: cruda.nombre,
    autor: cruda.autor || local?.autor || 'Autoría por confirmar',
    genero: normalizar(cruda.genero || local?.genero || 'teatro'),
    sinopsis: cruda.sinopsis || local?.sinopsis || 'Sinopsis disponible próximamente.',
    duracionMin: cruda.duracion_min ?? local?.duracionMin ?? null,
    clasificacion: cruda.clasificacion || local?.clasificacion || 'Todo público',
    destacada: Boolean(cruda.destacada ?? local?.destacada),
    activo: cruda.activo ?? true,
    poster: rutaPublica(cruda.poster_url || local?.poster || null),
    banner: rutaPublica(cruda.banner_url || local?.banner || null),
    trailer: rutaPublica(cruda.trailer_url || local?.trailer || null),
    funciones,
  };
}

/** Cartelera incluida en la app (respaldo sin conexión o modo demostración). */
export const obtenerCarteleraRespaldo = () => crearCarteleraRespaldo().map(normalizarObra);

/** Cartelera pública (obras activas con sus funciones). */
export async function obtenerObras({ signal } = {}) {
  if (!API_CONFIGURADA) {
    return { obras: obtenerCarteleraRespaldo(), fuente: 'local', obtenidoEn: new Date().toISOString() };
  }
  let consulta = supabase
    .from('obras')
    .select(`${CAMPOS_OBRA}, funciones(id,fecha_hora,sala)`)
    .eq('activo', true)
    .order('destacada', { ascending: false })
    .order('nombre');
  if (signal) consulta = consulta.abortSignal(signal);
  const datos = await ejecutar(consulta);
  return { obras: datos.map(normalizarObra), fuente: 'api', obtenidoEn: new Date().toISOString() };
}

/* ------------------------------------------------------------------
   Administración (solo rol admin; lo garantiza RLS en la base de datos)
   ------------------------------------------------------------------ */

/** Todas las obras, incluidas las desactivadas. */
export async function listarObrasAdmin() {
  const db = requerirSupabase();
  const datos = await ejecutar(
    db.from('obras').select(`${CAMPOS_OBRA}, funciones(id,fecha_hora,sala)`).order('created_at', { ascending: false }),
  );
  return datos.map(normalizarObra);
}

/** Crea o actualiza una obra. `datos` usa los nombres de columna de la tabla. */
export async function guardarObra(id, datos) {
  const db = requerirSupabase();
  const fila = { ...datos, slug: datos.slug || slugify(datos.nombre) };
  const consulta = id ? db.from('obras').update(fila).eq('id', id) : db.from('obras').insert(fila);
  const [guardada] = await ejecutar(consulta.select(CAMPOS_OBRA));
  return guardada;
}

export async function eliminarObra(id) {
  await ejecutar(requerirSupabase().from('obras').delete().eq('id', id));
}

/** Ventana mínima entre funciones de una misma sala (evita choques de horario). */
const VENTANA_SALA_MS = 2 * 60 * 60 * 1000;

export async function crearFuncion(obraId, fechaIso, sala = SALA) {
  const db = requerirSupabase();
  const momento = new Date(fechaIso).getTime();
  const cercanas = await ejecutar(
    db
      .from('funciones')
      .select('id,fecha_hora')
      .eq('sala', sala)
      .gte('fecha_hora', new Date(momento - VENTANA_SALA_MS).toISOString())
      .lte('fecha_hora', new Date(momento + VENTANA_SALA_MS).toISOString()),
  );
  if (cercanas.length) {
    throw new Error('Ya hay una función en esa sala a menos de 2 horas de ese horario. Elige otra hora.');
  }
  const [funcion] = await ejecutar(
    requerirSupabase().from('funciones').insert({ obra_id: obraId, fecha_hora: fechaIso, sala }).select('id,fecha_hora,sala'),
  );
  return funcion;
}

export async function eliminarFuncion(id) {
  await ejecutar(requerirSupabase().from('funciones').delete().eq('id', id));
}

const TIPOS_PERMITIDOS = {
  imagen: { tipos: ['image/jpeg', 'image/png', 'image/webp'], maxMb: 5 },
  video: { tipos: ['video/mp4', 'video/webm'], maxMb: 50 },
};

/**
 * Sube un póster, banner o avance al bucket público "media" de Supabase Storage
 * y devuelve su URL pública.
 */
export async function subirArchivo(archivo, carpeta, tipo = 'imagen') {
  const regla = TIPOS_PERMITIDOS[tipo];
  if (!regla.tipos.includes(archivo.type)) {
    throw new Error(tipo === 'video' ? 'El avance debe ser un video MP4 o WebM.' : 'La imagen debe ser JPG, PNG o WebP.');
  }
  if (archivo.size > regla.maxMb * 1024 * 1024) {
    throw new Error(`El archivo supera el máximo de ${regla.maxMb} MB.`);
  }
  const db = requerirSupabase();
  const extension = archivo.name.split('.').pop().toLowerCase();
  const ruta = `${carpeta}/${Date.now()}-${slugify(archivo.name.replace(/\.[^.]+$/, ''))}.${extension}`;
  const { error } = await db.storage.from('media').upload(ruta, archivo, { cacheControl: '31536000', upsert: false });
  if (error) throw new Error(`No se pudo subir el archivo: ${error.message}`);
  return db.storage.from('media').getPublicUrl(ruta).data.publicUrl;
}
