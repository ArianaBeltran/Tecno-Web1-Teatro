import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import EncabezadoPagina from '../components/ui/EncabezadoPagina.jsx';
import { Cargando, EstadoVacio } from '../components/ui/Estados.jsx';
import { useAuth } from '../hooks/useContexto.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { ejecutar, supabase } from '../services/supabase.js';
import { aTicket } from '../services/reservasService.js';
import { esPasada, fechaLarga } from '../utils/fechas.js';
import { formatearBs } from '../utils/texto.js';

/**
 * Destino del código QR de cada entrada. El administrador (o el dueño de la
 * entrada) ve si el código es válido; RLS impide que otros vean datos ajenos.
 */
export default function ValidarPage() {
  const { codigo } = useParams();
  useDocumentTitle(`Entrada ${codigo}`);
  const { usuario } = useAuth();
  const [estado, setEstado] = useState({ cargando: true, ticket: null });

  useEffect(() => {
    let activo = true;
    if (!supabase) {
      setEstado({ cargando: false, ticket: null });
      return undefined;
    }
    ejecutar(supabase.from('reservas_detalle').select('*').eq('codigo', codigo).limit(1))
      .then((filas) => activo && setEstado({ cargando: false, ticket: filas[0] ? aTicket(filas[0]) : null }))
      .catch(() => activo && setEstado({ cargando: false, ticket: null }));
    return () => {
      activo = false;
    };
  }, [codigo, usuario]);

  const { cargando, ticket } = estado;
  const valida = ticket && ticket.estado === 'confirmada' && !esPasada(ticket.fechaFuncion);

  return (
    <section className="section section--noche">
      <div className="container container--angosto">
        <EncabezadoPagina titulo="Validación de entrada" intro={`Código ${codigo}`} />
        {cargando && <Cargando texto="Verificando…" />}
        {!cargando && !ticket && (
          <EstadoVacio icono="🔍" titulo="No se encontró la entrada" mensaje="Inicia sesión como administrador (o con la cuenta dueña de la entrada) para validarla.">
            <Link className="btn" to="/ingresar" state={{ desde: { pathname: `/validar/${codigo}` } }}>
              Ingresar
            </Link>
          </EstadoVacio>
        )}
        {ticket && (
          <div className={`validacion ${valida ? 'validacion--ok' : 'validacion--no'}`}>
            <p className="validacion__sello">{valida ? '✔ ENTRADA VÁLIDA' : ticket.estado === 'cancelada' ? '✕ CANCELADA' : '⌛ FUNCIÓN REALIZADA'}</p>
            <h2>{ticket.obraNombre}</h2>
            <p>{fechaLarga(ticket.fechaFuncion)}</p>
            <p>
              Butacas <strong>{ticket.asientos.join(', ')}</strong> · {formatearBs(ticket.total)}
            </p>
            <p>A nombre de {ticket.nombre} ({ticket.email})</p>
          </div>
        )}
      </div>
    </section>
  );
}
