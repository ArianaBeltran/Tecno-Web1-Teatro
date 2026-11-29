import { funcionesDeFinDeSemana } from '../utils/fechas.js';

/** Ruta de los archivos multimedia incluidos en /public/media. */
const media = (slug) => ({
  poster: `/media/${slug}-poster.jpg`,
  banner: `/media/${slug}-banner.jpg`,
  trailer: `/media/${slug}.mp4`,
});

/**
 * Cartelera incluida en la app. Se usa:
 *  - en "modo demostración" (sin .env de Supabase), y
 *  - como respaldo si la base de datos no responde.
 * Los mismos datos se cargan en Supabase con supabase/schema.sql.
 */
export const CONTENIDO_OBRAS = [
  {
    slug: 'hamlet',
    nombre: 'Hamlet',
    autor: 'William Shakespeare',
    genero: 'tragedia',
    duracionMin: 120,
    clasificacion: 'Mayores de 12',
    destacada: true,
    ...media('hamlet'),
    sinopsis:
      'El príncipe de Dinamarca descubre que su padre fue asesinado por su propio tío. Entre la duda, la fingida locura y la venganza, Hamlet enfrenta la pregunta más antigua del teatro: actuar o no actuar.',
  },
  {
    slug: 'el-avaro',
    nombre: 'El avaro',
    autor: 'Molière',
    genero: 'comedia',
    duracionMin: 90,
    clasificacion: 'Todo público',
    destacada: true,
    ...media('el-avaro'),
    sinopsis:
      'Harpagón ama su dinero por encima de todo, incluso de sus hijos. Sus intentos de casarlos por conveniencia desatan enredos, disfraces y una carcajada tras otra.',
  },
  {
    slug: 'la-casa-de-bernarda-alba',
    nombre: 'La casa de Bernarda Alba',
    autor: 'Federico García Lorca',
    genero: 'tragedia',
    duracionMin: 95,
    clasificacion: 'Mayores de 12',
    destacada: true,
    ...media('la-casa-de-bernarda-alba'),
    sinopsis:
      'Tras la muerte de su marido, Bernarda impone ocho años de luto riguroso a sus cinco hijas. El encierro, las apariencias y el deseo de libertad chocan hasta desencadenar un desenlace inevitable.',
  },
  {
    slug: 'bodas-de-sangre',
    nombre: 'Bodas de sangre',
    autor: 'Federico García Lorca',
    genero: 'tragedia',
    duracionMin: 105,
    clasificacion: 'Mayores de 14',
    destacada: false,
    ...media('bodas-de-sangre'),
    sinopsis:
      'Una boda en el campo andaluz se convierte en tragedia cuando la novia huye con Leonardo, su antiguo amor. La luna y la muerte acechan a los amantes en el bosque.',
  },
  {
    slug: 'casa-de-munecas',
    nombre: 'Casa de muñecas',
    autor: 'Henrik Ibsen',
    genero: 'drama',
    duracionMin: 100,
    clasificacion: 'Mayores de 14',
    destacada: false,
    ...media('casa-de-munecas'),
    sinopsis:
      'Nora vive como la esposa ideal hasta que un secreto del pasado sale a la luz. Su decisión final desafió las normas de su época y sigue generando debate hoy.',
  },
  {
    slug: 'el-enfermo-imaginario',
    nombre: 'El enfermo imaginario',
    autor: 'Molière',
    genero: 'comedia',
    duracionMin: 85,
    clasificacion: 'Todo público',
    destacada: false,
    ...media('el-enfermo-imaginario'),
    sinopsis:
      'Argán está convencido de que padece todas las enfermedades del mundo y quiere casar a su hija con un médico. Su criada Toñita urde un plan para desenmascarar a los farsantes.',
  },
  {
    slug: 'la-vida-es-sueno',
    nombre: 'La vida es sueño',
    autor: 'Pedro Calderón de la Barca',
    genero: 'drama',
    duracionMin: 110,
    clasificacion: 'Mayores de 12',
    destacada: false,
    ...media('la-vida-es-sueno'),
    sinopsis:
      'Segismundo, encerrado desde niño en una torre por una profecía, es llevado al palacio para probar su destino. ¿Es la vida real o solo un sueño?',
  },
];

/** Cartelera de respaldo con funciones en los próximos fines de semana (dos obras por semana). */
export function crearCarteleraRespaldo(ahora = new Date()) {
  return CONTENIDO_OBRAS.map((obra, indice) => ({
    id: obra.slug,
    ...obra,
    duracion_min: obra.duracionMin,
    poster_url: obra.poster,
    banner_url: obra.banner,
    trailer_url: obra.trailer,
    funciones: funcionesDeFinDeSemana(Math.floor(indice / 2), ahora, indice % 2).map((fecha) => ({
      id: `${obra.slug}__${fecha}`,
      fecha_hora: fecha,
    })),
  }));
}
