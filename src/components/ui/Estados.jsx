/**
 * Estados de interfaz reutilizables: carga, error, vacío y avisos.
 * Garantizan feedback visual en cada consulta (criterio "API REST & Datos").
 */

export function Cargando({ texto = 'Cargando…' }) {
  return (
    <div className="estado estado--cargando" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{texto}</p>
    </div>
  );
}

export function EstadoError({ titulo = 'Algo salió mal', mensaje, alReintentar, reintentando = false }) {
  return (
    <div className="estado estado--error" role="alert">
      <span className="estado__icono" aria-hidden="true">⚠</span>
      <h2 className="estado__titulo">{titulo}</h2>
      {mensaje && <p>{mensaje}</p>}
      {alReintentar && (
        <button type="button" className="btn" onClick={alReintentar} disabled={reintentando}>
          {reintentando ? 'Reintentando…' : 'Reintentar'}
        </button>
      )}
    </div>
  );
}

export function EstadoVacio({ icono = '🎭', titulo, mensaje, children }) {
  return (
    <div className="estado estado--vacio">
      <span className="estado__icono" aria-hidden="true">{icono}</span>
      {titulo && <h2 className="estado__titulo">{titulo}</h2>}
      {mensaje && <p>{mensaje}</p>}
      {children && <div className="estado__acciones">{children}</div>}
    </div>
  );
}

/** Banda informativa. tipo: 'info' | 'advertencia' | 'exito' | 'error'. */
export function Aviso({ tipo = 'info', children, accion }) {
  return (
    <div className={`aviso aviso--${tipo}`} role={tipo === 'error' ? 'alert' : 'status'}>
      <div className="aviso__texto">{children}</div>
      {accion}
    </div>
  );
}

/** Esqueleto de tarjetas mientras llega la primera respuesta de la API. */
export function TarjetasEsqueleto({ cantidad = 4 }) {
  return (
    <div className="cartelera-grid" aria-hidden="true">
      {Array.from({ length: cantidad }, (_, i) => (
        <div key={i} className="card esqueleto">
          <div className="esqueleto__bloque esqueleto__bloque--poster" />
          <div className="esqueleto__bloque esqueleto__bloque--titulo" />
          <div className="esqueleto__bloque" />
          <div className="esqueleto__bloque esqueleto__bloque--corto" />
        </div>
      ))}
    </div>
  );
}
