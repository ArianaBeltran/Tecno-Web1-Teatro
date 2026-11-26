'use strict';

(function () {
  const CONFIG = {
    url: 'https://uahmisoeagczpymobvbx.supabase.co',
    anonKey: 'sb_publishable_IyASQiq3eg8suAEFRJCGGw_8Q2f0o1Z'
  };

  const configured = CONFIG.url.startsWith('https://')
    && !CONFIG.anonKey.startsWith('TU_')
    && Boolean(window.supabase);
  let client = null;

  if (configured) {
    client = window.supabase.createClient(CONFIG.url, CONFIG.anonKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false
      }
    });
  }

  async function obtenerObras() {
    if (!client) return { data: [], error: 'Supabase no está disponible.' };
    const { data, error } = await client
      .from('obras')
      .select('id,nombre,genero,autor,sinopsis,activo,funciones(id,fecha_hora)')
      .eq('activo', true)
      .order('nombre');
    return { data: data || [], error: error?.message || null };
  }

  window.TeatroDatabase = {
    configured,
    obtenerObras
  };
})();
