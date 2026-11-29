import { useState } from 'react';
import { API_CONFIGURADA, CORREO_ADMIN, CORREO_CONFIGURADO, SUPABASE_URL, URL_SITIO } from '../../config/env.js';
import { useAuth, useToast } from '../../hooks/useContexto.js';
import { correoPrueba } from '../../services/emailService.js';

function Estado({ ok, texto, detalle }) {
  return (
    <li className={`chequeo ${ok ? 'chequeo--ok' : 'chequeo--falta'}`}>
      <span aria-hidden="true">{ok ? '✔' : '✕'}</span>
      <div>
        <strong>{texto}</strong>
        <small>{detalle}</small>
      </div>
    </li>
  );
}

/** Estado de la configuración (Supabase, EmailJS, correo admin) y correo de prueba. */
export default function AdminConfiguracionPage() {
  const { usuario } = useAuth();
  const toast = useToast();
  const [para, setPara] = useState(CORREO_ADMIN || usuario.email);
  const [enviando, setEnviando] = useState(false);

  const probar = async (evento) => {
    evento.preventDefault();
    setEnviando(true);
    try {
      const r = await correoPrueba(para);
      if (r.enviado) toast.exito(`Correo de prueba enviado a ${para}. Revisa tu bandeja.`);
      else toast.error('EmailJS no está configurado en el archivo .env.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <header className="admin__cabecera">
        <div>
          <h1>Correo y sistema</h1>
          <p>Verifica que todo esté conectado antes de la defensa.</p>
        </div>
      </header>

      <div className="panel">
        <h2 className="panel__titulo">Estado de la configuración</h2>
        <ul className="chequeos">
          <Estado ok={API_CONFIGURADA} texto="Base de datos Supabase" detalle={API_CONFIGURADA ? SUPABASE_URL : 'Falta VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY'} />
          <Estado ok={CORREO_CONFIGURADO} texto="Envío de correos (EmailJS + Gmail)" detalle={CORREO_CONFIGURADO ? 'Confirmaciones de reserva, cancelación e inscripción activas' : 'Faltan VITE_EMAILJS_SERVICE_ID, TEMPLATE_ID o PUBLIC_KEY'} />
          <Estado ok={Boolean(CORREO_ADMIN)} texto="Correo del administrador" detalle={CORREO_ADMIN || 'Falta VITE_ADMIN_EMAIL (recibe copia de cada venta)'} />
          <Estado ok={Boolean(URL_SITIO)} texto="URL del sitio para los enlaces" detalle={URL_SITIO} />
        </ul>
        <p className="panel__nota">
          El correo de <strong>confirmación de cuenta</strong> lo envía Supabase Auth. Para que salga desde tu Gmail y sin límite de 2 por hora,
          configura SMTP en Supabase → Authentication → SMTP Settings (ver GUIA-CONFIGURACION.md).
        </p>
      </div>

      <form className="panel" onSubmit={probar}>
        <h2 className="panel__titulo">Enviar correo de prueba</h2>
        <div className="campo">
          <label htmlFor="correo-prueba">Destinatario</label>
          <input id="correo-prueba" type="email" required value={para} onChange={(e) => setPara(e.target.value)} />
        </div>
        <button type="submit" className="btn btn--chico" disabled={enviando || !CORREO_CONFIGURADO}>
          {enviando ? 'Enviando…' : 'Enviar prueba'}
        </button>
      </form>
    </>
  );
}
