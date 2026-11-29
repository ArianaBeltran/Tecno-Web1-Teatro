import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  cerrarSesion,
  iniciarSesion,
  obtenerPerfil,
  registrarCuenta,
} from '../services/authService.js';
import { supabase } from '../services/supabase.js';
import { AuthContext } from './contexts.js';

/**
 * Sesión del usuario con Supabase Auth.
 * `usuario` = { id, email, nombre, telefono, rol } o null.
 * `cargando` es true mientras se recupera la sesión guardada al abrir la app.
 */
export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [cargando, setCargando] = useState(Boolean(supabase));

  const cargarPerfil = useCallback(async (user) => {
    if (!user) {
      setUsuario(null);
      return null;
    }
    try {
      const perfil = await obtenerPerfil(user);
      setUsuario(perfil);
      return perfil;
    } catch {
      const basico = { id: user.id, email: user.email, nombre: user.user_metadata?.nombre ?? user.email, rol: 'usuario' };
      setUsuario(basico);
      return basico;
    }
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    let activo = true;
    supabase.auth.getSession().then(async ({ data }) => {
      if (!activo) return;
      await cargarPerfil(data.session?.user ?? null);
      if (activo) setCargando(false);
    });
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      if (evento === 'SIGNED_OUT') setUsuario(null);
      // setTimeout evita llamar a Supabase dentro del callback (recomendación oficial).
      if (evento === 'SIGNED_IN' || evento === 'USER_UPDATED') setTimeout(() => cargarPerfil(sesion?.user ?? null), 0);
    });
    return () => {
      activo = false;
      data.subscription.unsubscribe();
    };
  }, [cargarPerfil]);

  const ingresar = useCallback(async (credenciales) => cargarPerfil(await iniciarSesion(credenciales)), [cargarPerfil]);

  const registrar = useCallback(async (datos) => registrarCuenta(datos), []);

  const salir = useCallback(async () => {
    await cerrarSesion();
    setUsuario(null);
  }, []);

  const refrescarPerfil = useCallback(async () => {
    const { data } = await supabase.auth.getUser();
    return cargarPerfil(data.user);
  }, [cargarPerfil]);

  const valor = useMemo(
    () => ({ usuario, cargando, esAdmin: usuario?.rol === 'admin', ingresar, registrar, salir, refrescarPerfil }),
    [usuario, cargando, ingresar, registrar, salir, refrescarPerfil],
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
