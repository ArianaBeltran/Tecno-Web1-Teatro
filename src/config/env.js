/**
 * Variables de entorno (Vite solo expone las que empiezan con VITE_).
 * Cópialas en el archivo .env (ver .env.example y GUIA-CONFIGURACION.md).
 */
const leer = (nombre) => (import.meta.env[nombre] ?? '').trim();

// Supabase (base de datos, autenticación y archivos)
export const SUPABASE_URL = leer('VITE_SUPABASE_URL').replace(/\/+$/, '');
export const SUPABASE_KEY = leer('VITE_SUPABASE_ANON_KEY') || leer('VITE_SUPABASE_PUBLISHABLE_KEY');
export const API_CONFIGURADA = Boolean(SUPABASE_URL && SUPABASE_KEY);

// EmailJS (correos de confirmación enviados desde tu Gmail)
export const EMAILJS = {
  serviceId: leer('VITE_EMAILJS_SERVICE_ID'),
  templateId: leer('VITE_EMAILJS_TEMPLATE_ID'),
  publicKey: leer('VITE_EMAILJS_PUBLIC_KEY'),
};
export const CORREO_CONFIGURADO = Boolean(EMAILJS.serviceId && EMAILJS.templateId && EMAILJS.publicKey);

// Correo del administrador: recibe copia de cada reserva, cancelación e inscripción.
export const CORREO_ADMIN = leer('VITE_ADMIN_EMAIL');

// URL pública del sitio (para los enlaces de los correos). En local: http://localhost:5173
export const URL_SITIO = (
  leer('VITE_SITE_URL') || (typeof window !== 'undefined' ? `${window.location.origin}${import.meta.env.BASE_URL}` : '')
).replace(/\/+$/, '');
