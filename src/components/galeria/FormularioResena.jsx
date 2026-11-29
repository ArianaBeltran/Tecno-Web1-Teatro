import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth, useToast } from '../../hooks/useContexto.js';
import { useValidacion } from '../../hooks/useValidacion.js';
import { fechaCorta } from '../../utils/fechas.js';
import { Aviso } from '../ui/Estados.jsx';
import CampoError from '../ui/CampoError.jsx';

const MENSAJES = {
  reserva: { requerido: 'Elige la reserva de la función que viste.' },
  calificacion: { requerido: 'Elige una calificación de 1 a 5 estrellas.' },
  texto: {
    requerido: 'Escribe tu opinión.',
    corto: 'Tu opinión debe tener al menos 10 caracteres.',
    validar: (valor) => (valor.trim().length < 10 ? 'Tu opinión debe tener al menos 10 caracteres.' : ''),
  },
};

/** Formulario de reseña: requiere sesión y una reserva confirmada sin reseña. */
export default function FormularioResena({ reservasPorResenar, alPublicar }) {
  const { usuario } = useAuth();
  const toast = useToast();
  const { registrar, errores, idError, validarFormulario, limpiarErrores } = useValidacion(MENSAJES, 'resena');
  const [caracteres, setCaracteres] = useState(0);

  if (!usuario) {
    return (
      <Aviso tipo="info" accion={<Link to="/ingresar" state={{ desde: { pathname: '/galeria' } }} className="btn btn--chico">Ingresar</Link>}>
        Inicia sesión y reserva una función para dejar tu reseña.
      </Aviso>
    );
  }

  if (reservasPorResenar.length === 0) {
    return (
      <Aviso tipo="info" accion={<Link to="/reservas" className="btn btn--chico">Reservar butacas</Link>}>
        Para opinar necesitas una reserva confirmada que todavía no tenga reseña.
      </Aviso>
    );
  }

  const enviar = async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    if (!validarFormulario(formulario)) return;
    const datos = new FormData(formulario);
    try {
      await alPublicar({
        codigo: datos.get('reserva'),
        calificacion: Number(datos.get('calificacion')),
        texto: datos.get('texto'),
      });
      formulario.reset();
      setCaracteres(0);
      limpiarErrores();
      toast.exito('¡Gracias por tu reseña!');
    } catch (error) {
      toast.error(error.message);
    }
  };

  return (
    <form className="form-resena" onSubmit={enviar} noValidate>
      <div className="campo">
        <label htmlFor="resena-reserva">Tu reserva</label>
        <select {...registrar('reserva')} required defaultValue="">
          <option value="" disabled>
            Selecciona tu reserva…
          </option>
          {reservasPorResenar.map((reserva) => (
            <option key={reserva.codigo} value={reserva.codigo}>
              {reserva.obraNombre} · {fechaCorta(reserva.fechaFuncion)} ({reserva.codigo})
            </option>
          ))}
        </select>
        <CampoError id={idError('reserva')} mensaje={errores.reserva} />
      </div>

      <fieldset className="campo estrellas" aria-describedby={errores.calificacion ? idError('calificacion') : undefined}>
        <legend>Calificación</legend>
        <div className="estrellas__grupo">
          {[5, 4, 3, 2, 1].map((n) => (
            <Fragment key={n}>
              <input type="radio" name="calificacion" id={`resena-estrella-${n}`} value={n} required />
              <label htmlFor={`resena-estrella-${n}`} title={`${n} ${n === 1 ? 'estrella' : 'estrellas'}`}>
                ★<span className="sr-only">{n} {n === 1 ? 'estrella' : 'estrellas'}</span>
              </label>
            </Fragment>
          ))}
        </div>
        <CampoError id={idError('calificacion')} mensaje={errores.calificacion} />
      </fieldset>

      <div className="campo">
        <label htmlFor="resena-texto">
          Tu opinión <small>{caracteres}/200</small>
        </label>
        <textarea
          {...registrar('texto')}
          rows={3}
          required
          minLength={10}
          maxLength={200}
          placeholder="Cuéntanos qué te pareció (10 a 200 caracteres)"
          onChange={(evento) => setCaracteres(evento.target.value.length)}
        />
        <CampoError id={idError('texto')} mensaje={errores.texto} />
      </div>

      <button type="submit" className="btn">
        Publicar reseña
      </button>
    </form>
  );
}
