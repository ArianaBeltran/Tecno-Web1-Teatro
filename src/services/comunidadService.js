import { ejecutar, requerirSupabase, supabase } from './supabase.js';

/* ---------------- Reseñas (RF-03) ---------------- */

export async function listarResenas() {
  if (!supabase) return [];
  const filas = await ejecutar(
    supabase.from('resenas').select('id,reserva_id,usuario_id,obra,nombre,calificacion,texto,created_at').order('created_at', { ascending: false }).limit(60),
  );
  return filas.map((r) => ({ ...r, fecha: r.created_at }));
}

export async function publicarResena({ reserva, usuarioId, calificacion, texto }) {
  const [creada] = await ejecutar(
    requerirSupabase()
      .from('resenas')
      .insert({ reserva_id: reserva.id, usuario_id: usuarioId, obra: reserva.obraNombre, nombre: reserva.nombre, calificacion, texto: texto.trim() })
      .select('id,reserva_id,usuario_id,obra,nombre,calificacion,texto,created_at'),
  );
  return { ...creada, fecha: creada.created_at };
}

export async function eliminarResena(id) {
  await ejecutar(requerirSupabase().from('resenas').delete().eq('id', id));
}

/* ---------------- Talleres (RF-04) ---------------- */

/** { tallerId: inscritos } */
export async function cuposTalleres() {
  if (!supabase) return {};
  const filas = await ejecutar(supabase.rpc('cupos_talleres'));
  return Object.fromEntries(filas.map((f) => [f.taller_id, Number(f.inscritos)]));
}

export async function inscribirTaller(datos) {
  await ejecutar(requerirSupabase().from('inscripciones').insert(datos));
}

export async function listarInscripciones() {
  return ejecutar(requerirSupabase().from('inscripciones').select('*').order('created_at', { ascending: false }));
}

export async function eliminarInscripcion(id) {
  await ejecutar(requerirSupabase().from('inscripciones').delete().eq('id', id));
}
