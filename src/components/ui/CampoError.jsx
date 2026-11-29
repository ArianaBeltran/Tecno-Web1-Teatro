/** Mensaje de error de un campo, enlazado con aria-describedby. */
export default function CampoError({ id, mensaje }) {
  if (!mensaje) return null;
  return (
    <p id={id} className="campo__error" role="alert">
      {mensaje}
    </p>
  );
}
