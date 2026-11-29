/** Título principal de cada vista (un único <h1> por ruta). */
export default function EncabezadoPagina({ titulo, intro, children }) {
  return (
    <header className="pagina__encabezado">
      <h1 className="section__title">{titulo}</h1>
      {intro && <p className="section__intro">{intro}</p>}
      {children}
    </header>
  );
}
