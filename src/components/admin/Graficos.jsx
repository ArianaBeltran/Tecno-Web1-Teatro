import { useState } from 'react';

/**
 * Gráficos livianos en HTML/CSS (sin librerías): una sola serie, un color,
 * barras finas con extremo redondeado y tooltip al pasar el mouse o enfocar.
 * Cada gráfico tiene además su tabla equivalente en la página (accesibilidad).
 */

/** Columnas verticales (ej.: ingresos por día). */
export function GraficoColumnas({ datos, valor, etiqueta, formato = String, titulo, alto = 180 }) {
  const [activo, setActivo] = useState(null);
  const maximo = Math.max(1, ...datos.map(valor));
  const cadaCuanto = Math.ceil(datos.length / 8);

  if (datos.length === 0) return <p className="grafico__vacio">Sin datos en el periodo.</p>;

  return (
    <figure className="grafico">
      {titulo && <figcaption className="grafico__titulo">{titulo}</figcaption>}
      <div className="grafico__ejes">
        <span className="grafico__max">{formato(maximo)}</span>
        <div className="grafico__columnas" style={{ height: alto }} onMouseLeave={() => setActivo(null)}>
          {datos.map((d, i) => {
            const v = valor(d);
            return (
              <button
                type="button"
                key={etiqueta(d)}
                className={`grafico__col${activo === i ? ' is-activo' : ''}`}
                onMouseEnter={() => setActivo(i)}
                onFocus={() => setActivo(i)}
                onBlur={() => setActivo(null)}
                aria-label={`${etiqueta(d)}: ${formato(v)}`}
              >
                <span className="grafico__barra" style={{ height: `${(v / maximo) * 100}%` }} />
                {activo === i && (
                  <span className="grafico__tooltip" role="tooltip">
                    <strong>{formato(v)}</strong>
                    {etiqueta(d)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
      <div className="grafico__etiquetas" aria-hidden="true">
        {datos.map((d, i) => (
          <span key={etiqueta(d)}>{i % cadaCuanto === 0 ? etiqueta(d).slice(5) : ''}</span>
        ))}
      </div>
    </figure>
  );
}

/** Barras horizontales con etiqueta directa (ej.: ingresos por obra, ocupación). */
export function GraficoBarras({ datos, valor, etiqueta, formato = String, maximo, titulo, detalle }) {
  const tope = maximo ?? Math.max(1, ...datos.map(valor));
  if (datos.length === 0) return <p className="grafico__vacio">Sin datos en el periodo.</p>;

  return (
    <figure className="grafico">
      {titulo && <figcaption className="grafico__titulo">{titulo}</figcaption>}
      <ul className="grafico__barras">
        {datos.map((d) => {
          const v = valor(d);
          return (
            <li key={etiqueta(d)} title={detalle ? detalle(d) : `${etiqueta(d)}: ${formato(v)}`}>
              <span className="grafico__nombre">{etiqueta(d)}</span>
              <span className="grafico__pista">
                <span className="grafico__relleno" style={{ width: `${Math.min(100, (v / tope) * 100)}%` }} />
              </span>
              <span className="grafico__valor">{formato(v)}</span>
            </li>
          );
        })}
      </ul>
    </figure>
  );
}

/** Tarjeta de indicador (KPI). */
export function Indicador({ etiqueta, valor, nota, icono }) {
  return (
    <div className="kpi">
      <p className="kpi__etiqueta">
        {icono && <span aria-hidden="true">{icono} </span>}
        {etiqueta}
      </p>
      <p className="kpi__valor">{valor}</p>
      {nota && <p className="kpi__nota">{nota}</p>}
    </div>
  );
}
