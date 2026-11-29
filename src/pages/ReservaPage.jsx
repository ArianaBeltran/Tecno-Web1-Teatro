import { useCallback, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import EstadoCartelera from '../components/obras/EstadoCartelera.jsx';
import MapaButacas from '../components/reserva/MapaButacas.jsx';
import ResumenReserva from '../components/reserva/ResumenReserva.jsx';
import SelectorFuncion from '../components/reserva/SelectorFuncion.jsx';
import EncabezadoPagina from '../components/ui/EncabezadoPagina.jsx';
import { Aviso, Cargando, EstadoVacio } from '../components/ui/Estados.jsx';
import { MAX_BUTACAS_POR_RESERVA } from '../config/constants.js';
import { API_CONFIGURADA } from '../config/env.js';
import { useAuth, useObras, useReservas, useToast } from '../hooks/useContexto.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useSeleccionButacas } from '../hooks/useSeleccionButacas.js';
import { useValidacion } from '../hooks/useValidacion.js';
import { esPasada } from '../utils/fechas.js';

const MENSAJES = {
  nombre: {
    requerido: 'Escribe el nombre de quien asistirá.',
    formato: 'Usa solo letras y espacios (3 a 60 caracteres).',
    corto: 'Usa solo letras y espacios (3 a 60 caracteres).',
  },
};

/** RF-02: reserva de entradas con mapa interactivo de butacas. */
export default function ReservaPage() {
  useDocumentTitle('Reserva de entradas');
  const { obras, status } = useObras();
  const { usuario } = useAuth();
  const { crearReserva } = useReservas();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [parametros, setParametros] = useSearchParams();
  const [mensaje, setMensaje] = useState(null);
  const [confirmada, setConfirmada] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const validacion = useValidacion(MENSAJES, 'reserva');

  // La obra y la función viven en la URL: /reservas?obra=hamlet&funcion=…
  const conFunciones = useMemo(() => obras.filter((o) => o.funciones.some((f) => !esPasada(f.fecha))), [obras]);
  const obra = obras.find((o) => o.slug === parametros.get('obra')) ?? conFunciones[0] ?? obras[0] ?? null;
  const funcionesFuturas = useMemo(() => (obra ? obra.funciones.filter((f) => !esPasada(f.fecha)) : []), [obra]);
  const funcion = funcionesFuturas.find((f) => f.id === parametros.get('funcion')) ?? funcionesFuturas[0] ?? null;

  const { seleccion, ocupadas, detalle, total, alternar, limpiar, cargandoMapa, refrescarOcupadas } = useSeleccionButacas(
    funcion?.id ?? null,
  );

  const cambiarObra = (slug) => {
    setParametros({ obra: slug }, { replace: true });
    setMensaje(null);
    setConfirmada(null);
  };

  const cambiarFuncion = (id) => {
    setParametros({ obra: obra.slug, funcion: id }, { replace: true });
    setMensaje(null);
    setConfirmada(null);
  };

  const elegirButaca = useCallback(
    (id) => {
      const resultado = alternar(id);
      setMensaje(resultado.ok ? null : { tipo: 'error', texto: resultado.mensaje });
      setConfirmada(null);
    },
    [alternar],
  );

  const confirmar = async (evento) => {
    evento.preventDefault();
    if (!API_CONFIGURADA) {
      toast.error('Modo demostración: configura Supabase para guardar reservas reales.');
      return;
    }
    if (!usuario) {
      toast.info('Inicia sesión para confirmar. Tus butacas quedan guardadas.');
      navigate('/ingresar', { state: { desde: location, motivo: 'Inicia sesión para confirmar tu reserva.' } });
      return;
    }
    if (!validacion.validarFormulario(evento.currentTarget)) return;

    const nombre = String(new FormData(evento.currentTarget).get('nombre')).trim().replace(/\s+/g, ' ');
    setEnviando(true);
    try {
      const { ticket, correo } = await crearReserva({ funcion, asientos: seleccion, nombre });
      limpiar();
      refrescarOcupadas();
      setConfirmada({ ...ticket, correoEnviado: correo.enviado });
      setMensaje(null);
      toast.exito(
        correo.enviado ? `Reserva ${ticket.codigo} confirmada. Te enviamos el comprobante a ${usuario.email}.` : `Reserva ${ticket.codigo} confirmada.`,
      );
    } catch (error) {
      setMensaje({ tipo: 'error', texto: error.message });
      toast.error(error.message);
      refrescarOcupadas();
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="section section--noche">
      <div className="container">
        <EncabezadoPagina
          titulo="Reserva de entradas"
          intro={`Elige la obra y la función, y selecciona tus butacas en el mapa de la sala (máximo ${MAX_BUTACAS_POR_RESERVA} por reserva).`}
        />
        <EstadoCartelera />
        {!API_CONFIGURADA && (
          <Aviso tipo="advertencia">
            Modo demostración: puedes explorar el mapa, pero para guardar reservas conecta tu base de datos de Supabase.
          </Aviso>
        )}

        {status === 'loading' && obras.length === 0 && <Cargando texto="Cargando funciones…" />}

        {status !== 'loading' && !obra && (
          <EstadoVacio titulo="No hay obras en cartelera" mensaje="Vuelve pronto para reservar la próxima temporada." />
        )}

        {obra && (
          <form className="reserva" onSubmit={confirmar} noValidate>
            <SelectorFuncion
              obras={obras}
              obra={obra}
              funcion={funcion}
              funcionesFuturas={funcionesFuturas}
              alCambiarObra={cambiarObra}
              alCambiarFuncion={cambiarFuncion}
            />

            {funcion ? (
              <div className="reserva__layout">
                <MapaButacas ocupadas={ocupadas} seleccion={seleccion} alElegir={elegirButaca} cargando={cargandoMapa} />
                <ResumenReserva
                  obra={obra}
                  funcion={funcion}
                  detalle={detalle}
                  total={total}
                  usuario={usuario}
                  validacion={validacion}
                  mensaje={mensaje}
                  confirmada={confirmada}
                  enviando={enviando}
                  alLimpiar={() => {
                    limpiar();
                    setMensaje(null);
                  }}
                />
              </div>
            ) : (
              <EstadoVacio
                icono="🗓️"
                titulo="Sin funciones disponibles"
                mensaje="Todas las funciones de esta obra ya se realizaron. Elige otra obra."
              />
            )}
          </form>
        )}
      </div>
    </section>
  );
}
