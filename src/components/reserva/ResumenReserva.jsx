import { Link } from 'react-router-dom';
import { descargarTicketPdf } from '../../services/pdf.js';
import { MAX_BUTACAS_POR_RESERVA } from '../../config/constants.js';
import { fechaLarga } from '../../utils/fechas.js';
import { formatearBs } from '../../utils/texto.js';
import CampoError from '../ui/CampoError.jsx';

function Confirmacion({ ticket }) {
  return (
    <div className="confirmacion" role="status">
      <p className="confirmacion__titulo">✓ ¡Reserva confirmada!</p>
      <p>
        Código <strong className="confirmacion__codigo">{ticket.codigo}</strong>
      </p>
      <p>
        Butacas {ticket.asientos.join(', ')} · Total {formatearBs(ticket.total)}
      </p>
      {ticket.correoEnviado && <p className="confirmacion__correo">📧 Enviamos el comprobante a {ticket.email}.</p>}
      <div className="confirmacion__acciones">
        <button type="button" className="btn btn--chico" onClick={() => descargarTicketPdf(ticket)}>
          Descargar PDF
        </button>
        <Link to="/mis-reservas" className="btn btn--outline btn--chico">
          Mis entradas
        </Link>
      </div>
    </div>
  );
}

/** Resumen lateral: butacas elegidas, total dinámico y datos del asistente. */
export default function ResumenReserva({ obra, funcion, detalle, total, usuario, validacion, mensaje, confirmada, enviando, alLimpiar }) {
  const { registrar, errores, idError } = validacion;

  return (
    <aside className="reserva__resumen card" aria-labelledby="resumen-titulo">
      <h2 id="resumen-titulo">Tu reserva</h2>
      <p className="resumen__obra">{obra.nombre}</p>
      <p className="resumen__funcion">{fechaLarga(funcion.fecha)}</p>
      <p className="resumen__sala">📍 {funcion.sala}</p>

      <ul className="resumen__lista" aria-label="Butacas seleccionadas" aria-live="polite">
        {detalle.length === 0 ? (
          <li className="vacio">Aún no seleccionaste butacas (máximo {MAX_BUTACAS_POR_RESERVA}).</li>
        ) : (
          detalle.map((butaca) => (
            <li key={butaca.id}>
              <span>
                {butaca.id} · {butaca.zona}
              </span>
              <span>{formatearBs(butaca.precio)}</span>
            </li>
          ))
        )}
      </ul>

      <p className="resumen__total">
        Total: <strong>{formatearBs(total)}</strong>
      </p>

      <div className="campo">
        <label htmlFor="reserva-nombre">Nombre de quien asistirá</label>
        <input
          {...registrar('nombre')}
          key={usuario?.id ?? 'visitante'}
          type="text"
          required
          minLength={3}
          maxLength={60}
          pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]{3,60}"
          autoComplete="name"
          placeholder="Ej.: María Pérez"
          defaultValue={usuario?.nombre ?? ''}
        />
        <CampoError id={idError('nombre')} mensaje={errores.nombre} />
      </div>

      {!usuario && (
        <p className="resumen__nota">Necesitas una cuenta para confirmar. Tu selección se guarda mientras inicias sesión.</p>
      )}

      <div className="resumen__acciones">
        <button type="submit" className="btn" disabled={detalle.length === 0 || enviando}>
          {enviando ? 'Reservando…' : usuario ? 'Confirmar compra' : 'Ingresar y confirmar'}
        </button>
        <button type="button" className="btn btn--outline" onClick={alLimpiar} disabled={detalle.length === 0}>
          Limpiar
        </button>
      </div>

      {mensaje && (
        <p className={`resumen__estado is-${mensaje.tipo}`} role="alert">
          {mensaje.texto}
        </p>
      )}
      {confirmada && <Confirmacion ticket={confirmada} />}
    </aside>
  );
}
