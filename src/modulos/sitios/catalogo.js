// Catálogo de diseño de Sitios web (copia del selector del skill diwilo-sitio-web). Fuente única para validar y renderizar.
// Para agregar estilos, paletas, fuentes, portadas o animaciones: añade el objeto aquí y su CSS en recursos/, luego `node scripts/sitios-recursos.mjs`.
/* Catálogo del selector de diseño — Diwilo Sitio Web.
   Es la ÚNICA fuente de verdad: el selector (selector.html) y el skill (SKILL.md) leen de aquí.
   Para agregar un estilo, paleta, par de fuentes, héroe o animación: añade un objeto y listo. */
export const CATALOGO = (function(){
var C = {};

/* ───────── 1. Tipos de sitio ───────── */
C.tipos = [
 {id:'club',n:'Club de servicio / fundación / ONG',d:'Identidad fuerte, historia, programas, transparencia, donaciones.',ref:'Rotary Club Medellín · El Poblado · Envigado · Nuevo Medellín · Fundación Amor',est:['corporativo','organico','becas','editorial'],sec:['hero','cifras','quienes','programas','timeline','galeria','noticias','eventos','equipo','transparencia','donar','contacto','footer']},
 {id:'becas',n:'Educación / becas / convocatorias',d:'Postulación clara, historias de beneficiarios, requisitos y fechas.',ref:'Becas del Centenario Rotario',est:['becas','amigable','bento','editorial'],sec:['hero','cifras','quienes','pasos','testimonios','faq','aliados','noticias','donar','contacto','footer']},
 {id:'institucional',n:'Institucional / gobierno / entidad pública',d:'Trámites, buscador, noticias oficiales, accesibilidad y transparencia.',ref:'Alcaldía de Medellín (patrón de portal institucional)',est:['institucional','corporativo','material','swiss'],sec:['hero','buscador','servicios','noticias','eventos','transparencia','faq','contacto','footer']},
 {id:'corporativo',n:'Empresa / corporativo / B2B',d:'Confianza, servicios, casos de éxito, clientes y cotización.',ref:'Páginas corporativas',est:['corporativo','swiss','saas','minimal'],sec:['hero','cifras','servicios','pasos','casos','aliados','testimonios','faq','contacto','footer']},
 {id:'hospitalidad',n:'Hostal / hotel / restaurante / turismo',d:'Fotografía grande, habitaciones, reservas, ubicación, reseñas.',ref:'Casa Almarita',est:['lujo-oscuro','tropical','fotografico','mediterraneo'],sec:['hero','servicios','galeria','eventos','testimonios','mapa','faq','contacto','footer']},
 {id:'saas',n:'App / SaaS / producto digital',d:'Propuesta de valor, capturas, planes y registro.',ref:'Diwilo (CD Academia, CD Residentes, CD Rotary…)',est:['saas','bento','dark-tech','glass'],sec:['hero','servicios','pasos','casos','precios','faq','contacto','footer']},
 {id:'salud',n:'Salud / clínica / jornadas médicas',d:'Limpio y cercano, servicios, equipo, citas y jornadas.',ref:'Jornadas de salud del Club El Poblado',est:['clinico','amigable','minimal','corporativo'],sec:['hero','cifras','servicios','equipo','testimonios','eventos','mapa','contacto','footer']},
 {id:'portafolio',n:'Portafolio / agencia / estudio creativo',d:'Trabajo por delante, tipografía con carácter, contacto directo.',ref:'Estudios, fotógrafos, agencias',est:['tipografico','brutalista','neobrutal','editorial'],sec:['hero','casos','servicios','equipo','testimonios','contacto','footer']},
 {id:'tienda',n:'Tienda / e-commerce / boutique',d:'Catálogo, ofertas, confianza de compra.',ref:'Marcas y comercios',est:['boutique','pastel','japandi','pop'],sec:['hero','servicios','galeria','testimonios','faq','contacto','footer']},
 {id:'evento',n:'Evento / campaña / landing',d:'Una sola acción: inscribirse, donar o asistir.',ref:'Centenario, congresos, jornadas',est:['gradiente','aurora','pop','neobrutal'],sec:['hero','cifras','timeline','equipo','precios','faq','contacto','footer']},
 {id:'residencial',n:'Inmobiliaria / conjunto residencial',d:'Comunicados, reservas, PQRS, portería, cartera.',ref:'CD Residentes',est:['saas','amigable','clinico','minimal'],sec:['hero','servicios','noticias','faq','contacto','footer']},
 {id:'medio',n:'Blog / medio / revista',d:'Lectura cómoda, jerarquía editorial, categorías.',ref:'Blog de Casa Almarita, noticias de clubes',est:['editorial','periodico','minimal','dark-editorial'],sec:['hero','noticias','galeria','equipo','contacto','footer']}
];

/* ───────── 2. Paletas ───────── */
C.paletas = [
 {id:'rotary',n:'Royal & Oro',ref:'Rotary',bg:'#ffffff',sf:'#eef3fb',ink:'#14213d',mu:'#5a6577',p:'#17458f',s:'#f7a81b'},
 {id:'becas',n:'Morado & Amarillo',ref:'Becas del Centenario',bg:'#ffffff',sf:'#f3effb',ink:'#2b2540',mu:'#645d7c',p:'#3b1f7c',s:'#ffd600'},
 {id:'almarita',n:'Marino & Dorado',ref:'Casa Almarita',bg:'#f8f6f0',sf:'#ffffff',ink:'#1f2441',mu:'#6b6f86',p:'#1f2441',s:'#f1d46a'},
 {id:'organico',n:'Arena & Musgo',ref:'Propuesta orgánica El Poblado',bg:'#e8dcc7',sf:'#f4ecdc',ink:'#2f3520',mu:'#6b6a54',p:'#606c38',s:'#c66b3d'},
 {id:'suizo',n:'Tinta & Rojo suizo',bg:'#ffffff',sf:'#f7f7f8',ink:'#111111',mu:'#6b6b70',p:'#111111',s:'#e4002b'},
 {id:'brutal',n:'Azul & Amarillo eléctrico',ref:'Propuesta brutalista',bg:'#ffffff',sf:'#ffff00',ink:'#000000',mu:'#444444',p:'#0000ff',s:'#ffff00'},
 {id:'ciudad',n:'Azul ciudad & Verde',bg:'#ffffff',sf:'#eef3f8',ink:'#10243a',mu:'#566b80',p:'#00508f',s:'#7ab800'},
 {id:'oceano',n:'Océano',bg:'#f4fafc',sf:'#e1f1f6',ink:'#0b2b3a',mu:'#4d6b78',p:'#0a7ea4',s:'#ffb703'},
 {id:'bosque',n:'Bosque',bg:'#f3f6f1',sf:'#e4ece0',ink:'#18281e',mu:'#58695c',p:'#2d6a4f',s:'#e9c46a'},
 {id:'atardecer',n:'Atardecer',bg:'#fff8f1',sf:'#ffe9d6',ink:'#3a1f1a',mu:'#7d5a50',p:'#e76f51',s:'#f4a261'},
 {id:'vino',n:'Vino & Crema',bg:'#faf5ef',sf:'#f1e6da',ink:'#2a1218',mu:'#7a5560',p:'#7b1e3a',s:'#c9a227'},
 {id:'grafito',n:'Grafito & Menta',bg:'#f5f6f7',sf:'#e9ebee',ink:'#16181d',mu:'#5b616b',p:'#2f3640',s:'#00b894'},
 {id:'lavanda',n:'Lavanda & Rosa',bg:'#faf8ff',sf:'#efe9fb',ink:'#241b3d',mu:'#6c6285',p:'#7c5cd6',s:'#f4a6c8'},
 {id:'menta',n:'Menta fresca',bg:'#f3fbf8',sf:'#dff5ee',ink:'#0f2f2a',mu:'#4f7770',p:'#14b8a6',s:'#fcd34d'},
 {id:'coral',n:'Coral & Navy',bg:'#fffaf7',sf:'#ffe9e1',ink:'#14213d',mu:'#5c677d',p:'#ff6b57',s:'#14213d'},
 {id:'cafe',n:'Café colombiano',bg:'#faf4ea',sf:'#efe3d0',ink:'#2b1a12',mu:'#7a6050',p:'#6f4e37',s:'#d9a441'},
 {id:'medianoche',n:'Medianoche neón',dark:1,bg:'#0b0d17',sf:'#141830',ink:'#e8ecff',mu:'#8a93c4',p:'#6c5ce7',s:'#00e5ff'},
 {id:'negro-lima',n:'Negro & Lima',dark:1,bg:'#0a0a0a',sf:'#151515',ink:'#f5f5f5',mu:'#9a9a9a',p:'#c6ff4a',s:'#ffffff'},
 {id:'pastel',n:'Pastel suave',bg:'#fffafc',sf:'#fdeef4',ink:'#3c2f4a',mu:'#8a7a96',p:'#b8a1ff',s:'#ffc8dd'},
 {id:'mediterraneo',n:'Mediterráneo',bg:'#fffdf8',sf:'#f6efe3',ink:'#1d3557',mu:'#6b7a8f',p:'#1d6fa5',s:'#d7683f'},
 {id:'tropical',n:'Tropical',bg:'#fffdf5',sf:'#fff1c9',ink:'#12372a',mu:'#4f6b5b',p:'#00a86b',s:'#ff5d73'},
 {id:'salud',n:'Salud clínico',bg:'#ffffff',sf:'#eef7fb',ink:'#0e2a3d',mu:'#5a7487',p:'#0089b8',s:'#4cc9a4'},
 {id:'mono',n:'Monocromo',bg:'#fafafa',sf:'#f0f0f0',ink:'#101010',mu:'#707070',p:'#101010',s:'#8a8a8a'},
 {id:'terracota',n:'Terracota & Oliva',bg:'#faf3ea',sf:'#f0e2cf',ink:'#3a2a1c',mu:'#7a6a58',p:'#b5532e',s:'#6b7a3a'},
 {id:'sepia',n:'Sepia vintage',bg:'#f4ead5',sf:'#eadcbd',ink:'#3b2a1a',mu:'#7a6648',p:'#8b4513',s:'#c28e0e'},
 {id:'cielo',n:'Cielo claro',bg:'#f5faff',sf:'#e3f0ff',ink:'#0f2547',mu:'#586e91',p:'#2f80ed',s:'#ffb020'},
 {id:'esmeralda',n:'Esmeralda & Oro',dark:1,bg:'#0c1f1a',sf:'#12302a',ink:'#f1ede0',mu:'#9db5ab',p:'#10b981',s:'#d4af37'},
 {id:'rosa',n:'Rosa polvo & Salvia',bg:'#fff7f7',sf:'#fde8e8',ink:'#3d2024',mu:'#8a6468',p:'#d4607a',s:'#7a9e7e'},
 {id:'deco',n:'Negro & Oro Art Deco',dark:1,bg:'#111111',sf:'#1b1b1b',ink:'#f3e9d2',mu:'#a89c82',p:'#c9a24a',s:'#f3e9d2'},
 {id:'y2k',n:'Plata & Cian Y2K',bg:'#eef1f7',sf:'#dfe5f1',ink:'#1a1a2e',mu:'#6a6f87',p:'#7b61ff',s:'#00e0d1'}
];

/* ───────── 3. Pares de fuentes (todo Google Fonts) ───────── */
C.pares = [
 {id:'opens',n:'Open Sans',h:'Open Sans',b:'Open Sans',hw:800,m:'Neutral, institucional (Rotary)'},
 {id:'fraunces',n:'Fraunces + Epilogue',h:'Fraunces',b:'Epilogue',hw:600,m:'Cálido, orgánico'},
 {id:'poppins',n:'Poppins + Inter',h:'Poppins',b:'Inter',hw:600,m:'Moderno, amable (Casa Almarita)'},
 {id:'inter',n:'Inter',h:'Inter',b:'Inter',hw:700,m:'Suizo, limpio, SaaS'},
 {id:'playfair',n:'Playfair Display + Source Sans 3',h:'Playfair Display',b:'Source Sans 3',hw:700,m:'Editorial clásico'},
 {id:'cormorant',n:'Cormorant Garamond + Montserrat',h:'Cormorant Garamond',b:'Montserrat',hw:600,m:'Lujo, boutique'},
 {id:'dmserif',n:'DM Serif Display + DM Sans',h:'DM Serif Display',b:'DM Sans',hw:400,m:'Elegante contemporáneo'},
 {id:'spacegro',n:'Space Grotesk + Inter',h:'Space Grotesk',b:'Inter',hw:700,m:'Tech con carácter'},
 {id:'syne',n:'Syne + Work Sans',h:'Syne',b:'Work Sans',hw:800,m:'Creativo, galería'},
 {id:'bebas',n:'Bebas Neue + Open Sans',h:'Bebas Neue',b:'Open Sans',hw:400,m:'Cartel, impacto'},
 {id:'oswald',n:'Oswald + Lato',h:'Oswald',b:'Lato',hw:600,m:'Condensado, deportivo'},
 {id:'archivo',n:'Archivo Black + Archivo',h:'Archivo Black',b:'Archivo',hw:400,m:'Brutalista, contundente'},
 {id:'montmerri',n:'Montserrat + Merriweather',h:'Montserrat',b:'Merriweather',hw:800,m:'Corporativo con serif de lectura'},
 {id:'raleway',n:'Raleway + Lora',h:'Raleway',b:'Lora',hw:700,m:'Fino y legible'},
 {id:'loranun',n:'Lora + Nunito',h:'Lora',b:'Nunito',hw:700,m:'Humano, cálido'},
 {id:'merri',n:'Merriweather + Open Sans',h:'Merriweather',b:'Open Sans',hw:700,m:'Institucional con serif'},
 {id:'baskerville',n:'Libre Baskerville + Karla',h:'Libre Baskerville',b:'Karla',hw:700,m:'Literario, sobrio'},
 {id:'abril',n:'Abril Fatface + Poppins',h:'Abril Fatface',b:'Poppins',hw:400,m:'Moda, titular grande'},
 {id:'unbounded',n:'Unbounded + Manrope',h:'Unbounded',b:'Manrope',hw:700,m:'Futurista redondo'},
 {id:'sora',n:'Sora + Inter',h:'Sora',b:'Inter',hw:700,m:'Fintech, geométrico'},
 {id:'outfit',n:'Outfit + Inter',h:'Outfit',b:'Inter',hw:700,m:'Geométrico amable'},
 {id:'jakarta',n:'Plus Jakarta Sans',h:'Plus Jakarta Sans',b:'Plus Jakarta Sans',hw:800,m:'Startup, SaaS'},
 {id:'manrope',n:'Manrope',h:'Manrope',b:'Manrope',hw:800,m:'Sobrio digital'},
 {id:'lexend',n:'Lexend',h:'Lexend',b:'Lexend',hw:600,m:'Máxima legibilidad'},
 {id:'nunito',n:'Nunito',h:'Nunito',b:'Nunito',hw:800,m:'Redondeado, amigable'},
 {id:'quicksand',n:'Quicksand + Nunito',h:'Quicksand',b:'Nunito',hw:700,m:'Suave, infantil / salud'},
 {id:'baloo',n:'Baloo 2 + Nunito',h:'Baloo 2',b:'Nunito',hw:800,m:'Divertido'},
 {id:'fredoka',n:'Fredoka + Nunito',h:'Fredoka',b:'Nunito',hw:600,m:'Juguetón'},
 {id:'caveat',n:'Caveat + Inter',h:'Caveat',b:'Inter',hw:700,m:'Manuscrito cercano'},
 {id:'marker',n:'Permanent Marker + Work Sans',h:'Permanent Marker',b:'Work Sans',hw:400,m:'Marcador, urbano'},
 {id:'plexmono',n:'IBM Plex Mono + IBM Plex Sans',h:'IBM Plex Mono',b:'IBM Plex Sans',hw:700,m:'Técnico, terminal'},
 {id:'jetbrains',n:'JetBrains Mono + Inter',h:'JetBrains Mono',b:'Inter',hw:700,m:'Desarrolladores'},
 {id:'spacemono',n:'Space Mono + Space Grotesk',h:'Space Mono',b:'Space Grotesk',hw:700,m:'Retro-tech'},
 {id:'rubik',n:'Rubik',h:'Rubik',b:'Rubik',hw:700,m:'Redondeado firme'},
 {id:'barlow',n:'Barlow Condensed + Barlow',h:'Barlow Condensed',b:'Barlow',hw:700,m:'Señalética, industrial'},
 {id:'anton',n:'Anton + Roboto',h:'Anton',b:'Roboto',hw:400,m:'Titular enorme'},
 {id:'robotoslab',n:'Roboto Slab + Roboto',h:'Roboto Slab',b:'Roboto',hw:700,m:'Mecánico, claro'},
 {id:'bitter',n:'Bitter + Source Sans 3',h:'Bitter',b:'Source Sans 3',hw:700,m:'Lectura larga'},
 {id:'spectral',n:'Spectral + Inter',h:'Spectral',b:'Inter',hw:700,m:'Revista, ensayo'},
 {id:'crimson',n:'Crimson Pro + Work Sans',h:'Crimson Pro',b:'Work Sans',hw:700,m:'Libro, tradición'},
 {id:'garamond',n:'EB Garamond + Jost',h:'EB Garamond',b:'Jost',hw:600,m:'Clásico europeo'},
 {id:'josefin',n:'Josefin Sans + Lato',h:'Josefin Sans',b:'Lato',hw:700,m:'Art Deco ligero'},
 {id:'poiret',n:'Poiret One + Josefin Sans',h:'Poiret One',b:'Josefin Sans',hw:400,m:'Art Deco'},
 {id:'righteous',n:'Righteous + Poppins',h:'Righteous',b:'Poppins',hw:400,m:'Retro setentas'},
 {id:'bungee',n:'Bungee + Inter',h:'Bungee',b:'Inter',hw:400,m:'Letrero urbano'},
 {id:'pacifico',n:'Pacifico + Nunito',h:'Pacifico',b:'Nunito',hw:400,m:'Playero, cafetería'},
 {id:'dancing',n:'Dancing Script + Lato',h:'Dancing Script',b:'Lato',hw:700,m:'Romántico, eventos'},
 {id:'italiana',n:'Italiana + Jost',h:'Italiana',b:'Jost',hw:400,m:'Alta costura'},
 {id:'gloock',n:'Gloock + Inter',h:'Gloock',b:'Inter',hw:400,m:'Serif de impacto'},
 {id:'instrument',n:'Instrument Serif + Inter',h:'Instrument Serif',b:'Inter',hw:400,m:'Editorial moderno'},
 {id:'young',n:'Young Serif + Figtree',h:'Young Serif',b:'Figtree',hw:400,m:'Cálido, artesanal'},
 {id:'bricolage',n:'Bricolage Grotesque + Inter',h:'Bricolage Grotesque',b:'Inter',hw:700,m:'Expresivo actual'}
];
/* Fuentes de un solo peso (se piden sin «wght@» para que Google no rechace la petición) */
C.fuentes400 = ['Bebas Neue','Anton','Abril Fatface','Bungee','Righteous','Pacifico','Poiret One','Italiana','Gloock','Instrument Serif','DM Serif Display','Permanent Marker','Young Serif','Archivo Black','Lilita One','Staatliches','Press Start 2P','Shadows Into Light','Bangers','Monoton','Special Elite','Satisfy','Great Vibes','Sacramento','Yeseva One','Alfa Slab One','Fugaz One','Paytone One','Titan One','Luckiest Guy','Black Ops One','Calistoga','Kaushan Script','Patrick Hand','Gochi Hand','Indie Flower','Architects Daughter','Courgette','Homemade Apple','VT323','Audiowide','Bowlby One','Limelight','Marcellus','Cardo'];
/* Catálogo para el buscador (cualquier Google Font se puede escribir a mano además de estas) */
C.fuentes = {
 'Sans':['Inter','Roboto','Open Sans','Lato','Montserrat','Poppins','Nunito','Work Sans','Rubik','Manrope','DM Sans','Plus Jakarta Sans','Outfit','Sora','Lexend','Figtree','Karla','Source Sans 3','Raleway','Mulish','Quicksand','Barlow','Josefin Sans','Jost','Urbanist','Space Grotesk','Archivo','Public Sans','Red Hat Display','Albert Sans','IBM Plex Sans','Noto Sans','Fira Sans','Cabin'],
 'Serif':['Playfair Display','Merriweather','Lora','Libre Baskerville','Cormorant Garamond','EB Garamond','Crimson Pro','Spectral','Bitter','Roboto Slab','DM Serif Display','Fraunces','Source Serif 4','Noto Serif','Cardo','Gloock','Instrument Serif','Young Serif','Yeseva One','Abril Fatface','Marcellus','Cinzel','Libre Caslon Text','Zilla Slab'],
 'Display':['Bebas Neue','Anton','Oswald','Archivo Black','Unbounded','Syne','Righteous','Bungee','Lilita One','Staatliches','Bowlby One','Alfa Slab One','Paytone One','Titan One','Luckiest Guy','Bangers','Monoton','Poiret One','Limelight','Audiowide','Orbitron','Fugaz One','Black Ops One','Calistoga','Bricolage Grotesque','Italiana','Baloo 2','Fredoka'],
 'Manuscrita':['Caveat','Pacifico','Dancing Script','Permanent Marker','Satisfy','Great Vibes','Sacramento','Kaushan Script','Shadows Into Light','Patrick Hand','Indie Flower','Gochi Hand','Amatic SC','Courgette','Architects Daughter','Homemade Apple'],
 'Mono':['IBM Plex Mono','JetBrains Mono','Space Mono','Fira Code','Roboto Mono','DM Mono','Source Code Pro','Inconsolata','VT323','Press Start 2P','Special Elite','Courier Prime']
};

/* ───────── 4. Estilos de diseño ─────────
   r = radio de esquinas (px) · b = grosor de borde · sh = sombra (none|soft|hard|glow) · tx = textura (none|grain|grid|dots|mesh|lines)
   ht = mayúsculas en títulos · al = alineación del héroe (left|center) · pal/par/hero = sugerencias por defecto */
C.estilos = [
 {id:'corporativo',n:'Corporativo clásico',d:'Azul sobrio, títulos firmes, tarjetas limpias. Transmite confianza y trayectoria.',ref:'Rotary Club Medellín',pal:'rotary',par:'opens',hero:'marca',r:6,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'institucional',n:'Institucional / gobierno',d:'Muy legible, jerarquía clara, accesible, buscador y accesos rápidos al frente.',ref:'Alcaldía de Medellín (patrón)',pal:'ciudad',par:'merri',hero:'degradado',r:4,b:1,sh:'none',tx:'none',al:'left'},
 {id:'swiss',n:'Suizo / Internacional',d:'Rejilla visible, tipografía neutra alineada a la izquierda, un solo acento.',ref:'Propuesta 1 Rotary',pal:'suizo',par:'inter',hero:'split',r:0,b:1,sh:'none',tx:'grid',al:'left'},
 {id:'editorial',n:'Editorial / revista',d:'Serifs elegantes, columnas, citas destacadas, mucho aire.',pal:'vino',par:'playfair',hero:'tarjeta',r:2,b:0,sh:'none',tx:'none',al:'left',ht:0},
 {id:'organico',n:'Orgánico / natural',d:'Tonos tierra, formas suaves, serif cálida. Humano y cercano.',ref:'Propuesta 2 Rotary',pal:'organico',par:'fraunces',hero:'arco',r:22,b:0,sh:'soft',tx:'grain',al:'left'},
 {id:'brutalista',n:'Brutalista',d:'Color plano saturado, bordes negros, tipografía gigante, sin adornos.',ref:'Propuesta 3 Rotary',pal:'brutal',par:'archivo',hero:'letras',r:0,b:3,sh:'hard',tx:'none',al:'left',ht:1},
 {id:'neobrutal',n:'Neo-brutalista',d:'Bordes gruesos, sombras duras desplazadas, colores vivos y botones «de pegatina».',pal:'coral',par:'spacegro',hero:'tarjeta',r:12,b:3,sh:'hard',tx:'dots',al:'left'},
 {id:'minimal',n:'Minimalista',d:'Mucho espacio en blanco, poca decoración, foco en el contenido.',pal:'mono',par:'inter',hero:'centrado',r:2,b:1,sh:'none',tx:'none',al:'center',dens:'airy'},
 {id:'lujo-oscuro',n:'Lujo oscuro',d:'Fondos azul noche o negro con dorado. Hospitalidad y exclusividad.',ref:'Casa Almarita',pal:'almarita',par:'poppins',hero:'degradado',r:10,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'glass',n:'Glassmorphism',d:'Paneles de vidrio esmerilado sobre fondos de color o foto.',pal:'medianoche',par:'sora',hero:'vidrio',r:20,b:1,sh:'glow',tx:'mesh',al:'left'},
 {id:'neumorfismo',n:'Neumorfismo suave',d:'Relieves suaves del mismo color del fondo; botones «hundidos» y «elevados».',pal:'cielo',par:'nunito',hero:'patron',r:24,b:0,sh:'soft',tx:'none',al:'center'},
 {id:'aurora',n:'Aurora / degradado malla',d:'Manchas de color difuminadas que se mueven lentamente detrás del contenido.',pal:'lavanda',par:'jakarta',hero:'patron',r:18,b:0,sh:'glow',tx:'mesh',al:'center'},
 {id:'retro70',n:'Retro años 70',d:'Naranjas, marrones, curvas gruesas y tipografía redondeada.',pal:'atardecer',par:'righteous',hero:'arco',r:28,b:0,sh:'none',tx:'lines',al:'left'},
 {id:'y2k',n:'Y2K / retro-futurista',d:'Plata, cromo, degradados brillantes, formas burbuja.',pal:'y2k',par:'unbounded',hero:'duotono',r:30,b:2,sh:'glow',tx:'mesh',al:'center'},
 {id:'pop',n:'Pop / Memphis divertido',d:'Formas geométricas sueltas, colores alegres, mucha energía.',pal:'coral',par:'baloo',hero:'polaroid',r:16,b:2,sh:'hard',tx:'dots',al:'left'},
 {id:'bauhaus',n:'Bauhaus geométrico',d:'Círculos, cuadrados y triángulos; colores primarios.',pal:'brutal',par:'josefin',hero:'patron',r:0,b:2,sh:'none',tx:'none',al:'left',ht:1},
 {id:'deco',n:'Art Deco',d:'Simetría, líneas doradas finas, abanicos y tipografía geométrica de época.',pal:'deco',par:'poiret',hero:'centrado',r:0,b:1,sh:'none',tx:'lines',al:'center',ht:1},
 {id:'vintage',n:'Vintage / papel y sellos',d:'Papel envejecido, sellos, tipografía de imprenta. Memoria e historia.',ref:'Camino al centenario',pal:'sepia',par:'crimson',hero:'polaroid',r:2,b:2,sh:'none',tx:'grain',al:'left'},
 {id:'sketch',n:'Dibujado a mano',d:'Trazos irregulares, subrayados y flechas manuscritas, tono cercano.',pal:'pastel',par:'caveat',hero:'polaroid',r:10,b:2,sh:'none',tx:'dots',al:'left'},
 {id:'terminal',n:'Terminal / código',d:'Monoespaciada, fondo negro, verde o ámbar. Para público técnico.',pal:'negro-lima',par:'plexmono',hero:'patron',r:0,b:1,sh:'none',tx:'grid',al:'left'},
 {id:'saas',n:'SaaS moderno',d:'Tarjetas con borde fino, íconos Bootstrap, degradado sutil, planes y capturas.',ref:'Diwilo (apps CD)',pal:'cielo',par:'jakarta',hero:'patron',r:12,b:1,sh:'soft',tx:'none',al:'left'},
 {id:'bento',n:'Bento grid',d:'Mosaico de tarjetas de distintos tamaños, cada una con una idea.',pal:'lavanda',par:'outfit',hero:'mosaico',r:22,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'dark-tech',n:'Oscuro tecnológico',d:'Fondo casi negro, brillo en los bordes, acentos neón.',pal:'medianoche',par:'spacegro',hero:'patron',r:12,b:1,sh:'glow',tx:'grid',al:'left'},
 {id:'amigable',n:'Amigable redondeado',d:'Esquinas muy redondas, tipografía suave, colores cálidos y claros.',pal:'menta',par:'nunito',hero:'arco',r:26,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'fotografico',n:'Fotográfico inmersivo',d:'La foto manda: pantalla completa, texto mínimo encima, galerías grandes.',pal:'almarita',par:'cormorant',hero:'kenburns',r:0,b:0,sh:'none',tx:'none',al:'center'},
 {id:'tropical',n:'Tropical / viajero',d:'Verdes y cálidos vivos, formas orgánicas, ambiente de hostal y aventura.',pal:'tropical',par:'pacifico',hero:'kenburns',r:20,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'becas',n:'Educativo enérgico',d:'Morado profundo con amarillo vibrante, optimista, llamado claro a postular.',ref:'Becas del Centenario',pal:'becas',par:'poppins',hero:'marca',r:14,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'clinico',n:'Clínico / salud',d:'Blanco, azul-verde, íconos claros y mucha legibilidad. Transmite cuidado.',pal:'salud',par:'lexend',hero:'tarjeta',r:14,b:1,sh:'soft',tx:'none',al:'left'},
 {id:'eco',n:'Naturaleza / eco',d:'Verdes profundos, fotos de paisaje, textura de papel reciclado.',pal:'bosque',par:'loranun',hero:'degradado',r:12,b:0,sh:'none',tx:'grain',al:'left'},
 {id:'boutique',n:'Boutique / moda',d:'Serif de alto contraste, fotos verticales, lujo discreto.',pal:'rosa',par:'abril',hero:'arco',r:0,b:0,sh:'none',tx:'none',al:'center',ht:1},
 {id:'japandi',n:'Japandi cálido',d:'Beige, madera, líneas finas, silencio visual y detalle.',pal:'terracota',par:'garamond',hero:'tarjeta',r:4,b:1,sh:'none',tx:'grain',al:'left',dens:'airy'},
 {id:'mediterraneo',n:'Mediterráneo',d:'Azul profundo y terracota, azulejos, luz de verano.',pal:'mediterraneo',par:'dmserif',hero:'split',r:8,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'cafetero',n:'Café y tradición colombiana',d:'Marrones y dorados, tipografía robusta, aire artesanal.',pal:'cafe',par:'young',hero:'polaroid',r:10,b:0,sh:'soft',tx:'grain',al:'left'},
 {id:'mono-acento',n:'Monocromo con un acento',d:'Todo en grises y un solo color que guía la mirada.',pal:'suizo',par:'manrope',hero:'diagonal',r:6,b:0,sh:'none',tx:'none',al:'left'},
 {id:'tipografico',n:'Tipográfico gigante',d:'El título ES el diseño: letras enormes, la foto aparece dentro o detrás.',pal:'negro-lima',par:'anton',hero:'letras',r:0,b:0,sh:'none',tx:'none',al:'center',ht:1},
 {id:'collage',n:'Collage / recortes',d:'Fotos recortadas, cinta adhesiva, papeles superpuestos.',pal:'coral',par:'marker',hero:'recorte',r:4,b:2,sh:'hard',tx:'dots',al:'left'},
 {id:'periodico',n:'Periódico / grilla de columnas',d:'Filetes finos, columnas densas y titulares serif. Para mucha información.',pal:'mono',par:'spectral',hero:'banda',r:0,b:1,sh:'none',tx:'lines',al:'left'},
 {id:'material',n:'Material / aplicación',d:'Tarjetas con elevación, botones flotantes y colores de sistema. Muy usable.',pal:'cielo',par:'robotoslab',hero:'banda',r:12,b:0,sh:'soft',tx:'none',al:'left'},
 {id:'gradiente',n:'Degradado audaz',d:'Fondos de degradado intenso con texto blanco grande. Para campañas.',pal:'medianoche',par:'bricolage',hero:'duotono',r:20,b:0,sh:'glow',tx:'mesh',al:'center'},
 {id:'pastel',n:'Pastel suave',d:'Colores empolvados, formas blandas, tono dulce y cercano.',pal:'pastel',par:'quicksand',hero:'arco',r:26,b:0,sh:'soft',tx:'dots',al:'center'},
 {id:'dark-editorial',n:'Editorial oscuro',d:'Revista en modo noche: serif grande, mucho contraste, foto en blanco y negro.',pal:'esmeralda',par:'instrument',hero:'degradado',r:2,b:0,sh:'none',tx:'none',al:'left'}
];

/* ───────── 5. Héroes / tratamientos de foto y texto ─────────
   html: marcador con {{k}} {{t}} {{p}} {{b}}. CSS en tratamientos.css. */
function H(cls,inner,extra){return '<section class="hx '+cls+'">'+inner+'</section>';}
var TXT = '<span class="hx-k">{{k}}</span><h1 class="hx-t">{{t}}</h1><p>{{p}}</p><a class="hx-btn">{{b}}</a>';
C.heroes = [
 {id:'degradado',n:'Foto + degradado lateral',d:'Foto a pantalla completa; sombra suave a la izquierda para que el texto se lea.',uso:'Casi todo',html:H('hx-degradado hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><div class="hx-in">'+TXT+'</div>')},
 {id:'marca',n:'Foto con capa de color de marca',d:'La foto se tiñe con el color principal (más fuerte a la izquierda).',uso:'Clubes, corporativo (Rotary)',html:H('hx-marca hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><div class="hx-in">'+TXT+'</div>')},
 {id:'vidrio',n:'Panel de vidrio translúcido',d:'Caja esmerilada (transparencia + desenfoque) con el texto sobre la foto.',uso:'Moderno, tech, hotel',html:H('hx-vidrio hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><div class="hx-in"><div class="panel">'+TXT+'</div></div>')},
 {id:'split',n:'Mitad bloque de color, mitad foto',d:'Texto en bloque sólido y foto al costado. Legibilidad perfecta.',uso:'Suizo, mediterráneo, corporativo',html:H('hx-split hx-luz','<div class="hx-in">'+TXT+'</div><div class="hx-img"></div>')},
 {id:'duotono',n:'Duotono de marca',d:'La foto en blanco y negro teñida con dos colores de la paleta.',uso:'Campañas, Y2K, gradiente',html:H('hx-duotono hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><div class="hx-ov2"></div><div class="hx-in">'+TXT+'</div>')},
 {id:'letras',n:'Foto dentro de las letras',d:'El título gigante recortado con la foto adentro.',uso:'Tipográfico, brutalista',html:H('hx-letras','<div class="hx-in"><h1 class="hx-t">{{t}}</h1><p>{{p}}</p><a class="hx-btn">{{b}}</a></div>')},
 {id:'tarjeta',n:'Tarjeta que se monta sobre la foto',d:'Foto grande a la derecha y una tarjeta clara que la invade.',uso:'Editorial, salud, japandi',html:H('hx-tarjeta','<div class="hx-img"></div><div class="hx-in"><div class="card"><span class="hx-k">{{k}}</span><h1 class="hx-t">{{t}}</h1><p>{{p}}</p><a class="hx-btn">{{b}}</a></div></div>')},
 {id:'arco',n:'Foto en arco con aro de color',d:'Foto recortada en forma de arco/puerta con un aro de acento.',uso:'Orgánico, boutique, amigable',html:H('hx-arco','<div class="hx-in"><span class="hx-k">{{k}}</span><h1 class="hx-t">{{t}}</h1><p>{{p}}</p><a class="hx-btn">{{b}}</a></div><div class="foto"></div>')},
 {id:'recorte',n:'Recorte transparente sobre color',d:'Persona u objeto en PNG transparente delante de un título gigante.',uso:'Eventos, collage, campañas',html:H('hx-recorte','<div class="gigante">{{t}}</div><svg class="sujeto" viewBox="0 0 200 300" fill="#0b1226" opacity=".88"><circle cx="100" cy="82" r="48"/><path d="M12 300c0-86 38-130 88-130s88 44 88 130z"/></svg><div class="pie">{{p}}</div>')},
 {id:'video',n:'Video de fondo con velo',d:'Video en bucle sin sonido y texto abajo; botón para activar sonido.',uso:'Historia, centenario, hotel',html:H('hx-video hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><span class="tag"></span><div class="hx-in">'+TXT+'</div>')},
 {id:'mosaico',n:'Mosaico de fotos + título',d:'Cinco fotos alrededor de un recuadro central con el mensaje.',uso:'Bento, galerías, comunidad',html:H('hx-mosaico','<div class="t"></div><div class="c"><span class="hx-k">{{k}}</span><h1 class="hx-t">{{t}}</h1><a class="hx-btn">{{b}}</a></div><div class="t"></div><div class="t"></div><div class="t"></div>')},
 {id:'diagonal',n:'Corte diagonal',d:'La foto entra con un corte inclinado sobre un bloque de color.',uso:'Dinámico, deportivo, monocromo',html:H('hx-diagonal hx-luz','<div class="hx-img"></div><div class="hx-in">'+TXT+'</div>')},
 {id:'kenburns',n:'Zoom lento + texto centrado',d:'Foto que se acerca despacio; título centrado con velo en los bordes.',uso:'Hospitalidad, fotográfico',html:H('hx-kb hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><div class="hx-in">'+TXT+'</div>')},
 {id:'polaroid',n:'Fotos tipo polaroid',d:'Tres fotos inclinadas con marco blanco, como recuerdos pegados.',uso:'Vintage, tradición, comunidad',html:H('hx-polaroid','<div class="hx-in"><span class="hx-k">{{k}}</span><h1 class="hx-t">{{t}}</h1><p>{{p}}</p><a class="hx-btn">{{b}}</a></div><div class="pila"><i></i><i></i><i></i></div>')},
 {id:'centrado',n:'Foto oscurecida, texto centrado',d:'La opción más sobria: velo uniforme y mensaje al centro.',uso:'Minimal, Art Deco',html:H('hx-centrado hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><div class="hx-in">'+TXT+'</div>')},
 {id:'banda',n:'Banda de color en la parte baja',d:'Foto limpia arriba y una banda sólida con titular y botón abajo.',uso:'Periódico, material, noticias',html:H('hx-banda','<div class="hx-img"></div><div class="banda"><h1 class="hx-t">{{t}}</h1><a class="hx-btn">{{b}}</a></div>')},
 {id:'patron',n:'Sin foto: figura con transparencia sobre patrón',d:'Logo o ilustración con formas translúcidas sobre un fondo de puntos de marca.',uso:'SaaS, apps, sellos (Diwilo)',html:H('hx-patron','<div class="hx-in"><div><span class="hx-k" style="color:var(--s)">{{k}}</span><h1 class="hx-t">{{t}}</h1><p>{{p}}</p><a class="hx-btn">{{b}}</a></div><div class="figura"><i></i></div></div>')},
 {id:'interior',n:'Portada interior baja (400 px)',d:'Banner bajo para páginas internas con migas de pan y título.',uso:'Todas las páginas internas',html:H('hx-interior hx-luz','<div class="hx-img"></div><div class="hx-ov"></div><div class="hx-in"><div class="mig">Inicio / {{k}}</div><h1 class="hx-t">{{t}}</h1></div>')}
];

/* ───────── 6. Animaciones ───────── */
C.animCats = ['Entradas al hacer scroll','Texto','Imagen','Fondo y formas','Interacción (cursor)','Página completa'];
C.animaciones = [
 /* tipo: reveal (clase .in al entrar) · loop (siempre) · hover · script (JS) */
 {id:'fade',n:'Aparecer',c:0,t:'reveal',d:'Opacidad de 0 a 1.'},
 {id:'fade-up',n:'Subir y aparecer',c:0,t:'reveal',d:'Entra desde abajo (el más usado).'},
 {id:'fade-down',n:'Bajar y aparecer',c:0,t:'reveal',d:'Ideal para encabezados.'},
 {id:'fade-left',n:'Entrar desde la izquierda',c:0,t:'reveal',d:'Textos de bloques alternados.'},
 {id:'fade-right',n:'Entrar desde la derecha',c:0,t:'reveal',d:'Fotos de bloques alternados.'},
 {id:'zoom-in',n:'Zoom hacia adentro',c:0,t:'reveal',d:'Crece desde 86 %.'},
 {id:'zoom-out',n:'Zoom hacia afuera',c:0,t:'reveal',d:'Baja desde 114 %.'},
 {id:'blur-in',n:'Enfocar',c:0,t:'reveal',d:'Pasa de borroso a nítido.'},
 {id:'flip-x',n:'Abatir (giro 3D)',c:0,t:'reveal',d:'Cae como una tapa.'},
 {id:'rotate-in',n:'Giro leve',c:0,t:'reveal',d:'Entra rotando unos grados.'},
 {id:'elastic',n:'Rebote elástico',c:0,t:'reveal',d:'Pasa de largo y vuelve. Divertido.'},
 {id:'mask-right',n:'Cortina horizontal',c:0,t:'reveal',d:'Se descubre de izquierda a derecha.'},
 {id:'mask-up',n:'Cortina vertical',c:0,t:'reveal',d:'Se descubre de abajo hacia arriba.'},
 {id:'mask-circle',n:'Círculo que se abre',c:0,t:'reveal',d:'Revelado circular de fotos.'},
 {id:'stagger',n:'Escalonado en grupo',c:0,t:'reveal',d:'Los hijos entran uno tras otro (data-an-stagger).'},
 {id:'typewriter',n:'Máquina de escribir',c:1,t:'script',d:'El título se escribe con cursor.'},
 {id:'words',n:'Palabra por palabra',c:1,t:'script',d:'Cada palabra sube en cascada.'},
 {id:'wave',n:'Letras en ola',c:1,t:'loop',d:'Las letras rebotan en secuencia.'},
 {id:'gradient-text',n:'Texto con degradado vivo',c:1,t:'loop',d:'El color del título se desplaza.'},
 {id:'count',n:'Contador de cifras',c:1,t:'script',d:'Los números suben hasta su valor.'},
 {id:'marquee',n:'Cinta infinita',c:1,t:'loop',d:'Logos o frases desplazándose.'},
 {id:'shimmer',n:'Brillo que recorre',c:1,t:'loop',d:'Destello sobre botones o insignias.'},
 {id:'kenburns',n:'Zoom lento (Ken Burns)',c:2,t:'loop',d:'La foto se acerca despacio.'},
 {id:'parallax',n:'Paralaje',c:2,t:'script',d:'La foto se mueve más lento que el texto.'},
 {id:'zoom-hover',n:'Zoom al pasar el cursor',c:2,t:'hover',d:'La foto crece dentro de su marco.'},
 {id:'color-hover',n:'Blanco y negro → color',c:2,t:'hover',d:'La foto recupera color al pasar.'},
 {id:'tilt',n:'Inclinación 3D',c:2,t:'script',d:'La tarjeta sigue al cursor.'},
 {id:'gradient-bg',n:'Degradado en movimiento',c:3,t:'loop',d:'Fondo que cambia de color despacio.'},
 {id:'aurora',n:'Manchas de aurora',c:3,t:'loop',d:'Blobs difuminados que flotan.'},
 {id:'float',n:'Flotar',c:3,t:'loop',d:'Objeto que sube y baja.'},
 {id:'spin',n:'Rueda giratoria',c:3,t:'loop',d:'Sello o logo que gira (rueda Rotary).'},
 {id:'pulse',n:'Pulso de atención',c:3,t:'loop',d:'Anillo que late en el llamado principal.'},
 {id:'dots',n:'Puntos que se desplazan',c:3,t:'loop',d:'Patrón de fondo en movimiento lento.'},
 {id:'lift',n:'Tarjeta que se eleva',c:4,t:'hover',d:'Sube y proyecta sombra.'},
 {id:'glow',n:'Resplandor de borde',c:4,t:'hover',d:'Halo de color alrededor.'},
 {id:'underline',n:'Subrayado que crece',c:4,t:'hover',d:'Enlaces del menú.'},
 {id:'fill',n:'Botón que se rellena',c:4,t:'hover',d:'Color que sube desde abajo.'},
 {id:'arrow',n:'Flecha que avanza',c:4,t:'hover',d:'Enlaces «Ver más».'},
 {id:'flip',n:'Tarjeta que se voltea',c:4,t:'hover',d:'Frente y reverso.'},
 {id:'magnet',n:'Botón magnético',c:4,t:'script',d:'El botón se acerca al cursor.'},
 {id:'progress',n:'Barra de progreso de lectura',c:5,t:'loop',d:'Línea de color arriba que avanza con el scroll.'},
 {id:'shrink',n:'Menú que se encoge',c:5,t:'loop',d:'El encabezado se compacta al bajar.'},
 {id:'cortina',n:'Pantalla de carga con cortina',c:5,t:'loop',d:'Logo y cortina que sube al cargar.'},
 {id:'snap',n:'Secciones que se acomodan',c:5,t:'loop',d:'Scroll por pantallas (scroll-snap).'}
];

/* ───────── 7. Secciones / bloques ───────── */
C.secciones = [
 {id:'hero',n:'Portada (héroe)',d:'Mensaje principal + botón.',fijo:1},
 {id:'cifras',n:'Cifras de impacto',d:'3-4 números grandes con contador.'},
 {id:'quienes',n:'Quiénes somos / misión',d:'Texto + foto, valores.'},
 {id:'programas',n:'Programas / áreas de acción',d:'Tarjetas con ícono y enlace.'},
 {id:'servicios',n:'Servicios / productos',d:'Cuadrícula de tarjetas.'},
 {id:'timeline',n:'Línea de tiempo',d:'Historia por años (Camino al centenario).'},
 {id:'pasos',n:'Cómo funciona (pasos)',d:'1-2-3 con íconos.'},
 {id:'galeria',n:'Galería de fotos',d:'Mosaico o carrusel con lightbox.'},
 {id:'testimonios',n:'Testimonios',d:'Citas con foto y nombre.'},
 {id:'casos',n:'Casos de éxito / proyectos',d:'Tarjetas grandes con resultados.'},
 {id:'equipo',n:'Equipo / junta directiva',d:'Fotos y cargos.'},
 {id:'aliados',n:'Aliados y logos',d:'Cinta de logos (marquee).'},
 {id:'noticias',n:'Noticias / blog',d:'Últimas 3 publicaciones.'},
 {id:'eventos',n:'Agenda de eventos',d:'Próximas fechas con calendario.'},
 {id:'buscador',n:'Buscador + accesos rápidos',d:'Barra grande y trámites frecuentes.'},
 {id:'transparencia',n:'Transparencia / documentos',d:'Informes, estatutos, estados financieros.'},
 {id:'precios',n:'Planes y precios',d:'Tabla comparativa.'},
 {id:'faq',n:'Preguntas frecuentes',d:'Acordeón.'},
 {id:'donar',n:'Llamado a donar / unirse',d:'Banda con botón destacado.'},
 {id:'mapa',n:'Mapa y cómo llegar',d:'Mapa, horarios, dirección.'},
 {id:'contacto',n:'Formulario de contacto',d:'Formulario + WhatsApp + redes.'},
 {id:'footer',n:'Pie de página',d:'Enlaces, redes, legal, política de datos.',fijo:1}
];

/* ───────── 8. Otros ajustes ───────── */
C.extras = {
 densidad:[['compacta','Compacta','Más contenido por pantalla'],['normal','Normal','Equilibrada'],['airy','Aireada','Mucho espacio en blanco']],
 botones:[['recto','Rectos (0 px)'],['suave','Suaves (8 px)'],['redondo','Redondeados (16 px)'],['pildora','Píldora (999 px)']],
 menu:[['fijo','Fijo arriba'],['transparente','Transparente sobre la portada'],['lateral','Lateral'],['hamburguesa','Solo hamburguesa'],['mega','Mega-menú']],
 pila:[['wp-elementor','WordPress + Elementor (plugin propio)'],['estatico','HTML + CSS + JS estático'],['worker','Cloudflare Worker / Pages'],['next','Next.js']]
};
return C;
})();

export default CATALOGO;
