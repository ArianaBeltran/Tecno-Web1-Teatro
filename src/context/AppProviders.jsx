import { AuthProvider } from './AuthProvider.jsx';
import { ObrasProvider } from './ObrasProvider.jsx';
import { ReservasProvider } from './ReservasProvider.jsx';
import { ToastProvider } from './ToastProvider.jsx';

/** Estado global de la app: avisos → sesión → cartelera (API) → reservas. */
export function AppProviders({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>
        <ObrasProvider>
          <ReservasProvider>{children}</ReservasProvider>
        </ObrasProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
