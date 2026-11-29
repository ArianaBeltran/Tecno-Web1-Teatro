import { createContext } from 'react';

/**
 * Contextos globales de la aplicación. Cada uno tiene su Provider en esta
 * carpeta y un custom hook en /hooks para consumirlo (useAuth, useObras…).
 */
export const AuthContext = createContext(null);
export const ObrasContext = createContext(null);
export const ReservasContext = createContext(null);
export const ToastContext = createContext(null);
