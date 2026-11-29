import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Aviso } from '../components/ui/Estados.jsx';
import CampoError from '../components/ui/CampoError.jsx';
import { API_CONFIGURADA } from '../config/env.js';
import { useAuth, useToast } from '../hooks/useContexto.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useValidacion } from '../hooks/useValidacion.js';
import { enviarRecuperacion, reenviarConfirmacion } from '../services/authService.js';
import { primerNombre } from '../utils/texto.js';

const MENSAJES = {
  nombre: { requerido: 'Escribe tu nombre.', corto: 'Tu nombre debe tener al menos 2 letras.' },
  email: { requerido: 'Escribe tu correo electrónico.', formato: 'Escribe un correo válido (ej.: nombre@gmail.com).' },
  telefono: { formato: 'Debe tener 8 dígitos y empezar con 6 o 7.' },
  password: { requerido: 'Escribe tu contraseña.', corto: 'La contraseña debe tener al menos 8 caracteres.' },
  confirmar: {
    requerido: 'Repite tu contraseña.',
    validar: (valor, campo) => (valor !== campo.form.elements.password.value ? 'Las contraseñas no coinciden.' : ''),
  },
};

const TITULOS = { ingresar: 'Bienvenido', registro: 'Crea tu cuenta', recuperar: 'Recupera tu contraseña' };

/**
 * Ingreso, registro y recuperación con Supabase Auth.
 * Al registrarse, Supabase envía un correo de confirmación al Gmail del usuario.
 */
