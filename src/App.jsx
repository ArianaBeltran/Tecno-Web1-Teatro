import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import RequireAuth from './components/auth/RequireAuth.jsx';
import Layout from './components/layout/Layout.jsx';
import { Cargando } from './components/ui/Estados.jsx';
import CarteleraPage from './pages/CarteleraPage.jsx';
import GaleriaPage from './pages/GaleriaPage.jsx';
import HomePage from './pages/HomePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import MisReservasPage from './pages/MisReservasPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';
import ObraDetallePage from './pages/ObraDetallePage.jsx';
import ReservaPage from './pages/ReservaPage.jsx';
import RestablecerPage from './pages/RestablecerPage.jsx';
import TalleresPage from './pages/TalleresPage.jsx';
import ValidarPage from './pages/ValidarPage.jsx';

// El panel de administración se descarga solo cuando un admin entra (code splitting).
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout.jsx'));
const AdminResumenPage = lazy(() => import('./pages/admin/AdminResumenPage.jsx'));
const AdminReservasPage = lazy(() => import('./pages/admin/AdminReservasPage.jsx'));
const AdminObrasPage = lazy(() => import('./pages/admin/AdminObrasPage.jsx'));
const AdminUsuariosPage = lazy(() => import('./pages/admin/AdminUsuariosPage.jsx'));
const AdminTalleresPage = lazy(() => import('./pages/admin/AdminTalleresPage.jsx'));
const AdminConfiguracionPage = lazy(() => import('./pages/admin/AdminConfiguracionPage.jsx'));

const cargandoPanel = (
  <div className="container">
    <Cargando texto="Abriendo el panel…" />
  </div>
);

/** Mapa de rutas de la SPA. Todas comparten el Layout (header + footer). */
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="cartelera" element={<CarteleraPage />} />
        <Route path="cartelera/:slug" element={<ObraDetallePage />} />
        <Route path="reservas" element={<ReservaPage />} />
        <Route
          path="mis-reservas"
          element={
            <RequireAuth motivo="Inicia sesión para ver tus entradas.">
              <MisReservasPage />
            </RequireAuth>
          }
        />
        <Route path="galeria" element={<GaleriaPage />} />
        <Route path="talleres" element={<TalleresPage />} />
        <Route path="ingresar" element={<LoginPage />} />
        <Route path="restablecer" element={<RestablecerPage />} />
        <Route path="validar/:codigo" element={<ValidarPage />} />
        <Route
          path="admin"
          element={
            <RequireAuth soloAdmin motivo="Inicia sesión con una cuenta de administrador.">
              <Suspense fallback={cargandoPanel}>
                <AdminLayout />
              </Suspense>
            </RequireAuth>
          }
        >
          <Route index element={<Suspense fallback={cargandoPanel}><AdminResumenPage /></Suspense>} />
          <Route path="reservas" element={<Suspense fallback={cargandoPanel}><AdminReservasPage /></Suspense>} />
          <Route path="obras" element={<Suspense fallback={cargandoPanel}><AdminObrasPage /></Suspense>} />
          <Route path="usuarios" element={<Suspense fallback={cargandoPanel}><AdminUsuariosPage /></Suspense>} />
          <Route path="talleres" element={<Suspense fallback={cargandoPanel}><AdminTalleresPage /></Suspense>} />
          <Route path="configuracion" element={<Suspense fallback={cargandoPanel}><AdminConfiguracionPage /></Suspense>} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
