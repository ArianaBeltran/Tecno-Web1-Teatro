import { useState } from 'react';
import { NIVELES_EXPERIENCIA } from '../../data/talleres.js';
import { useAuth, useToast } from '../../hooks/useContexto.js';
import { useValidacion } from '../../hooks/useValidacion.js';
import { primerNombre } from '../../utils/texto.js';
import CampoError from '../ui/CampoError.jsx';
import Modal from '../ui/Modal.jsx';

const MENSAJES = {
  nombre: { requerido: 'Ingresa tu nombre completo.', formato: 'Usa solo letras y espacios.', corto: 'Mínimo 3 letras.' },
  correo: {
    requerido: 'Ingresa tu correo institucional.',
    formato: 'Solo se aceptan correos @ucb.edu.bo (ej.: nombre.apellido@ucb.edu.bo).',
  },
  telefono: { requerido: 'Ingresa tu teléfono.', formato: 'Debe tener 8 dígitos y empezar con 6 o 7.' },
  edad: { requerido: 'Ingresa tu edad.', rango: 'La edad debe estar entre 14 y 99 años.' },
  experiencia: { requerido: 'Selecciona tu experiencia previa.' },
  acepto: { requerido: 'Debes aceptar las condiciones del taller.' },
};

/** Inscripción a un taller en ventana modal <dialog> con validación HTML5 (RF-04). */
export default function ModalInscripcion({ taller, alCerrar, alInscribir }) {
  const { usuario } = useAuth();
  const toast = useToast();
  const { registrar, errores, idError, validarFormulario, asignarError } = useValidacion(MENSAJES, 'taller');
  const [inscripcion, setInscripcion] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const enviar = async (evento) => {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    formulario.elements.nombre.value = formulario.elements.nombre.value.trim().replace(/\s+/g, ' ');
    formulario.elements.correo.value = formulario.elements.correo.value.trim().toLowerCase();
    if (!validarFormulario(formulario)) return;

    const datos = new FormData(formulario);
    setEnviando(true);
    try {
      const nueva = await alInscribir(taller.id, {
        nombre: datos.get('nombre'),
        correo: datos.get('correo'),
        telefono: datos.get('telefono'),
        edad: Number(datos.get('edad')),
        experiencia: datos.get('experiencia'),
      });
      setInscripcion(nueva);
      toast.exito(`Inscripción registrada en “${taller.nombre}”.`);
    } catch (error) {
      if (error.campo) {
        asignarError(error.campo, error.message);
        formulario.elements[error.campo].focus();
      } else {
        toast.error(error.message);
      }
    } finally {
      setEnviando(false);
    }
  };

  const campoTelefono = registrar('telefono');
  const correoInicial = usuario?.email?.endsWith('@ucb.edu.bo') ? usuario.email : '';

  return (
    <Modal abierto={Boolean(taller)} alCerrar={alCerrar} titulo={inscripcion ? '¡Inscripción registrada!' : 'Inscripción al taller'}>
      {taller && inscripcion && (
        <div className="modal__exito">
          <p className="modal__check" aria-hidden="true">
            ✔
          </p>
          <p>
            {primerNombre(inscripcion.nombre)}, quedaste inscrito en <strong>“{taller.nombre}”</strong>.{' '}
            {inscripcion.correoEnviado
              ? `Te enviamos la confirmación a ${inscripcion.correo}.`
              : `Te escribiremos a ${inscripcion.correo}.`}
          </p>
          <button type="button" className="btn" onClick={alCerrar}>
            Cerrar
          </button>
        </div>
      )}

      {taller && !inscripcion && (
        <form onSubmit={enviar} noValidate>
          <p className="modal__taller">{taller.nombre}</p>

          <div className="campo">
            <label htmlFor="taller-nombre">Nombre completo</label>
            <input
              {...registrar('nombre')}
              type="text"
              required
              minLength={3}
              maxLength={60}
              pattern="[A-Za-zÁÉÍÓÚáéíóúÑñÜü ]{3,60}"
              autoComplete="name"
              placeholder="Ej.: Carlos Quispe"
              defaultValue={usuario?.nombre ?? ''}
            />
            <CampoError id={idError('nombre')} mensaje={errores.nombre} />
          </div>

          <div className="campo">
            <label htmlFor="taller-correo">Correo institucional</label>
            <input
              {...registrar('correo')}
              type="email"
              required
              pattern="[a-z0-9._%+\-]+@ucb\.edu\.bo"
              autoComplete="email"
              placeholder="nombre.apellido@ucb.edu.bo"
              defaultValue={correoInicial}
            />
            <CampoError id={idError('correo')} mensaje={errores.correo} />
          </div>

          <div className="campo-doble">
            <div className="campo">
              <label htmlFor="taller-telefono">Teléfono / WhatsApp</label>
              <input
                {...campoTelefono}
                type="tel"
                required
                inputMode="numeric"
                pattern="[67][0-9]{7}"
                maxLength={8}
                placeholder="71234567"
                onInput={(evento) => {
                  evento.target.value = evento.target.value.replace(/\D/g, '').slice(0, 8);
                  campoTelefono.onInput(evento);
                }}
              />
              <CampoError id={idError('telefono')} mensaje={errores.telefono} />
            </div>

            <div className="campo">
              <label htmlFor="taller-edad">Edad</label>
              <input {...registrar('edad')} type="number" required min={14} max={99} inputMode="numeric" placeholder="14 a 99" />
              <CampoError id={idError('edad')} mensaje={errores.edad} />
            </div>
          </div>

          <div className="campo">
            <label htmlFor="taller-experiencia">Experiencia previa</label>
            <select {...registrar('experiencia')} required defaultValue="">
              <option value="" disabled>
                Selecciona…
              </option>
              {NIVELES_EXPERIENCIA.map((nivel) => (
                <option key={nivel}>{nivel}</option>
              ))}
            </select>
            <CampoError id={idError('experiencia')} mensaje={errores.experiencia} />
          </div>

          <div className="campo">
            <label className="check">
              <input {...registrar('acepto')} type="checkbox" required />
              <span>Acepto las condiciones del taller y el tratamiento de mis datos.</span>
            </label>
            <CampoError id={idError('acepto')} mensaje={errores.acepto} />
          </div>

          <div className="modal__acciones">
            <button type="submit" className="btn" disabled={enviando}>
              {enviando ? 'Registrando…' : 'Confirmar inscripción'}
            </button>
            <button type="button" className="btn btn--outline" onClick={alCerrar}>
              Cancelar
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
