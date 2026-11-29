import { CORREO_ADMIN, CORREO_CONFIGURADO, EMAILJS, URL_SITIO } from '../config/env.js';
import { fechaLarga, fechaTabla } from '../utils/fechas.js';
import { formatearBs } from '../utils/texto.js';

/**
 * Correos transaccionales con EmailJS (https://www.emailjs.com).
 * EmailJS envía desde TU cuenta de Gmail sin necesidad de un servidor.
 * La plantilla de EmailJS solo necesita 3 variables:
 *   To Email: {{to_email}}   ·   Subject: {{subject}}   ·   Content (HTML): {{{html}}}
 * (ver GUIA-CONFIGURACION.md, sección 3)
 */
const ENDPOINT = 'https://api.emailjs.com/api/v1.0/email/send';

async function enviar({ para, asunto, html, nombre = '' }) {
  if (!CORREO_CONFIGURADO || !para) return { enviado: false, motivo: 'sin-configurar' };
  const respuesta = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: EMAILJS.serviceId,
      template_id: EMAILJS.templateId,
      user_id: EMAILJS.publicKey,
      template_params: { to_email: para, to_name: nombre, subject: asunto, html, reply_to: CORREO_ADMIN || para },
    }),
  });
  if (!respuesta.ok) {
    const detalle = await respuesta.text().catch(() => '');
    throw new Error(`No se pudo enviar el correo (${respuesta.status}). ${detalle}`.trim());
  }
  return { enviado: true };
}

/** Envía al usuario y, con copia, al administrador. Nunca rompe el flujo de la app. */
async function enviarConCopia(principal, copiaAdmin) {
  const resultados = await Promise.allSettled([
    enviar(principal),
    CORREO_ADMIN && CORREO_ADMIN.toLowerCase() !== principal.para?.toLowerCase() ? enviar({ ...copiaAdmin, para: CORREO_ADMIN }) : null,
  ]);
  const [usuario] = resultados;
  if (usuario.status === 'rejected') {
    console.warn(usuario.reason);
    return { enviado: false, motivo: usuario.reason.message };
  }
  return usuario.value ?? { enviado: false };
}

/* ---------------- Plantilla HTML común (estilos en línea para Gmail) ---------------- */

const escapar = (texto = '') =>
  String(texto).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function fila(etiqueta, valor) {
  return `<tr><td style="padding:6px 0;color:#8a7f6a;font-size:13px;width:140px">${etiqueta}</td><td style="padding:6px 0;color:#2b1a14;font-size:14px;font-weight:bold">${valor}</td></tr>`;
}

function plantilla({ titulo, saludo, intro, filas = [], boton, pie, color = '#800020' }) {
  return `<!doctype html><html><body style="margin:0;background:#f3eee4;font-family:Arial,Helvetica,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f3eee4;padding:24px 0"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:12px;overflow:hidden;border:1px solid #e4d9c3">
<tr><td style="background:#121212;padding:22px 28px;border-bottom:4px solid ${color}">
<span style="font-family:Georgia,serif;font-size:24px;color:#d4af37;font-weight:bold">✦ Teatro UCB</span>
<span style="float:right;color:#b8b2a3;font-size:12px;line-height:30px">Boletería en línea</span></td></tr>
<tr><td style="padding:28px">
<h1 style="margin:0 0 12px;font-family:Georgia,serif;font-size:22px;color:${color}">${titulo}</h1>
<p style="margin:0 0 8px;color:#2b1a14;font-size:15px">${saludo}</p>
<p style="margin:0 0 18px;color:#5a4636;font-size:14px;line-height:1.6">${intro}</p>
${filas.length ? `<table role="presentation" width="100%" style="border-top:1px dashed #d8c08a;border-bottom:1px dashed #d8c08a;margin-bottom:20px">${filas.join('')}</table>` : ''}
${boton ? `<p style="text-align:center;margin:24px 0"><a href="${boton.url}" style="background:${color};color:#ffffff;text-decoration:none;padding:12px 26px;border-radius:6px;font-weight:bold;font-size:14px;display:inline-block">${boton.texto}</a></p>` : ''}
<p style="margin:0;color:#8a7f6a;font-size:12px;line-height:1.6">${pie ?? 'Presenta tu código o el PDF de tu entrada en boletería 30 minutos antes de la función.'}</p>
</td></tr>
<tr><td style="background:#faf6ee;padding:14px 28px;color:#8a7f6a;font-size:11px;text-align:center">Compañía de Teatro UCB · Auditorio UCB, La Paz · Este es un correo automático.</td></tr>
</table></td></tr></table></body></html>`;
}

const filasTicket = (t) => [
  fila('Código', `<span style="font-family:monospace;font-size:16px;color:#800020">${escapar(t.codigo)}</span>`),
  fila('Obra', escapar(t.obraNombre)),
  fila('Función', escapar(fechaLarga(t.fechaFuncion))),
  fila('Lugar', escapar(t.sala ?? 'Auditorio UCB · La Paz')),
  fila('Butacas', escapar(t.asientos.join(', '))),
  fila('A nombre de', escapar(t.nombre)),
  fila('Total', escapar(formatearBs(t.total))),
];

