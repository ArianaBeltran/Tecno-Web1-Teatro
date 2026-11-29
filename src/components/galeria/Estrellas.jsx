/** Calificación de 0 a 5 estrellas (solo lectura). */
export default function Estrellas({ valor }) {
  const llenas = Math.round(valor);
  return (
    <span className="estrellas-lectura" role="img" aria-label={`${valor.toFixed(1)} de 5 estrellas`}>
      {'★'.repeat(llenas)}
      {'☆'.repeat(5 - llenas)}
    </span>
  );
}
