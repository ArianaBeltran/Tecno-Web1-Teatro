import { useState } from 'react';
import { Link } from 'react-router-dom';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import { Cargando, EstadoError, EstadoVacio } from '../../components/ui/Estados.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { CLASIFICACIONES, GENEROS, SALA, TOTAL_BUTACAS } from '../../config/constants.js';
import { useObras, useToast } from '../../hooks/useContexto.js';
import { useCarga } from '../../hooks/useCarga.js';
import {
  crearFuncion,
  eliminarFuncion,
  eliminarObra,
  guardarObra,
  listarObrasAdmin,
  subirArchivo,
} from '../../services/obrasService.js';
import { descargarCsv, descargarReportePdf } from '../../services/pdf.js';
import { reservasAdmin } from '../../services/reservasService.js';
import { deInputLocal, esPasada, fechaLarga, fechaTabla } from '../../utils/fechas.js';
import { porcentaje, reporteFunciones } from '../../utils/reportes.js';
import { capitalizar, formatearBs, slugify } from '../../utils/texto.js';

const cargar = () => listarObrasAdmin();

/* ------------------------------------------------------------------ */
/* Campo de archivo con subida inmediata a Supabase Storage + vista previa */
/* ------------------------------------------------------------------ */
function CampoMedia({ etiqueta, nombre, valor, tipo, carpeta, ayuda, alCambiar }) {
  const [subiendo, setSubiendo] = useState(false);
  const [error, setError] = useState('');

  const elegir = async (evento) => {
    const archivo = evento.target.files?.[0];
    if (!archivo) return;
    setError('');
    setSubiendo(true);
    try {
      alCambiar(nombre, await subirArchivo(archivo, carpeta, tipo));
    } catch (e) {
      setError(e.message);
    } finally {
      setSubiendo(false);
      evento.target.value = '';
    }
  };

  return (
    <div className="campo campo-media">
      <span className="campo-media__etiqueta">{etiqueta}</span>
      <div className={`campo-media__vista campo-media__vista--${nombre}`}>
        {valor ? (
          tipo === 'video' ? (
            <video src={valor} muted controls preload="metadata" />
          ) : (
            <img src={valor} alt={`Vista previa: ${etiqueta}`} />
          )
        ) : (
          <span>{tipo === 'video' ? '🎬' : '🖼️'} Sin archivo</span>
        )}
      </div>
      <div className="campo-media__acciones">
        <label className="btn btn--outline btn--chico">
          {subiendo ? 'Subiendo…' : valor ? 'Cambiar' : 'Subir archivo'}
          <input type="file" accept={tipo === 'video' ? 'video/mp4,video/webm' : 'image/jpeg,image/png,image/webp'} onChange={elegir} disabled={subiendo} hidden />
        </label>
        {valor && (
          <button type="button" className="btn-icono btn-icono--peligro" title="Quitar" onClick={() => alCambiar(nombre, '')}>
            ✕
          </button>
        )}
      </div>
      <input
        type="url"
        className="campo-media__url"
        placeholder="…o pega una URL (https://…)"
        value={valor}
        onChange={(e) => alCambiar(nombre, e.target.value)}
        aria-label={`URL de ${etiqueta}`}
      />
      <small className="campo-media__ayuda">{ayuda}</small>
      {error && <p className="campo__error">{error}</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Formulario de obra (crear / editar)                                 */
/* ------------------------------------------------------------------ */
const VACIA = {
  nombre: '',
  autor: '',
  genero: 'drama',
  clasificacion: 'Todo público',
  duracion_min: 90,
  sinopsis: '',
  poster_url: '',
  banner_url: '',
  trailer_url: '',
  destacada: false,
  activo: true,
};

const aFormulario = (obra) =>
  obra
    ? {
        nombre: obra.nombre,
        autor: obra.autor,
        genero: obra.genero,
        clasificacion: obra.clasificacion,
        duracion_min: obra.duracionMin ?? '',
        sinopsis: obra.sinopsis,
        poster_url: obra.poster ?? '',
        banner_url: obra.banner ?? '',
        trailer_url: obra.trailer ?? '',
        destacada: obra.destacada,
        activo: obra.activo,
      }
    : VACIA;

function FormularioObra({ obra, alGuardar, alCerrar }) {
  const [datos, setDatos] = useState(() => aFormulario(obra));
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const carpeta = `obras/${slugify(datos.nombre) || 'nueva'}`;

  const cambiar = (campo, valor) => setDatos((previos) => ({ ...previos, [campo]: valor }));
  const alEscribir = (e) => cambiar(e.target.name, e.target.type === 'checkbox' ? e.target.checked : e.target.value);

  const enviar = async (evento) => {
    evento.preventDefault();
    if (!evento.currentTarget.reportValidity()) return;
    setError('');
    setGuardando(true);
    try {
      const fila = {
        ...datos,
        nombre: datos.nombre.trim(),
        autor: datos.autor.trim(),
        genero: datos.genero.trim().toLowerCase(),
        sinopsis: datos.sinopsis.trim(),
        duracion_min: datos.duracion_min ? Number(datos.duracion_min) : null,
        poster_url: datos.poster_url || null,
        banner_url: datos.banner_url || null,
        trailer_url: datos.trailer_url || null,
      };
      if (!obra) fila.slug = slugify(fila.nombre);
      await alGuardar(obra?.id ?? null, fila);
    } catch (e) {
      setError(e.message);
      setGuardando(false);
    }
  };

  return (
    <form className="form-obra" onSubmit={enviar}>
      <div className="form-obra__columnas">
        <div>
          <div className="campo">
            <label htmlFor="obra-nombre">Nombre de la obra *</label>
            <input id="obra-nombre" name="nombre" value={datos.nombre} onChange={alEscribir} required minLength={2} maxLength={80} />
          </div>
          <div className="campo">
            <label htmlFor="obra-autor">Autor / dramaturgo *</label>
            <input id="obra-autor" name="autor" value={datos.autor} onChange={alEscribir} required maxLength={80} />
          </div>
          <div className="campo-doble">
            <div className="campo">
              <label htmlFor="obra-genero">Género *</label>
              <input id="obra-genero" name="genero" list="lista-generos" value={datos.genero} onChange={alEscribir} required maxLength={30} />
              <datalist id="lista-generos">
                {GENEROS.map((g) => (
                  <option key={g} value={g} />
                ))}
              </datalist>
            </div>
            <div className="campo">
              <label htmlFor="obra-duracion">Duración (min)</label>
              <input id="obra-duracion" name="duracion_min" type="number" min={10} max={400} value={datos.duracion_min} onChange={alEscribir} />
            </div>
          </div>
          <div className="campo">
            <label htmlFor="obra-clasificacion">Clasificación</label>
            <select id="obra-clasificacion" name="clasificacion" value={datos.clasificacion} onChange={alEscribir}>
              {CLASIFICACIONES.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </div>
          <div className="campo">
            <label htmlFor="obra-sinopsis">
              Sinopsis * <small>{datos.sinopsis.length}/600</small>
            </label>
            <textarea id="obra-sinopsis" name="sinopsis" rows={5} value={datos.sinopsis} onChange={alEscribir} required minLength={20} maxLength={600} />
          </div>
          <div className="form-obra__checks">
            <label className="check">
              <input type="checkbox" name="activo" checked={datos.activo} onChange={alEscribir} />
              <span>Publicada en la cartelera</span>
            </label>
            <label className="check">
              <input type="checkbox" name="destacada" checked={datos.destacada} onChange={alEscribir} />
              <span>Destacada (aparece en el carrusel del inicio)</span>
            </label>
          </div>
        </div>
        <div className="form-obra__media">
          <CampoMedia etiqueta="Póster (vertical 2:3)" nombre="poster_url" tipo="imagen" carpeta={carpeta} valor={datos.poster_url} alCambiar={cambiar} ayuda="JPG/PNG/WebP · máx. 5 MB · ideal 800×1200 px" />
          <CampoMedia etiqueta="Banner del carrusel (5:2)" nombre="banner_url" tipo="imagen" carpeta={carpeta} valor={datos.banner_url} alCambiar={cambiar} ayuda="Ideal 1600×640 px" />
          <CampoMedia etiqueta="Avance en video" nombre="trailer_url" tipo="video" carpeta={carpeta} valor={datos.trailer_url} alCambiar={cambiar} ayuda="MP4/WebM · máx. 50 MB" />
        </div>
      </div>
      {error && (
        <p className="auth-message is-error" role="alert">
          {error}
        </p>
      )}
      <div className="modal__acciones">
        <button type="submit" className="btn" disabled={guardando}>
          {guardando ? 'Guardando…' : obra ? 'Guardar cambios' : 'Crear obra'}
        </button>
        <button type="button" className="btn btn--outline" onClick={alCerrar}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

/* ------------------------------------------------------------------ */
/* Gestión de funciones de una obra                                    */
/* ------------------------------------------------------------------ */
function proximoFinDeSemana() {
  const hoy = new Date(Date.now() - 4 * 3600_000);
  const viernes = new Date(hoy);
  viernes.setUTCDate(hoy.getUTCDate() + (((5 - hoy.getUTCDay() + 7) % 7) || 7));
  return viernes.toISOString().slice(0, 10);
}

function GestorFunciones({ obra, alCambiar }) {
  const toast = useToast();
  const [fecha, setFecha] = useState(`${proximoFinDeSemana()}T19:30`);
  const [sala, setSala] = useState(SALA);
  const [ocupado, setOcupado] = useState(false);
  const [semana, setSemana] = useState(proximoFinDeSemana());

  const ejecutar = async (accion, mensaje) => {
    setOcupado(true);
    try {
      await accion();
      toast.exito(mensaje);
      await alCambiar();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setOcupado(false);
    }
  };

  const agregar = (evento) => {
    evento.preventDefault();
    if (esPasada(deInputLocal(fecha))) {
      toast.error('Elige una fecha futura.');
      return;
    }
    ejecutar(() => crearFuncion(obra.id, deInputLocal(fecha), sala), 'Función agregada.');
  };

  const agregarFinDeSemana = () => {
    const base = new Date(`${semana}T12:00:00Z`);
    const dia = (offset) => new Date(base.getTime() + offset * 86_400_000).toISOString().slice(0, 10);
    const fechas = [`${dia(0)}T19:30`, `${dia(1)}T19:30`, `${dia(2)}T18:00`];
    ejecutar(async () => {
      for (const f of fechas) await crearFuncion(obra.id, deInputLocal(f), sala);
    }, '3 funciones agregadas (vie 19:30, sáb 19:30, dom 18:00).');
  };

  return (
    <div className="funciones-admin">
      <ul className="funciones-admin__lista">
        {obra.funciones.length === 0 && <li className="tabla__vacio">Aún no hay funciones.</li>}
        {obra.funciones.map((f) => (
          <li key={f.id} className={esPasada(f.fecha) ? 'is-past' : undefined}>
            <span>
              {fechaLarga(f.fecha)}
              <small className="tabla__sub">{f.sala}</small>
            </span>
            <button
              type="button"
              className="btn-icono btn-icono--peligro"
              title="Eliminar función"
              disabled={ocupado}
              onClick={() => ejecutar(() => eliminarFuncion(f.id), 'Función eliminada.')}
            >
              ✕
            </button>
          </li>
        ))}
      </ul>

      <form className="funciones-admin__form" onSubmit={agregar}>
        <h3>Agregar función</h3>
        <div className="campo-doble">
          <div className="campo">
            <label htmlFor="funcion-fecha">Fecha y hora (La Paz)</label>
            <input id="funcion-fecha" type="datetime-local" value={fecha} onChange={(e) => setFecha(e.target.value)} required />
          </div>
          <div className="campo">
            <label htmlFor="funcion-sala">Sala</label>
            <input id="funcion-sala" value={sala} onChange={(e) => setSala(e.target.value)} required maxLength={60} />
          </div>
        </div>
        <button type="submit" className="btn btn--chico" disabled={ocupado}>
          + Agregar función
        </button>
      </form>

      <div className="funciones-admin__form">
        <h3>Carga rápida: fin de semana completo</h3>
        <div className="campo">
          <label htmlFor="funcion-semana">Viernes de inicio</label>
          <input id="funcion-semana" type="date" value={semana} onChange={(e) => setSemana(e.target.value)} />
        </div>
        <button type="button" className="btn btn--outline btn--chico" onClick={agregarFinDeSemana} disabled={ocupado}>
          + Viernes, sábado y domingo
        </button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */
export default function AdminObrasPage() {
  const { datos, cargando, error, recargar } = useCarga(cargar);
  const { recargar: recargarCartelera } = useObras();
  const toast = useToast();
  const [editando, setEditando] = useState(null); // obra | 'nueva' | null
  const [funcionesDe, setFuncionesDe] = useState(null);
  const [porEliminar, setPorEliminar] = useState(null);
  const obras = datos ?? [];

  const refrescar = async () => {
    await recargar();
    recargarCartelera();
  };

  const guardar = async (id, fila) => {
    await guardarObra(id, fila);
    toast.exito(id ? 'Obra actualizada.' : `Obra “${fila.nombre}” creada. Ahora agrégale funciones.`);
    setEditando(null);
    await refrescar();
  };

  const alternar = async (obra, campo) => {
    try {
      await guardarObra(obra.id, { nombre: obra.nombre, slug: obra.slug, [campo === 'activo' ? 'activo' : 'destacada']: !obra[campo] });
      await refrescar();
    } catch (e) {
      toast.error(e.message);
    }
  };

  const eliminar = async () => {
    try {
      await eliminarObra(porEliminar.id);
      toast.exito('Obra eliminada.');
      await refrescar();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setPorEliminar(null);
    }
  };

  /** Reporte de obras y ocupación por función (PDF o CSV), con las compras confirmadas. */
  const exportarReporte = async (formato) => {
    try {
      const reservas = await reservasAdmin();
      const funciones = reporteFunciones(obras, reservas);
      const ingresos = funciones.reduce((acc, f) => acc + f.ingresos, 0);
      const entradas = funciones.reduce((acc, f) => acc + f.entradas, 0);
      const columnasFunciones = ['Obra', 'Función', 'Sala', 'Vendidas', 'Libres', 'Ocupación', 'Ingresos (Bs)'];
      const fecha = new Date().toISOString().slice(0, 10);

      if (formato === 'csv') {
        await descargarCsv(
          columnasFunciones,
          funciones.map((f) => [f.obra, fechaTabla(f.fecha), f.sala, f.entradas, f.libres, f.ocupacion, f.ingresos]),
          `obras-y-funciones-${fecha}.csv`,
        );
        return;
      }

      await descargarReportePdf({
        titulo: 'Obras y funciones',
        horizontal: true,
        descripcion: `${obras.length} obras · ${funciones.length} funciones programadas · datos de compras confirmadas.`,
        indicadores: [
          { etiqueta: 'Obras publicadas', valor: obras.filter((o) => o.activo).length },
          { etiqueta: 'Funciones programadas', valor: funciones.length },
          { etiqueta: 'Entradas vendidas', valor: entradas },
          { etiqueta: 'Ingresos', valor: formatearBs(ingresos) },
          { etiqueta: 'Ocupación promedio', valor: porcentaje(funciones.length ? entradas / (funciones.length * TOTAL_BUTACAS) : 0) },
        ],
        tablas: [
          {
            titulo: 'Obras',
            columnas: ['Obra', 'Autor', 'Género', 'Duración', 'Publicada', 'Destacada', 'Funciones próximas'],
            filas: obras.map((o) => [
              o.nombre,
              o.autor,
              capitalizar(o.genero),
              o.duracionMin ? `${o.duracionMin} min` : '—',
              o.activo ? 'Sí' : 'No',
              o.destacada ? 'Sí' : 'No',
              o.funciones.filter((f) => !esPasada(f.fecha)).length,
            ]),
          },
          {
            titulo: 'Ocupación por función',
            columnas: columnasFunciones,
            filas: funciones.map((f) => [f.obra, fechaTabla(f.fecha), f.sala, f.entradas, f.libres, porcentaje(f.ocupacion), formatearBs(f.ingresos)]),
          },
        ],
        archivo: `obras-y-funciones-${fecha}.pdf`,
      });
    } catch (e) {
      toast.error(`No se pudo generar el reporte: ${e.message}`);
    }
  };

  const obraFunciones = funcionesDe ? obras.find((o) => o.id === funcionesDe) : null;

  if (cargando && !datos) return <Cargando texto="Cargando obras…" />;
  if (error && !datos) return <EstadoError mensaje={error.message} alReintentar={recargar} />;

  return (
    <>
      <header className="admin__cabecera">
        <div>
          <h1>Obras y funciones</h1>
          <p>
            {obras.length} obras · {obras.filter((o) => o.activo).length} publicadas. Sube pósters, banners y avances directamente a Supabase Storage.
          </p>
        </div>
        <div className="admin__acciones">
          <button type="button" className="btn btn--outline btn--chico" onClick={() => exportarReporte('pdf')} disabled={obras.length === 0}>
            ⬇ PDF
          </button>
          <button type="button" className="btn btn--outline btn--chico" onClick={() => exportarReporte('csv')} disabled={obras.length === 0}>
            ⬇ Excel (CSV)
          </button>
          <button type="button" className="btn btn--chico" onClick={() => setEditando('nueva')}>
            + Nueva obra
          </button>
        </div>
      </header>

      {obras.length === 0 ? (
        <EstadoVacio icono="🎭" titulo="Todavía no hay obras" mensaje="Crea la primera obra de la temporada." />
      ) : (
        <ul className="obras-admin">
          {obras.map((obra) => {
            const futuras = obra.funciones.filter((f) => !esPasada(f.fecha));
            return (
              <li key={obra.id} className={`obra-admin${obra.activo ? '' : ' is-inactiva'}`}>
                <div className="obra-admin__poster">
                  {obra.poster ? <img src={obra.poster} alt="" loading="lazy" /> : <span aria-hidden="true">🎭</span>}
                </div>
                <div className="obra-admin__info">
                  <h2>
                    <Link to={`/cartelera/${obra.slug}`}>{obra.nombre}</Link>
                  </h2>
                  <p>
                    {obra.autor} · {capitalizar(obra.genero)} · {obra.duracionMin ?? '—'} min
                  </p>
                  <p className="obra-admin__funciones">
                    {futuras.length > 0 ? `${futuras.length} funciones próximas · siguiente ${fechaTabla(futuras[0].fecha)}` : '⚠ Sin funciones próximas'}
                  </p>
                  <div className="obra-admin__chips">
                    <button type="button" className={`chip${obra.activo ? ' is-active' : ''}`} aria-pressed={obra.activo} onClick={() => alternar(obra, 'activo')}>
                      {obra.activo ? '● Publicada' : '○ Oculta'}
                    </button>
                    <button type="button" className={`chip${obra.destacada ? ' is-active' : ''}`} aria-pressed={obra.destacada} onClick={() => alternar(obra, 'destacada')}>
                      {obra.destacada ? '★ Destacada' : '☆ Destacar'}
                    </button>
                    {obra.trailer && <span className="chip chip--info">🎬 Avance</span>}
                  </div>
                </div>
                <div className="obra-admin__acciones">
                  <button type="button" className="btn btn--chico" onClick={() => setEditando(obra)}>
                    Editar
                  </button>
                  <button type="button" className="btn btn--outline btn--chico" onClick={() => setFuncionesDe(obra.id)}>
                    Funciones
                  </button>
                  <button type="button" className="btn-icono btn-icono--peligro" title="Eliminar obra" onClick={() => setPorEliminar(obra)}>
                    🗑
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal abierto={Boolean(editando)} alCerrar={() => setEditando(null)} titulo={editando === 'nueva' ? 'Nueva obra' : 'Editar obra'} className="modal--ancho">
        <FormularioObra key={editando?.id ?? 'nueva'} obra={editando === 'nueva' ? null : editando} alGuardar={guardar} alCerrar={() => setEditando(null)} />
      </Modal>

      <Modal abierto={Boolean(obraFunciones)} alCerrar={() => setFuncionesDe(null)} titulo={`Funciones · ${obraFunciones?.nombre ?? ''}`} className="modal--ancho">
        {obraFunciones && <GestorFunciones obra={obraFunciones} alCambiar={refrescar} />}
      </Modal>

      <ConfirmDialog
        abierto={Boolean(porEliminar)}
        titulo="¿Eliminar la obra?"
        mensaje={porEliminar ? `Se borrarán “${porEliminar.nombre}” y sus funciones. Si tiene reservas no se podrá borrar: en ese caso ocúltala.` : ''}
        textoConfirmar="Eliminar"
        alConfirmar={eliminar}
        alCancelar={() => setPorEliminar(null)}
      />
    </>
  );
}