/* ---------------- Correos de la app ---------------- */

export function correoReservaConfirmada(ticket, usuario) {
  const para = usuario?.email || ticket.email;
  const filas = filasTicket(ticket);
  return enviarConCopia(
    {
      para,
      nombre: ticket.nombre,
      asunto: `🎟️ Reserva confirmada ${ticket.codigo} · ${ticket.obraNombre}`,
      html: plantilla({
        titulo: '¡Tu reserva está confirmada!',
        saludo: `Hola ${escapar(usuario?.nombre ?? ticket.nombre)},`,
        intro: 'Gracias por comprar en la boletería del Teatro UCB. Estos son los datos de tu entrada:',
        filas,
        boton: { texto: 'Ver y descargar mi entrada (PDF)', url: `${URL_SITIO}/mis-reservas` },
      }),
    },
    {
      asunto: `[Admin] Nueva reserva ${ticket.codigo} · ${ticket.obraNombre}`,
      html: plantilla({
        titulo: 'Nueva reserva registrada',
        saludo: 'Hola administrador,',
        intro: `${escapar(usuario?.nombre ?? ticket.nombre)} (${escapar(para)}) acaba de reservar el ${escapar(fechaTabla(ticket.creadaEn ?? new Date().toISOString()))}.`,
        filas,
        boton: { texto: 'Abrir panel de reportes', url: `${URL_SITIO}/admin/reservas` },
        pie: 'Recibes este aviso porque figuras como administrador del Teatro UCB.',
      }),
    },
  );
}

export function correoReservaCancelada(ticket, { porAdmin = false } = {}) {
  const filas = filasTicket(ticket);
  return enviarConCopia(
    {
      para: ticket.email,
      nombre: ticket.nombre,
      asunto: `Reserva cancelada ${ticket.codigo} · ${ticket.obraNombre}`,
      html: plantilla({
        color: '#8e0000',
        titulo: 'Tu reserva fue cancelada',
        saludo: `Hola ${escapar(ticket.nombre)},`,
        intro: porAdmin
          ? 'La administración del teatro canceló tu reserva. Si tienes dudas responde a este correo.'
          : 'Confirmamos la cancelación de tu reserva. Las butacas quedaron libres.',
        filas,
        boton: { texto: 'Ver la cartelera', url: `${URL_SITIO}/cartelera` },
        pie: '¡Esperamos verte pronto en otra función!',
      }),
    },
    {
      asunto: `[Admin] Reserva cancelada ${ticket.codigo}`,
      html: plantilla({
        color: '#8e0000',
        titulo: 'Reserva cancelada',
        saludo: 'Hola administrador,',
        intro: `La reserva ${escapar(ticket.codigo)} de ${escapar(ticket.email)} fue cancelada${porAdmin ? ' desde el panel' : ' por el usuario'}.`,
        filas,
        pie: 'Recibes este aviso porque figuras como administrador del Teatro UCB.',
      }),
    },
  );
}

export function correoInscripcionTaller(inscripcion, taller) {
  const filas = [
    fila('Taller', escapar(taller.nombre)),
    fila('Horario', escapar(taller.horario)),
    fila('Inicio', escapar(taller.inicio)),
    fila('Costo', escapar(formatearBs(taller.costo))),
    fila('Participante', escapar(inscripcion.nombre)),
    fila('Teléfono', escapar(inscripcion.telefono)),
  ];
  return enviarConCopia(
    {
      para: inscripcion.correo,
      nombre: inscripcion.nombre,
      asunto: `✍️ Inscripción confirmada · ${taller.nombre}`,
      html: plantilla({
        titulo: '¡Tu inscripción quedó registrada!',
        saludo: `Hola ${escapar(inscripcion.nombre)},`,
        intro: 'Reservamos tu cupo en el taller. Te escribiremos con los detalles antes del inicio.',
        filas,
        boton: { texto: 'Ver talleres', url: `${URL_SITIO}/talleres` },
        pie: 'Trae ropa cómoda y una botella de agua a la primera clase.',
      }),
    },
    {
      asunto: `[Admin] Nueva inscripción · ${taller.nombre}`,
      html: plantilla({
        titulo: 'Nueva inscripción a taller',
        saludo: 'Hola administrador,',
        intro: `${escapar(inscripcion.nombre)} (${escapar(inscripcion.correo)}) se inscribió.`,
        filas,
        boton: { texto: 'Ver inscripciones', url: `${URL_SITIO}/admin/talleres` },
        pie: 'Recibes este aviso porque figuras como administrador del Teatro UCB.',
      }),
    },
  );
}

/** Correo de prueba desde el panel de administración. */
export function correoPrueba(para) {
  return enviar({
    para,
    asunto: '✔ Prueba de correo · Teatro UCB',
    html: plantilla({
      titulo: 'El envío de correos funciona',
      saludo: 'Hola,',
      intro: 'Si lees esto, EmailJS y tu Gmail están bien configurados. Los usuarios recibirán sus confirmaciones.',
      pie: 'Correo de prueba enviado desde el panel de administración.',
    }),
  });
}
