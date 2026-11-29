import { diaLaPaz } from '../../utils/fechas.js';

const hoy = () => diaLaPaz(new Date().toISOString());
const haceDias = (n) => diaLaPaz(new Date(Date.now() - n * 86_400_000).toISOString());
const inicioMes = () => `${hoy().slice(0, 8)}01`;

export const PERIODOS = [
  { id: '7', texto: '7 días', rango: () => ({ desde: haceDias(6), hasta: hoy() }) },
  { id: '30', texto: '30 días', rango: () => ({ desde: haceDias(29), hasta: hoy() }) },
  { id: 'mes', texto: 'Este mes', rango: () => ({ desde: inicioMes(), hasta: hoy() }) },
  { id: 'todo', texto: 'Todo', rango: () => ({ desde: '', hasta: '' }) },
];

/** Selector de periodo (atajos + rango personalizado) en una sola fila. */
export default function FiltroPeriodo({ filtros, alCambiar, children }) {
  return (
    <div className="admin-filtros">
      <div className="admin-filtros__atajos" role="group" aria-label="Periodo rápido">
        {PERIODOS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`chip${filtros.periodo === p.id ? ' is-active' : ''}`}
            aria-pressed={filtros.periodo === p.id}
            onClick={() => alCambiar({ periodo: p.id, ...p.rango() })}
          >
            {p.texto}
          </button>
        ))}
      </div>
      <label className="admin-filtros__fecha">
        Desde
        <input type="date" value={filtros.desde} max={filtros.hasta || undefined} onChange={(e) => alCambiar({ periodo: 'rango', desde: e.target.value })} />
      </label>
      <label className="admin-filtros__fecha">
        Hasta
        <input type="date" value={filtros.hasta} min={filtros.desde || undefined} onChange={(e) => alCambiar({ periodo: 'rango', hasta: e.target.value })} />
      </label>
      {children}
    </div>
  );
}
