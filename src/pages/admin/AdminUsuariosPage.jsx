import { useMemo, useState } from 'react';
import { Cargando, EstadoError } from '../../components/ui/Estados.jsx';
import { useAuth, useToast } from '../../hooks/useContexto.js';
import { useCarga } from '../../hooks/useCarga.js';
import { cambiarRol, listarPerfiles } from '../../services/authService.js';
import { descargarCsv, descargarReportePdf } from '../../services/pdf.js';
import { reservasAdmin } from '../../services/reservasService.js';
import { fechaTabla } from '../../utils/fechas.js';
import { formatearBs } from '../../utils/texto.js';

const cargar = async () => {
  const [perfiles, reservas] = await Promise.all([listarPerfiles(), reservasAdmin()]);
  return { perfiles, reservas };
};

/** Usuarios registrados, su actividad de compra y gestión de roles. */
export default function AdminUsuariosPage() {
  const { datos, cargando, error, recargar } = useCarga(cargar);
  const { usuario } = useAuth();
  const toast = useToast();
  const [texto, setTexto] = useState('');
  const [rol, setRol] = useState('todos');

  const filas = useMemo(() => {
    if (!datos) return [];
    const compras = new Map();
    datos.reservas
      .filter((r) => r.estado === 'confirmada')
      .forEach((r) => {
        const c = compras.get(r.usuarioId) ?? { reservas: 0, total: 0 };
        c.reservas += 1;
        c.total += r.total;
        compras.set(r.usuarioId, c);
      });
    const q = texto.trim().toLowerCase();
    return datos.perfiles
      .map((p) => ({ ...p, ...(compras.get(p.id) ?? { reservas: 0, total: 0 }) }))
      .filter((p) => (rol === 'todos' || p.rol === rol) && (!q || `${p.nombre} ${p.email}`.toLowerCase().includes(q)));
  }, [datos, texto, rol]);

  const cambiar = async (perfil) => {
    const nuevo = perfil.rol === 'admin' ? 'usuario' : 'admin';
    try {
      await cambiarRol(perfil.id, nuevo);
      toast.exito(`${perfil.nombre || perfil.email} ahora es ${nuevo === 'admin' ? 'administrador' : 'usuario'}.`);
      recargar();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const columnas = ['Nombre', 'Correo', 'Celular', 'Rol', 'Registro', 'Reservas', 'Total comprado'];
  const aFila = (p) => [p.nombre, p.email, p.telefono ?? '', p.rol, fechaTabla(p.created_at), p.reservas, formatearBs(p.total)];

  if (cargando && !datos) return <Cargando texto="Cargando usuarios…" />;
  if (error && !datos) return <EstadoError mensaje={error.message} alReintentar={recargar} />;

  return (
    <>
      <header className="admin__cabecera">
        <div>
          <h1>Usuarios</h1>
          <p>
            {datos.perfiles.length} cuentas · {datos.perfiles.filter((p) => p.rol === 'admin').length} administradores
          </p>
        </div>
        <div className="admin__acciones">
          <button
            type="button"
            className="btn btn--chico"
            onClick={() =>
              descargarReportePdf({
                titulo: 'Usuarios registrados',
                descripcion: `${filas.length} usuarios (filtro: ${rol}${texto ? `, “${texto}”` : ''}).`,
                tablas: [{ columnas, filas: filas.map(aFila) }],
                archivo: 'usuarios.pdf',
                horizontal: true,
              })
            }
          >
            ⬇ PDF
          </button>
          <button type="button" className="btn btn--outline btn--chico" onClick={() => descargarCsv(columnas, filas.map(aFila), 'usuarios.csv')}>
            ⬇ Excel (CSV)
          </button>
        </div>
      </header>

      <div className="admin-filtros">
        <label className="admin-filtros__fecha admin-filtros__buscar">
          Buscar
          <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Nombre o correo" />
        </label>
        <label className="admin-filtros__fecha">
          Rol
          <select value={rol} onChange={(e) => setRol(e.target.value)}>
            <option value="todos">Todos</option>
            <option value="usuario">Usuarios</option>
            <option value="admin">Administradores</option>
          </select>
        </label>
      </div>

      <div className="panel panel--tabla">
        <table className="tabla tabla--compacta">
          <thead>
            <tr>
              <th scope="col">Usuario</th>
              <th scope="col">Registro</th>
              <th scope="col">Compras</th>
              <th scope="col">Rol</th>
            </tr>
          </thead>
          <tbody>
            {filas.map((p) => (
              <tr key={p.id}>
                <td>
                  {p.nombre || '—'}
                  <small className="tabla__sub">
                    {p.email}
                    {p.telefono ? ` · ${p.telefono}` : ''}
                  </small>
                </td>
                <td>{fechaTabla(p.created_at)}</td>
                <td>
                  {p.reservas} · {formatearBs(p.total)}
                </td>
                <td>
                  <span className={`etiqueta etiqueta--${p.rol === 'admin' ? 'admin' : 'usuario'}`}>{p.rol}</span>{' '}
                  {p.id !== usuario.id && (
                    <button type="button" className="enlace" onClick={() => cambiar(p)}>
                      {p.rol === 'admin' ? 'Quitar admin' : 'Hacer admin'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
