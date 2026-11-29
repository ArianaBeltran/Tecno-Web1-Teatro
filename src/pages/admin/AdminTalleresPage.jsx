import { useMemo, useState } from 'react';
import { GraficoBarras } from '../../components/admin/Graficos.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { Cargando, EstadoError } from '../../components/ui/Estados.jsx';
import { TALLERES } from '../../data/talleres.js';
import { useToast } from '../../hooks/useContexto.js';
import { useCarga } from '../../hooks/useCarga.js';
import { eliminarInscripcion, listarInscripciones } from '../../services/comunidadService.js';
import { descargarCsv, descargarReportePdf } from '../../services/pdf.js';
import { fechaTabla } from '../../utils/fechas.js';
import { formatearBs } from '../../utils/texto.js';

const cargar = () => listarInscripciones();

/** Inscripciones a talleres: cupos, listado por taller y exportación. */
export default function AdminTalleresPage() {
  const { datos, cargando, error, recargar, setDatos } = useCarga(cargar);
  const toast = useToast();
  const [taller, setTaller] = useState('');
  const [porEliminar, setPorEliminar] = useState(null);
  const inscripciones = useMemo(() => datos ?? [], [datos]);

  const resumen = TALLERES.map((t) => {
    const inscritos = inscripciones.filter((i) => i.taller_id === t.id).length;
    return { ...t, inscritos, ingresos: inscritos * t.costo };
  });
  const filtradas = taller ? inscripciones.filter((i) => i.taller_id === taller) : inscripciones;
  const nombreTaller = (id) => TALLERES.find((t) => t.id === id)?.nombre ?? id;

  const columnas = ['Taller', 'Nombre', 'Correo', 'Teléfono', 'Edad', 'Experiencia', 'Fecha'];
  const aFila = (i) => [nombreTaller(i.taller_id), i.nombre, i.correo, i.telefono, i.edad, i.experiencia, fechaTabla(i.created_at)];

  const eliminar = async () => {
    try {
      await eliminarInscripcion(porEliminar.id);
      setDatos((lista) => lista.filter((i) => i.id !== porEliminar.id));
      toast.exito('Inscripción eliminada; el cupo quedó libre.');
    } catch (e) {
      toast.error(e.message);
    } finally {
      setPorEliminar(null);
    }
  };

  if (cargando && !datos) return <Cargando texto="Cargando inscripciones…" />;
  if (error && !datos) return <EstadoError mensaje={error.message} alReintentar={recargar} />;

  return (
    <>
      <header className="admin__cabecera">
        <div>
          <h1>Talleres</h1>
          <p>{inscripciones.length} inscripciones registradas.</p>
        </div>
        <div className="admin__acciones">
          <button
            type="button"
            className="btn btn--chico"
            onClick={() =>
              descargarReportePdf({
                titulo: 'Inscripciones a talleres',
                descripcion: taller ? `Taller: ${nombreTaller(taller)}` : 'Todos los talleres',
                tablas: [
                  {
                    titulo: 'Cupos por taller',
                    columnas: ['Taller', 'Cupos', 'Inscritos', 'Libres', 'Ingreso estimado'],
                    filas: resumen.map((t) => [t.nombre, t.cupos, t.inscritos, Math.max(t.cupos - t.inscritos, 0), formatearBs(t.ingresos)]),
                  },
                  { titulo: 'Participantes', columnas, filas: filtradas.map(aFila) },
                ],
                archivo: 'inscripciones-talleres.pdf',
                horizontal: true,
              })
            }
          >
            ⬇ PDF
          </button>
          <button type="button" className="btn btn--outline btn--chico" onClick={() => descargarCsv(columnas, filtradas.map(aFila), 'inscripciones.csv')}>
            ⬇ Excel (CSV)
          </button>
        </div>
      </header>

      <div className="panel">
        <GraficoBarras
          titulo="Cupos ocupados por taller"
          datos={resumen}
          valor={(t) => t.inscritos / t.cupos}
          maximo={1}
          etiqueta={(t) => t.nombre}
          formato={(v) => `${Math.round(v * 100)}%`}
          detalle={(t) => `${t.inscritos} de ${t.cupos} cupos · ${formatearBs(t.ingresos)}`}
        />
      </div>

      <div className="admin-filtros">
        <label className="admin-filtros__fecha">
          Taller
          <select value={taller} onChange={(e) => setTaller(e.target.value)}>
            <option value="">Todos</option>
            {TALLERES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nombre}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="panel panel--tabla">
        <table className="tabla tabla--compacta">
          <thead>
            <tr>
              <th scope="col">Participante</th>
              <th scope="col">Taller</th>
              <th scope="col">Datos</th>
              <th scope="col">
                <span className="sr-only">Acciones</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {filtradas.length === 0 && (
              <tr>
                <td colSpan={4} className="tabla__vacio">
                  Sin inscripciones.
                </td>
              </tr>
            )}
            {filtradas.map((i) => (
              <tr key={i.id}>
                <td>
                  {i.nombre}
                  <small className="tabla__sub">{i.correo}</small>
                </td>
                <td>
                  {nombreTaller(i.taller_id)}
                  <small className="tabla__sub">{fechaTabla(i.created_at)}</small>
                </td>
                <td>
                  📞 {i.telefono} · {i.edad} años
                  <small className="tabla__sub">{i.experiencia}</small>
                </td>
                <td className="tabla__acciones">
                  <button type="button" className="btn-icono btn-icono--peligro" title="Eliminar inscripción" onClick={() => setPorEliminar(i)}>
                    ✕
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="¿Eliminar inscripción?"
        mensaje={porEliminar ? `${porEliminar.nombre} dejará de estar inscrito en “${nombreTaller(porEliminar.taller_id)}”.` : ''}
        textoConfirmar="Eliminar"
        alConfirmar={eliminar}
        alCancelar={() => setPorEliminar(null)}
      />
    </>
  );
}
