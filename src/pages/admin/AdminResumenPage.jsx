import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import FiltroPeriodo, { PERIODOS } from '../../components/admin/FiltroPeriodo.jsx';
import { GraficoBarras, GraficoColumnas, Indicador } from '../../components/admin/Graficos.jsx';
import { Cargando, EstadoError } from '../../components/ui/Estados.jsx';
import { TOTAL_BUTACAS } from '../../config/constants.js';
import { useCarga } from '../../hooks/useCarga.js';
import { descargarCsv, descargarReportePdf } from '../../services/pdf.js';
import { reservasAdmin } from '../../services/reservasService.js';
import { fechaTabla } from '../../utils/fechas.js';
import {
  filtrarTickets,
  mejoresClientes,
  ocupacionPorFuncion,
  porcentaje,
  resumenGeneral,
  ventasPorDia,
  ventasPorObra,
  ventasPorZona,
} from '../../utils/reportes.js';
import { formatearBs } from '../../utils/texto.js';

const cargar = () => reservasAdmin();

const describirPeriodo = ({ desde, hasta }) =>
  desde || hasta ? `Compras del ${desde || 'inicio'} al ${hasta || 'hoy'}` : 'Todas las compras registradas';

/** Tablero de gestión: indicadores, gráficos y reportes exportables a PDF/CSV. */
export default function AdminResumenPage() {
  const { datos, cargando, error, recargar } = useCarga(cargar);
  const [filtros, setFiltros] = useState(() => ({ periodo: '30', ...PERIODOS[1].rango(), obraId: '' }));
  const tickets = useMemo(() => datos ?? [], [datos]);

  const obras = useMemo(() => [...new Map(tickets.map((t) => [t.obraId, t.obraNombre])).entries()], [tickets]);
  const filtrados = useMemo(() => filtrarTickets(tickets, filtros), [tickets, filtros]);
  const resumen = useMemo(() => resumenGeneral(filtrados), [filtrados]);
  const porObra = useMemo(() => ventasPorObra(filtrados), [filtrados]);
  const porDia = useMemo(() => ventasPorDia(filtrados, filtros.desde, filtros.hasta), [filtrados, filtros]);
  const porFuncion = useMemo(() => ocupacionPorFuncion(filtrados), [filtrados]);
  const porZona = useMemo(() => ventasPorZona(filtrados), [filtrados]);
  const clientes = useMemo(() => mejoresClientes(filtrados), [filtrados]);

  const cambiar = (cambios) => setFiltros((previos) => ({ ...previos, ...cambios }));
  const nombreObra = obras.find(([id]) => id === filtros.obraId)?.[1];
  const descripcion = `${describirPeriodo(filtros)}${nombreObra ? ` · Obra: ${nombreObra}` : ''} · ${filtrados.length} reservas analizadas.`;

  const exportarPdf = () =>
    descargarReportePdf({
      titulo: 'Reporte general de ventas',
      descripcion,
      indicadores: [
        { etiqueta: 'Ingresos', valor: formatearBs(resumen.ingresos) },
        { etiqueta: 'Entradas vendidas', valor: resumen.entradas },
        { etiqueta: 'Reservas', valor: resumen.reservas },
        { etiqueta: 'Cancelaciones', valor: `${resumen.canceladas} (${porcentaje(resumen.tasaCancelacion)})` },
        { etiqueta: 'Ticket promedio', valor: formatearBs(Math.round(resumen.ticketPromedio)) },
        { etiqueta: 'Ocupación promedio', valor: porcentaje(resumen.ocupacionPromedio) },
        { etiqueta: 'Compradores', valor: resumen.compradores },
      ],
      tablas: [
        {
          titulo: 'Ventas por obra',
          columnas: ['Obra', 'Reservas', 'Entradas', 'Canceladas', 'Ingresos'],
          filas: porObra.map((o) => [o.obra, o.reservas, o.entradas, o.canceladas, formatearBs(o.ingresos)]),
          totales: ['Total', resumen.reservas, resumen.entradas, resumen.canceladas, formatearBs(resumen.ingresos)],
        },
        {
          titulo: 'Ocupación por función',
          columnas: ['Función', 'Obra', 'Vendidas', 'Libres', 'Ocupación', 'Ingresos'],
          filas: porFuncion.map((f) => [fechaTabla(f.fecha), f.obra, f.entradas, f.libres, porcentaje(f.ocupacion), formatearBs(f.ingresos)]),
        },
        {
          titulo: 'Ventas por zona',
          columnas: ['Zona', 'Precio', 'Entradas', 'Ingresos'],
          filas: porZona.map((z) => [z.zona, formatearBs(z.precio), z.entradas, formatearBs(z.ingresos)]),
        },
        {
          titulo: 'Ventas por día',
          columnas: ['Día', 'Reservas', 'Entradas', 'Ingresos'],
          filas: porDia.filter((d) => d.reservas > 0).map((d) => [d.dia, d.reservas, d.entradas, formatearBs(d.ingresos)]),
        },
        {
          titulo: 'Mejores clientes',
          columnas: ['Cliente', 'Correo', 'Reservas', 'Entradas', 'Total'],
          filas: clientes.map((c) => [c.nombre, c.email, c.reservas, c.entradas, formatearBs(c.ingresos)]),
        },
      ],
      archivo: `reporte-ventas-${new Date().toISOString().slice(0, 10)}.pdf`,
    });

  const exportarCsv = () =>
    descargarCsv(
      ['Obra', 'Reservas', 'Entradas', 'Canceladas', 'Ingresos (Bs)'],
      porObra.map((o) => [o.obra, o.reservas, o.entradas, o.canceladas, o.ingresos]),
      'ventas-por-obra.csv',
    );

  if (cargando && !datos) return <Cargando texto="Cargando reportes…" />;
  if (error && !datos) return <EstadoError mensaje={error.message} alReintentar={recargar} />;

  return (
    <>
      <header className="admin__cabecera">
        <div>
          <h1>Resumen de ventas</h1>
          <p>{descripcion}</p>
        </div>
        <div className="admin__acciones">
          <button type="button" className="btn btn--chico" onClick={exportarPdf}>
            ⬇ Exportar PDF
          </button>
          <button type="button" className="btn btn--outline btn--chico" onClick={exportarCsv}>
            ⬇ Excel (CSV)
          </button>
          <button type="button" className="btn btn--outline btn--chico" onClick={recargar} disabled={cargando}>
            {cargando ? 'Actualizando…' : '↻ Actualizar'}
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
      </FiltroPeriodo>

      <div className="kpis">
        <Indicador icono="💰" etiqueta="Ingresos" valor={formatearBs(resumen.ingresos)} nota={`Ticket promedio ${formatearBs(Math.round(resumen.ticketPromedio))}`} />
        <Indicador icono="🎟️" etiqueta="Entradas vendidas" valor={resumen.entradas} nota={`${resumen.reservas} reservas confirmadas`} />
        <Indicador icono="🪑" etiqueta="Ocupación promedio" valor={porcentaje(resumen.ocupacionPromedio)} nota={`De ${TOTAL_BUTACAS} butacas por función`} />
        <Indicador icono="↩️" etiqueta="Cancelaciones" valor={resumen.canceladas} nota={`${porcentaje(resumen.tasaCancelacion)} del total`} />
      </div>

      <div className="admin__grid">
        <div className="panel">
          <GraficoColumnas
            titulo="Ingresos por día de compra (Bs)"
            datos={porDia}
            valor={(d) => d.ingresos}
            etiqueta={(d) => d.dia}
            formato={formatearBs}
          />
        </div>
        <div className="panel">
          <GraficoBarras titulo="Ingresos por obra" datos={porObra} valor={(o) => o.ingresos} etiqueta={(o) => o.obra} formato={formatearBs} />
        </div>
      </div>

      <div className="panel">
        <h2 className="panel__titulo">Ocupación por función</h2>
        <GraficoBarras
          datos={porFuncion}
          valor={(f) => f.ocupacion}
          maximo={1}
          etiqueta={(f) => `${fechaTabla(f.fecha)} · ${f.obra}`}
          formato={porcentaje}
          detalle={(f) => `${f.entradas} vendidas, ${f.libres} libres, ${formatearBs(f.ingresos)}`}
        />
      </div>

      <div className="admin__grid">
        <div className="panel">
          <h2 className="panel__titulo">Ventas por zona</h2>
          <table className="tabla">
            <thead>
              <tr>
                <th scope="col">Zona</th>
                <th scope="col">Entradas</th>
                <th scope="col">Ingresos</th>
              </tr>
            </thead>
            <tbody>
              {porZona.map((z) => (
                <tr key={z.zona}>
                  <td>{z.zona}</td>
                  <td>{z.entradas}</td>
                  <td>{formatearBs(z.ingresos)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <h2 className="panel__titulo">Mejores clientes</h2>
          {clientes.length === 0 ? (
            <p className="grafico__vacio">Sin compras en el periodo.</p>
          ) : (
            <table className="tabla">
              <thead>
                <tr>
                  <th scope="col">Cliente</th>
                  <th scope="col">Entradas</th>
                  <th scope="col">Total</th>
                </tr>
              </thead>
              <tbody>
                {clientes.map((c) => (
                  <tr key={c.email}>
                    <td>
                      {c.nombre}
                      <small className="tabla__sub">{c.email}</small>
                    </td>
                    <td>{c.entradas}</td>
                    <td>{formatearBs(c.ingresos)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="panel">
        <h2 className="panel__titulo">Ventas por obra</h2>
        <table className="tabla">
          <thead>
            <tr>
              <th scope="col">Obra</th>
              <th scope="col">Reservas</th>
              <th scope="col">Entradas</th>
              <th scope="col">Canceladas</th>
              <th scope="col">Ingresos</th>
            </tr>
          </thead>
          <tbody>
            {porObra.map((o) => (
              <tr key={o.obraId}>
                <td>
                  <Link to={`/admin/reservas?obra=${o.obraId}`}>{o.obra}</Link>
                </td>
                <td>{o.reservas}</td>
                <td>{o.entradas}</td>
                <td>{o.canceladas}</td>
                <td>{formatearBs(o.ingresos)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              <td>{resumen.reservas}</td>
              <td>{resumen.entradas}</td>
              <td>{resumen.canceladas}</td>
              <td>{formatearBs(resumen.ingresos)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </>
  );
}
