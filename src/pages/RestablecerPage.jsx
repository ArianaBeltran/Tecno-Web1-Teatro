import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CampoError from '../components/ui/CampoError.jsx';
import { Aviso } from '../components/ui/Estados.jsx';
import { useAuth, useToast } from '../hooks/useContexto.js';
import { useDocumentTitle } from '../hooks/useDocumentTitle.js';
import { useValidacion } from '../hooks/useValidacion.js';
import { cambiarPassword } from '../services/authService.js';

const MENSAJES = {
  password: { requerido: 'Escribe tu nueva contraseña.', corto: 'Debe tener al menos 8 caracteres.' },
  confirmar: {
    requerido: 'Repite la contraseña.',
    validar: (valor, campo) => (valor !== campo.form.elements.password.value ? 'Las contraseñas no coinciden.' : ''),
  },
};

/** Destino del enlace "recuperar contraseña" que llega al correo. */
export default function RestablecerPage() {
  useDocumentTitle('Nueva contraseña');
  const { usuario, cargando } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [enviando, setEnviando] = useState(false);
  const { registrar, errores, idError, validarFormulario } = useValidacion(MENSAJES, 'nueva');

  const enviar = async (evento) => {
    evento.preventDefault();
    if (!validarFormulario(evento.currentTarget)) return;
    setEnviando(true);
    try {
      await cambiarPassword(new FormData(evento.currentTarget).get('password'));
      toast.exito('Tu contraseña se actualizó.');
      navigate('/', { replace: true });
    } catch (error) {
      toast.error(error.message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <section className="login">
      <div className="login-card">
        <p className="login-brand">Teatro UCB</p>
        <h1>Crea una contraseña nueva</h1>
        {!cargando && !usuario ? (
          <Aviso tipo="advertencia" accion={<Link className="btn btn--chico" to="/ingresar">Ingresar</Link>}>
            El enlace expiró o ya se usó. Pide uno nuevo desde “¿Olvidaste tu contraseña?”.
          </Aviso>
        ) : (
          <form className="login-form" onSubmit={enviar} noValidate>
            <div className="campo">
              <label htmlFor="nueva-password">Nueva contraseña</label>
              <input {...registrar('password')} type="password" required minLength={8} autoComplete="new-password" />
              <CampoError id={idError('password')} mensaje={errores.password} />
            </div>
            <div className="campo">
              <label htmlFor="nueva-confirmar">Repite la contraseña</label>
              <input {...registrar('confirmar')} type="password" required autoComplete="new-password" />
              <CampoError id={idError('confirmar')} mensaje={errores.confirmar} />
            </div>
            <button type="submit" className="btn" disabled={enviando}>
              {enviando ? 'Guardando…' : 'Guardar contraseña'}
            </button>
          </form>
        )}
      </div>
    </section>
  );
}
