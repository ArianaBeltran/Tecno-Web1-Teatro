import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import TicketCard from '../components/reserva/TicketCard.jsx';
import ConfirmDialog from '../components/ui/ConfirmDialog.jsx';
import EncabezadoPagina from '../components/ui/EncabezadoPagina.jsx';
import { Cargando, EstadoError, EstadoVacio } from '../components/ui/Estados.jsx';
import { useAuth, useReservas, useToast } from '../hooks/useContexto.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { esPasada } from '../utils/fechas.js';

/** Historial de entradas del usuario (ruta protegida). */
export default function MisReservasPage() {
  useDocumentTitle('Mis entradas');
  const { usuario } = useAuth();
  const { tickets, estado, recargar, cancelarReserva } = useReservas();
  const toast = useToast();
  const [porCancelar, setPorCancelar] = useState(null);
  const [cancelando, setCancelando] = useState(false);

  const { proximas, historial } = useMemo(() => {
    const activa = (t) => t.estado === 'confirmada' && !esPasada(t.fechaFuncion);
    return {
      proximas: tickets.filter(activa).sort((a, b) => a.fechaFuncion.localeCompare(b.fechaFuncion)),
      historial: tickets.filter((t) => !activa(t)).sort((a, b) => b.fechaFuncion.localeCompare(a.fechaFuncion)),
    };
  }, [tickets]);

  const confirmarCancelacion = async () => {
    setCancelando(true);
    try {
      await cancelarReserva(porCancelar.codigo);
      toast.exito(`Reserva ${porCancelar.codigo} cancelada. Te enviamos la confirmación por correo.`);
      setPorCancelar(null);
    } catch (error) {
      toast.error(error.message);
    } finally {
      setCancelando(false);
    }
  };

  return (
    <section className="section section--noche">
      <div className="container">
        <EncabezadoPagina titulo="Mis entradas" intro={`Entradas de ${usuario.nombre}. Descárgalas en PDF o presenta el código en boletería.`} />

        {estado === 'cargando' && tickets.length === 0 && <Cargando texto="Cargando tus entradas…" />}
        {estado === 'error' && (
          <EstadoError mensaje="No pudimos cargar tus reservas." alReintentar={recargar} />
        )}

        {estado === 'listo' && proximas.length === 0 && (
          <EstadoVacio icono="🎟️" titulo="No tienes entradas próximas" mensaje="Elige una obra y compra tus butacas.">
            <Link to="/cartelera" className="btn">
              Ver cartelera
            </Link>
          </EstadoVacio>
        )}

        {proximas.length > 0 && (
          <div className="reservas-lista">
            {proximas.map((ticket) => (
              <TicketCard key={ticket.codigo} ticket={ticket} alCancelar={setPorCancelar} />
            ))}
          </div>
        )}

        {historial.length > 0 && (
          <details className="historial">
            <summary>Historial ({historial.length})</summary>
            <div className="reservas-lista">
              {historial.map((ticket) => (
                <TicketCard key={ticket.codigo} ticket={ticket} />
              ))}
            </div>
          </details>
        )}
      </div>

      <ConfirmDialog
        abierto={Boolean(porCancelar)}
        titulo="¿Cancelar la reserva?"
        mensaje={porCancelar ? `Se liberarán las butacas ${porCancelar.asientos.join(', ')} de “${porCancelar.obraNombre}”. Esta acción no se puede deshacer.` : ''}
        textoConfirmar={cancelando ? 'Cancelando…' : 'Sí, cancelar'}
        alConfirmar={confirmarCancelacion}
        alCancelar={() => setPorCancelar(null)}
      />
    </section>
  );
}
