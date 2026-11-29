import { createClient } from '@supabase/supabase-js';
import { API_CONFIGURADA, SUPABASE_KEY, SUPABASE_URL } from '../config/env.js';

/**
 * Cliente único de Supabase para toda la app (null si falta el .env).
 * Guarda la sesión en localStorage y la renueva automáticamente.
 */
export const supabase = API_CONFIGURADA
  ? createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: 'teatroUCB.auth' },
    })
  : null;

/** Lanza un error claro si la app no tiene Supabase configurado. */
export function requerirSupabase() {
  if (!supabase) {
    throw new Error('Supabase no está configurado. Completa el archivo .env (ver GUIA-CONFIGURACION.md).');
  }
  return supabase;
}

const TRADUCCIONES = [
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/email not confirmed/i, 'Aún no confirmaste tu correo. Revisa tu bandeja de Gmail (y la carpeta Spam).'],
  [/user already registered/i, 'Ya existe una cuenta con ese correo. Inicia sesión.'],
  [/password should be at least/i, 'La contraseña debe tener al menos 8 caracteres.'],
  [/rate limit|too many requests|security purposes/i, 'Demasiados intentos seguidos. Espera un minuto y vuelve a intentar.'],
  [/failed to fetch|network/i, 'No hay conexión con el servidor. Revisa tu internet.'],
  [/jwt expired/i, 'Tu sesión expiró. Vuelve a iniciar sesión.'],
  [/row-level security|permission denied/i, 'No tienes permiso para realizar esta acción.'],
  [/duplicate key.*inscripciones/i, 'Este correo ya está inscrito en este taller.'],
  [/duplicate key.*obras_slug|duplicate key.*obras_nombre/i, 'Ya existe una obra con ese nombre.'],
  [/duplicate key.*funciones/i, 'Esa obra ya tiene una función en esa fecha y hora.'],
  [/duplicate key.*resenas/i, 'Esa reserva ya tiene una reseña.'],
  [/violates foreign key.*reservas/i, 'No se puede borrar: hay reservas asociadas. Desactívala en su lugar.'],
];

/** Convierte un error de Supabase/Postgres en un mensaje en español para el usuario. */
export function traducirError(error) {
  const mensaje = error?.message ?? String(error ?? 'Error desconocido');
  const encontrado = TRADUCCIONES.find(([patron]) => patron.test(mensaje));
  return new Error(encontrado ? encontrado[1] : mensaje);
}

/** Ejecuta una consulta de Supabase y devuelve `data` o lanza un error traducido. */
export async function ejecutar(consulta) {
  const { data, error } = await consulta;
  if (error) throw traducirError(error);
  return data;
}
