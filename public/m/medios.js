// Pantalla «Medios» (entrada propia del menú): es la de Sitio web mostrando solo esa parte del sitio del negocio.
// sitios.js lee data-modulo="medios" del <main>. En el panel de Diwilo los scripts van por /admin/m/.
(() => { const j = document.createElement('script'); j.src = `${location.pathname.startsWith('/admin/m/') ? '/admin/m/' : '/m/'}sitios.js`; document.head.appendChild(j); })();
