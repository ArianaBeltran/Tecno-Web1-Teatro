import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import FiltroPeriodo from '../../components/admin/FiltroPeriodo.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { Cargando, EstadoError } from '../../components/ui/Estados.jsx';
import { useToast } from '../../hooks/useContexto.js';
import { useCarga } from '../../hooks/useCarga.js';
import { correoReservaCancelada } from '../../services/emailService.js';
import { descargarCsv, descargarReportePdf, descargarTicketPdf } from '../../services/pdf.js';
import { cancelarReserva, reservasAdmin } from '../../services/reservasService.js';
import { fechaTabla } from '../../utils/fechas.js';
import { filtrarTickets, resumenGeneral } from '../../utils/reportes.js';
import { formatearBs } from '../../utils/texto.js';

const cargar = () => reservasAdmin();
const POR_PAGINA = 25;

/** Gestión de reservas: búsqueda, filtros, cancelación y exportación del listado. */
export default function AdminReservasPage() {
  const { datos, cargando, error, recargar, setDatos } = useCarga(cargar);
  const [parametros] = useSearchParams();
  const toast = useToast();
  const [filtros, setFiltros] = useState({ periodo: 'todo', desde: '', hasta: '', obraId: parametros.get('obra') ?? '', estado: 'todas', texto: '' });
  const [pagina, setPagina] = useState(1);
  const [porCancelar, setPorCancelar] = useState(null);
  const tickets = useMemo(() => datos ?? [], [datos]);

  const obras = useMemo(() => [...new Map(tickets.map((t) => [t.obraId, t.obraNombre])).entries()], [tickets]);
  const filtrados = useMemo(() => filtrarTickets(tickets, filtros), [tickets, filtros]);
  const resumen = useMemo(() => resumenGeneral(filtrados), [filtrados]);
  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
  const visibles = filtrados.slice((pagina - 1) * POR_PAGINA, pagina * POR_PAGINA);

  const cambiar = (cambios) => {
    setFiltros((previos) => ({ ...previos, ...cambios }));
    setPagina(1);
  };

  const columnas = ['Código', 'Compra', 'Obra', 'Función', 'Cliente', 'Correo', 'Butacas', 'Total', 'Estado'];
  const aFila = (t) => [t.codigo, fechaTabla(t.creadaEn), t.obraNombre, fechaTabla(t.fechaFuncion), t.nombre, t.email, t.asientos.join(' '), formatearBs(t.total), t.estado];

  const exportarPdf = () =>
    descargarReportePdf({
      titulo: 'Listado de reservas',
      horizontal: true,
      descripcion: `Filtros: ${filtros.desde || 'inicio'} a ${filtros.hasta || 'hoy'} · estado ${filtros.estado}${filtros.texto ? ` · búsqueda “${filtros.texto}”` : ''} · ${filtrados.length} registros.`,
      indicadores: [
        { etiqueta: 'Ingresos', valor: formatearBs(resumen.ingresos) },
        { etiqueta: 'Entradas', valor: resumen.entradas },
        { etiqueta: 'Confirmadas', valor: resumen.reservas },
        { etiqueta: 'Canceladas', valor: resumen.canceladas },
      ],
      tablas: [{ columnas, filas: filtrados.map(aFila) }],
      archivo: `reservas-${new Date().toISOString().slice(0, 10)}.pdf`,
    });

  const exportarCsv = () =>
    descargarCsv(columnas, filtrados.map((t) => [...aFila(t).slice(0, 7), t.total, t.estado]), 'reservas.csv');

  const confirmarCancelacion = async () => {
    try {
      const actualizado = await cancelarReserva(porCancelar.codigo);
      setDatos((lista) => lista.map((t) => (t.codigo === actualizado.codigo ? actualizado : t)));
      const correo = await correoReservaCancelada(actualizado, { porAdmin: true });
      toast.exito(`Reserva ${actualizado.codigo} cancelada.${correo.enviado ? ' Se avisó al cliente por correo.' : ''}`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setPorCancelar(null);
    }
  };

  if (cargando && !datos) return <Cargando texto="Cargando reservas…" />;
  if (error && !datos) return <EstadoError mensaje={error.message} alReintentar={recargar} />;

  return (
    <>
      <header className="admin__cabecera">
        <div>
          <h1>Reservas</h1>
          <p>
            {filtrados.length} de {tickets.length} reservas · {resumen.entradas} entradas · {formatearBs(resumen.ingresos)} confirmados
          </p>
        </div>
        <div className="admin__acciones">
          <button type="button" className="btn btn--chico" onClick={exportarPdf}>
            ⬇ PDF
          </button>
          <button type="button" className="btn btn--outline btn--chico" onClick={exportarCsv}>
            ⬇ Excel (CSV)
          </button>
          <button type="button" className="btn btn--outline btn--chico" onClick={recargar} disabled={cargando}>
            ↻
          </button>
        </div>
      </header>

      <FiltroPeriodo filtros={filtros} alCambiar={cambiar}>
        <label className="admin-filtros__fecha">
          Obra
          <select value={filtros.obraId} onChange={(e) => cambiar({ obraId: e.target.value })}>
            <option value="">Todas</option>
            {obras.map(([id, nombre]) => (
              <option key={id} value={id}>
                {nombre}
              </option>
            ))}
          </select>
        </label>
        <label className="admin-filtros__fecha">
          Estado
          <select value={filtros.estado} onChange={(e) => cambiar({ estado: e.target.value })}>
            <option value="todas">Todas</option>
            <option value="confirmada">Confirmadas</option>
            <option value="cancelada">Canceladas</option>
          </select>
        </label>
        <label className="admin-filtros__fecha admin-filtros__buscar">
          Buscar
          <input type="search" value={filtros.texto} placeholder="Código, cliente o correo" onChange={(e) => cambiar({ texto: e.target.value })} />
        </label>
      </FiltroPeriodo>

      <div className="panel panel--tabla">
        <table className="tabla tabla--compacta">
          <thead>
            <tr>
              <th scope="col">Código</th>
              <th scope="col">Obra / función</th>
              <th scope="col">Cliente</th>
              <th scope="col">Butacas</th>
              <th scope="col">Total</th>
              <th scope="col">Estado</th>
              <th scope="col">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr>
                <td colSpan={7} className="tabla__vacio">
                  No hay reservas con esos filtros.
                </td>
              </tr>
            )}
            {visibles.map((t) => (
              <tr key={t.codigo}>
                <td>
                  <code>{t.codigo}</code>
                  <small className="tabla__sub">{fechaTabla(t.creadaEn)}</small>
                </td>
                <td>
                  {t.obraNombre}
                  <small className="tabla__sub">{fechaTabla(t.fechaFuncion)}</small>
                </td>
                <td>
                  {t.nombre}
                  <small className="tabla__sub">{t.email}</small>
                </td>
                <td>{t.asientos.join(', ')}</td>
                <td>{formatearBs(t.total)}</td>
                <td>
                  <span className={`etiqueta etiqueta--${t.estado}`}>{t.estado}</span>
                </td>
                <td className="tabla__acciones">
                  <button type="button" className="btn-icono" title="Descargar entrada PDF" onClick={() => descargarTicketPdf(t)}>
                    ⬇
                  </button>
                  {t.estado === 'confirmada' && (
                    <button type="button" className="btn-icono btn-icono--peligro" title="Cancelar reserva" onClick={() => setPorCancelar(t)}>
                      ✕
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {paginas > 1 && (
        <nav className="paginacion" aria-label="Páginas">
          <button type="button" className="btn btn--outline btn--chico" disabled={pagina === 1} onClick={() => setPagina((p) => p - 1)}>
            ‹ Anterior
          </button>
          <span>
            Página {pagina} de {paginas}
          </span>
          <button type="button" className="btn btn--outline btn--chico" disabled={pagina === paginas} onClick={() => setPagina((p) => p + 1)}>
            Siguiente ›
          </button>
        </nav>
      )}

      <ConfirmDialog
        abierto={Boolean(porCancelar)}
        titulo="¿Cancelar esta reserva?"
        mensaje={porCancelar ? `${porCancelar.codigo} · ${porCancelar.nombre} · butacas ${porCancelar.asientos.join(', ')}. El cliente recibirá un correo.` : ''}
        textoConfirmar="Sí, cancelar"
        alConfirmar={confirmarCancelacion}
        alCancelar={() => setPorCancelar(null)}
      />
    </>
  );
}
