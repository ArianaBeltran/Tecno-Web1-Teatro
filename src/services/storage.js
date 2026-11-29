/**
 * Acceso seguro a localStorage: nunca lanza excepciones (modo privado,
 * cuota llena o JSON dañado) y devuelve el valor por defecto en esos casos.
 */
export function leerStorage(clave, porDefecto) {
  try {
    const crudo = window.localStorage.getItem(clave);
    return crudo === null ? porDefecto : JSON.parse(crudo);
  } catch {
    return porDefecto;
  }
}

export function guardarStorage(clave, valor) {
  try {
    window.localStorage.setItem(clave, JSON.stringify(valor));
    return true;
  } catch {
    return false;
  }
}
