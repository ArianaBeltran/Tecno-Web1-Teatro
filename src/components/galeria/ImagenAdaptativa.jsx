import { rutaPublica } from '../../utils/texto.js';

/**
 * Imagen adaptativa con <picture> (RF-03): WebP/JPG grande desde 700 px
 * y JPG liviano en móviles.
 */
export default function ImagenAdaptativa({ base, alt, loading = 'lazy' }) {
  return (
    <picture>
      <source media="(min-width: 700px)" srcSet={rutaPublica(`/images/${base}-lg.webp`)} type="image/webp" />
      <source media="(min-width: 700px)" srcSet={rutaPublica(`/images/${base}-lg.jpg`)} type="image/jpeg" />
      <img src={rutaPublica(`/images/${base}-sm.jpg`)} alt={alt} loading={loading} width="480" height="300" />
    </picture>
  );
}