export default function LoginPage() {
  const location = useLocation();
  const [modo, setModo] = useState(location.state?.modo === 'recuperar' ? 'recuperar' : 'ingresar');
  const [enviando, setEnviando] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [pendiente, setPendiente] = useState(null); // correo que falta confirmar
  const { usuario, ingresar, registrar, salir, esAdmin } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [parametros] = useSearchParams();
  const validacion = useValidacion(MENSAJES, 'auth');
  useDocumentTitle(TITULOS[modo]);

  const desde = location.state?.desde;
  const destino = desde ? `${desde.pathname}${desde.search ?? ''}` : '/';

  useEffect(() => {
    if (parametros.get('confirmado')) toast.exito('¡Correo confirmado! Ya puedes usar tu cuenta.');
  }, [parametros, toast]);

  const cambiarModo = (nuevo) => {
    setModo(nuevo);
    setErrorGeneral('');
    setPendiente(null);
    validacion.limpiarErrores();
  };

  const enviar = async (evento) => {
    evento.preventDefault();
    setErrorGeneral('');
    if (!validacion.validarFormulario(evento.currentTarget)) return;
    const datos = Object.fromEntries(new FormData(evento.currentTarget));
    setEnviando(true);
    try {
      if (modo === 'recuperar') {
        await enviarRecuperacion(datos.email);
        toast.exito('Te enviamos un enlace para cambiar tu contraseña. Revisa tu Gmail.');
        cambiarModo('ingresar');
      } else if (modo === 'registro') {
        const { requiereConfirmacion } = await registrar(datos);
        if (requiereConfirmacion) {
          setPendiente(datos.email);
        } else {
          toast.exito(`¡Bienvenido, ${primerNombre(datos.nombre)}!`);
          navigate(destino, { replace: true });
        }
      } else {
        const perfil = await ingresar(datos);
        toast.exito(`¡Hola, ${primerNombre(perfil.nombre)}!`);
        navigate(perfil.rol === 'admin' && !desde ? '/admin' : destino, { replace: true });
      }
    } catch (error) {
      setErrorGeneral(error.message);
      if (/confirmaste/.test(error.message)) setPendiente(datos.email);
    } finally {
      setEnviando(false);
    }
  };

  const reenviar = async () => {
    try {
      await reenviarConfirmacion(pendiente);
      toast.exito(`Reenviamos el correo de confirmación a ${pendiente}.`);
    } catch (error) {
      toast.error(error.message);
    }
  };

  if (usuario && !enviando) {
    return (
      <section className="login">
        <div className="login-card">
          <p className="login-brand">Teatro UCB</p>
          <h1>Ya iniciaste sesión</h1>
          <p className="login-intro">
            Estás conectado como <strong>{usuario.nombre}</strong> ({usuario.email}){esAdmin && ' · Administrador'}.
          </p>
          <div className="login-acciones">
            <Link to={esAdmin ? '/admin' : '/mis-reservas'} className="btn">
              {esAdmin ? 'Ir al panel' : 'Ver mis entradas'}
            </Link>
            <button type="button" className="btn btn--outline" onClick={salir}>
              Cerrar sesión
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (pendiente && modo === 'registro') {
    return (
      <section className="login">
        <div className="login-card login-card--centro">
          <p className="login-icono" aria-hidden="true">📧</p>
          <h1>Revisa tu correo</h1>
          <p className="login-intro">
            Te enviamos un enlace de confirmación a <strong>{pendiente}</strong>. Ábrelo desde tu Gmail para activar tu
            cuenta y luego inicia sesión. Si no lo ves, busca en <em>Spam</em> o <em>Promociones</em>.
          </p>
          <div className="login-acciones">
            <button type="button" className="btn" onClick={() => cambiarModo('ingresar')}>
              Ya confirmé, iniciar sesión
            </button>
            <button type="button" className="btn btn--outline" onClick={reenviar}>
              Reenviar correo
            </button>
          </div>
        </div>
      </section>
    );
  }

  const { registrar: campo, errores, idError } = validacion;
  const esRegistro = modo === 'registro';

  return (
    <section className="login">
      <div className="login-card">
        <p className="login-brand">Teatro UCB</p>
        <h1>{TITULOS[modo]}</h1>
        <p className="login-intro">
          {modo === 'recuperar'
            ? 'Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.'
            : 'Con tu cuenta compras entradas, descargas tus tickets en PDF y recibes la confirmación en tu Gmail.'}
        </p>

        {!API_CONFIGURADA && (
          <Aviso tipo="advertencia">
            Supabase no está configurado: completa el archivo <code>.env</code> siguiendo GUIA-CONFIGURACION.md.
          </Aviso>
        )}
        {location.state?.motivo && <Aviso tipo="info">{location.state.motivo}</Aviso>}

        {modo !== 'recuperar' && (
          <div className="login-modos" role="tablist" aria-label="Tipo de acceso">
            <button type="button" role="tab" aria-selected={!esRegistro} className={`login-modo${!esRegistro ? ' is-selected' : ''}`} onClick={() => cambiarModo('ingresar')}>
              Ingresar
            </button>
            <button type="button" role="tab" aria-selected={esRegistro} className={`login-modo${esRegistro ? ' is-selected' : ''}`} onClick={() => cambiarModo('registro')}>
              Crear cuenta
            </button>
          </div>
        )}

        <form className="login-form" onSubmit={enviar} noValidate key={modo}>
          {esRegistro && (
            <div className="campo">
              <label htmlFor="auth-nombre">Nombre completo</label>
              <input {...campo('nombre')} type="text" required minLength={2} maxLength={60} autoComplete="name" />
              <CampoError id={idError('nombre')} mensaje={errores.nombre} />
            </div>
          )}
          <div className="campo">
            <label htmlFor="auth-email">Correo electrónico</label>
            <input {...campo('email')} type="email" required autoComplete="email" placeholder="tu.nombre@gmail.com" defaultValue={pendiente ?? ''} />
            <CampoError id={idError('email')} mensaje={errores.email} />
          </div>
          {esRegistro && (
            <div className="campo">
              <label htmlFor="auth-telefono">
                Celular <small>(opcional)</small>
              </label>
              <input {...campo('telefono')} type="tel" inputMode="numeric" pattern="[67][0-9]{7}" maxLength={8} placeholder="71234567" />
              <CampoError id={idError('telefono')} mensaje={errores.telefono} />
            </div>
          )}
          {modo !== 'recuperar' && (
            <div className="campo">
              <label htmlFor="auth-password">Contraseña</label>
              <input {...campo('password')} type="password" required minLength={8} autoComplete={esRegistro ? 'new-password' : 'current-password'} />
              <CampoError id={idError('password')} mensaje={errores.password} />
            </div>
          )}
          {esRegistro && (
            <div className="campo">
              <label htmlFor="auth-confirmar">Repite la contraseña</label>
              <input {...campo('confirmar')} type="password" required autoComplete="new-password" />
              <CampoError id={idError('confirmar')} mensaje={errores.confirmar} />
            </div>
          )}

          {errorGeneral && (
            <p className="auth-message is-error" role="alert">
              {errorGeneral}
              {pendiente && (
                <>
                  {' '}
                  <button type="button" className="enlace" onClick={reenviar}>
                    Reenviar confirmación
                  </button>
                </>
              )}
            </p>
          )}

          <button type="submit" className="btn" disabled={enviando || !API_CONFIGURADA}>
            {enviando ? 'Un momento…' : modo === 'recuperar' ? 'Enviar enlace' : esRegistro ? 'Crear cuenta' : 'Iniciar sesión'}
          </button>
        </form>

        <p className="login-nota">
          {modo === 'ingresar' && (
            <button type="button" className="enlace" onClick={() => cambiarModo('recuperar')}>
              ¿Olvidaste tu contraseña?
            </button>
          )}
          {modo === 'recuperar' && (
            <button type="button" className="enlace" onClick={() => cambiarModo('ingresar')}>
              ← Volver a iniciar sesión
            </button>
          )}
          {modo === 'registro' && 'Te enviaremos un correo para confirmar tu cuenta. Tu contraseña se guarda cifrada en Supabase.'}
        </p>
      </div>
    </section>
  );
}
