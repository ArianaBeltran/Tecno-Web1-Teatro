import { useEffect, useRef, useState } from 'react';
import { guardarStorage, leerStorage } from '../services/storage.js';

/**
 * Igual que useState, pero el valor persiste en localStorage y se
 * sincroniza si otra pestaña del navegador lo modifica.
 *
 * @example const [tema, setTema] = useLocalStorage('tema', 'oscuro');
 */
export function useLocalStorage(clave, valorInicial) {
  const inicial = useRef(valorInicial);
  const [valor, setValor] = useState(() => leerStorage(clave, valorInicial));

  useEffect(() => {
    guardarStorage(clave, valor);
  }, [clave, valor]);

  useEffect(() => {
    const sincronizar = (evento) => {
      if (evento.key === clave) setValor(leerStorage(clave, inicial.current));
    };
    window.addEventListener('storage', sincronizar);
    return () => window.removeEventListener('storage', sincronizar);
  }, [clave]);

  return [valor, setValor];
}
