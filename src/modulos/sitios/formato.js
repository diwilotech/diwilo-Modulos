// Formato del contenido (`datos`) de cada sección y opciones de voz del sitio. Lo usan la API, la IA y el editor de la pantalla.
// Formato del contenido de cada sección (lo que va en `datos`). Todo opcional salvo lo obvio; los textos son los reales del cliente.
export const FORMATO = {
  hero: { kicker: 'texto corto sobre el título', titulo: '…', texto: '…', boton: { texto: 'Conócenos', href: 'nosotros.html' }, imagen: 'https://…jpg', video: 'https://…mp4 (opcional)' },
  cifras: { items: [{ valor: '1928', sufijo: '+', etiqueta: 'año de fundación' }] },
  quienes: { titulo: '…', texto: 'párrafos separados por línea en blanco', imagen: 'https://…', valores: ['Servicio', 'Integridad'] },
  programas: { titulo: '…', intro: '…', items: [{ icono: 'bi-heart-pulse', titulo: '…', texto: '…', href: 'salud.html', imagen: 'https://… (opcional)', enlace: 'Ver más' }] },
  servicios: { titulo: '…', intro: '…', items: [{ icono: 'bi-star', titulo: '…', texto: '…', href: '…' }] },
  timeline: { titulo: '…', items: [{ anio: '1928', titulo: '…', texto: '…' }] },
  pasos: { titulo: '…', items: [{ titulo: '…', texto: '…' }] },
  galeria: { titulo: '…', imagenes: [{ src: 'https://…', alt: 'descripción' }] },
  testimonios: { titulo: '…', items: [{ texto: '…', nombre: '…', cargo: '…', foto: 'https://…' }] },
  casos: { titulo: '…', items: [{ titulo: '…', texto: '…', resultado: '…', imagen: 'https://…', href: '…' }] },
  equipo: { titulo: '…', items: [{ nombre: '…', cargo: '…', foto: 'https://…' }] },
  aliados: { titulo: '…', items: [{ nombre: '…', logo: 'https://…', href: 'https://…' }] },
  noticias: { titulo: '…', items: [{ titulo: '…', fecha: '14 dic 2026', resumen: '…', imagen: 'https://…', href: '…' }] },
  eventos: { titulo: '…', items: [{ fecha: '20 ene', titulo: '…', lugar: '…', href: '…' }] },
  buscador: { titulo: '…', placeholder: '¿Qué trámite buscas?', accion: 'https://… (opcional)', accesos: [{ icono: 'bi-file-text', titulo: '…', href: '…' }] },
  transparencia: { titulo: '…', items: [{ titulo: 'Estados financieros', anio: '2025', href: 'https://…pdf' }] },
  precios: { titulo: '…', planes: [{ nombre: '…', precio: '$99.000', periodo: 'mes', items: ['…'], destacado: true, boton: 'Elegir', href: '…' }] },
  faq: { titulo: '…', items: [{ pregunta: '…', respuesta: '…' }] },
  donar: { titulo: '…', texto: '…', boton: { texto: 'Donar', href: 'https://…' } },
  mapa: { titulo: 'Cómo llegar', direccion: '…', horario: '…', embed: 'https://www.google.com/maps/embed?pb=… (solo Google Maps u OpenStreetMap)' },
  contacto: { titulo: '…', texto: '…', correo: '…', telefono: '…', whatsapp: '57300…', direccion: '…', accion: 'https://… (opcional: URL externa que recibe el formulario; sin ella el formulario del sitio llega a Marketing como lead)', formulario: 'false para no mostrar formulario' },
};


// Cómo le habla el sitio a la persona (lo lee la IA al escribir los textos)
export const TONOS = [['cercano', 'Cercano y amable'], ['calido', 'Cálido y humano'], ['formal', 'Formal e institucional'], ['directo', 'Directo y breve'], ['inspirador', 'Inspirador'], ['tecnico', 'Técnico y preciso'], ['juvenil', 'Joven y relajado']];
export const TRATOS = [['tu', 'Tú'], ['usted', 'Usted']];
