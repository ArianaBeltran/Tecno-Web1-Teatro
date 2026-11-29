import { URL_SITIO } from '../config/env.js';
import { ejecutar, requerirSupabase, supabase, traducirError } from './supabase.js';

/**
 * Autenticación con Supabase Auth.
 * - Al registrarse, Supabase envía un correo de confirmación al Gmail del usuario.
 * - Las contraseñas las guarda Supabase cifradas (bcrypt); la app nunca las ve.
 * - El rol (usuario / admin) vive en la tabla `perfiles`.
 */

async function lanzarSiError(promesa) {
  const { data, error } = await promesa;
  if (error) throw traducirError(error);
  return data;
}

export async function registrarCuenta({ nombre, email, password, telefono }) {
  const db = requerirSupabase();
  const data = await lanzarSiError(
    db.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        data: { nombre: nombre.trim().replace(/\s+/g, ' '), telefono: telefono?.trim() || null },
        emailRedirectTo: `${URL_SITIO}/ingresar?confirmado=1`,
      },
    }),
  );
  // Si el correo ya existía, Supabase devuelve un usuario sin identidades.
  if (data.user && data.user.identities?.length === 0) {
    throw new Error('Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.');
  }
  return { requiereConfirmacion: !data.session, usuario: data.user };
}

export async function iniciarSesion({ email, password }) {
  const db = requerirSupabase();
  const data = await lanzarSiError(db.auth.signInWithPassword({ email: email.trim().toLowerCase(), password }));
  return data.user;
}

export async function cerrarSesion() {
  if (supabase) await supabase.auth.signOut();
}

export async function reenviarConfirmacion(email) {
  await lanzarSiError(
    requerirSupabase().auth.resend({
      type: 'signup',
      email: email.trim().toLowerCase(),
      options: { emailRedirectTo: `${URL_SITIO}/ingresar?confirmado=1` },
    }),
  );
}

export async function enviarRecuperacion(email) {
  await lanzarSiError(
    requerirSupabase().auth.resetPasswordForEmail(email.trim().toLowerCase(), {
      redirectTo: `${URL_SITIO}/restablecer`,
    }),
  );
}

export async function cambiarPassword(password) {
  await lanzarSiError(requerirSupabase().auth.updateUser({ password }));
}

/** Perfil con rol desde la tabla `perfiles` (si aún no existe, usa los metadatos). */
export async function obtenerPerfil(user) {
  const { data } = await requerirSupabase()
    .from('perfiles')
    .select('id,email,nombre,telefono,rol,activo')
    .eq('id', user.id)
    .maybeSingle();
  return {
    id: user.id,
    email: data?.email || user.email,
    nombre: data?.nombre || user.user_metadata?.nombre || user.email.split('@')[0],
    telefono: data?.telefono || user.user_metadata?.telefono || '',
    rol: data?.rol ?? 'usuario',
  };
}

export async function actualizarPerfil(id, { nombre, telefono }) {
  await ejecutar(requerirSupabase().from('perfiles').update({ nombre, telefono }).eq('id', id));
}

/* ---------------- Administración de usuarios ---------------- */

export async function listarPerfiles() {
  return ejecutar(
    requerirSupabase().from('perfiles').select('id,email,nombre,telefono,rol,activo,created_at').order('created_at', { ascending: false }),
  );
}

export async function cambiarRol(usuarioId, rol) {
  await ejecutar(requerirSupabase().rpc('cambiar_rol', { p_usuario: usuarioId, p_rol: rol }));
}
