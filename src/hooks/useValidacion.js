import { useState } from 'react';

/**
 * Validación de formularios con la Constraint Validation API nativa de HTML5
 * (required, pattern, minLength, min/max, type="email") y mensajes en español.
 *
 * @param {Record<string, {requerido?: string, formato?: string, corto?: string,
 *   largo?: string, rango?: string, validar?: (valor: string, campo: HTMLElement) => string}>} mensajes
 * @param {string} prefijo  Prefijo para los id de los campos del formulario.
 */
export function useValidacion(mensajes = {}, prefijo = 'campo') {
  const [errores, setErrores] = useState({});

  const mensajeDe = (campo) => {
    const m = mensajes[campo.name] ?? {};
    const v = campo.validity;
    if (v.valueMissing) return m.requerido ?? 'Este campo es obligatorio.';
    if (v.typeMismatch || v.patternMismatch) return m.formato ?? 'El formato no es válido.';
    if (v.tooShort) return m.corto ?? `Escribe al menos ${campo.minLength} caracteres.`;
    if (v.tooLong) return m.largo ?? `Escribe como máximo ${campo.maxLength} caracteres.`;
    if (v.rangeUnderflow || v.rangeOverflow) return m.rango ?? 'El valor está fuera del rango permitido.';
    if (!v.valid) return m.formato ?? 'Revisa este campo.';
    return m.validar?.(campo.value, campo) ?? '';
  };

  const validarCampo = (campo) => {
    const mensaje = mensajeDe(campo);
    setErrores((previos) => ({ ...previos, [campo.name]: mensaje }));
    return !mensaje;
  };

  /** Valida todo el formulario, enfoca el primer campo con error y devuelve true si es válido. */
  const validarFormulario = (formulario) => {
    const nuevos = {};
    let primero = null;
    [...formulario.elements]
      .filter((campo) => campo.name && campo.willValidate)
      .forEach((campo) => {
        if (campo.name in nuevos) return;
        nuevos[campo.name] = mensajeDe(campo);
        if (nuevos[campo.name] && !primero) primero = campo;
      });
    setErrores(nuevos);
    primero?.focus();
    return !primero;
  };

  const idError = (nombre) => `${prefijo}-${nombre}-error`;

  /** Props para un campo controlado por este hook: <input {...registrar('correo')} /> */
  const registrar = (nombre) => ({
    name: nombre,
    id: `${prefijo}-${nombre}`,
    className: errores[nombre] ? 'is-invalid' : undefined,
    'aria-invalid': errores[nombre] ? true : undefined,
    'aria-describedby': errores[nombre] ? idError(nombre) : undefined,
    onBlur: (evento) => validarCampo(evento.target),
    onInput: (evento) => {
      if (errores[nombre]) validarCampo(evento.target);
    },
  });

  return {
    errores,
    registrar,
    idError,
    validarCampo,
    validarFormulario,
    asignarError: (nombre, mensaje) => setErrores((previos) => ({ ...previos, [nombre]: mensaje })),
    limpiarErrores: () => setErrores({}),
  };
}
