/* Wireframe Hi-Fi · Grupo WYA · sin librerías. La cinta está en cinta.js */
const CASCADA_MS = 80;    // desfase entre elementos de un grupo

(() => {
  'use strict';
  const $ = (s, c = document) => c.querySelector(s);
  // Escala de Laptop (zoom, script del <head>): las medidas de pantalla se dividen por ella para pasar a px del diseño
  const Z = () => window.__z || 1;
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const movil = matchMedia('(max-width: 1023px)');   // tablet y celular: menú hamburguesa, una columna
  const puntero = matchMedia('(hover: hover) and (pointer: fine)');

  /* ---- Header ---- */
  const header = $('[data-header]');
  const alBajar = () => header.classList.toggle('is-fixed', scrollY > 40);
  addEventListener('scroll', alBajar, { passive: true });
  alBajar();
  // (03-12) Barra clara sobre las secciones claras: se mira qué sección queda a media altura de la barra visible
  const claras = $$('[data-tono="claro"]');
  let tonoPedido = 0;
  const tono = () => {
    tonoPedido = 0;
    const b = header.getBoundingClientRect(), y = (Math.max(0, b.top) + b.bottom) / 2;
    header.classList.toggle('is-claro', header.classList.contains('is-fixed') && claras.some(s => { const r = s.getBoundingClientRect(); return r.top <= y && r.bottom > y; }));
  };
  const pedirTono = () => { if (!tonoPedido) tonoPedido = requestAnimationFrame(tono); };
  addEventListener('scroll', pedirTono, { passive: true });
  addEventListener('resize', pedirTono);
  header.addEventListener('transitionend', pedirTono);   // la barra sube 34 px al fijarse
  tono();

  /* ---- Desplegables: mouse, clic, teclado y Escape ---- */
  const drops = $$('[data-drop]').map(el => ({ el, btn: $('button', el), porHover: false, reloj: 0 }));
  const abrir = (d, v) => { clearTimeout(d.reloj); d.btn.setAttribute('aria-expanded', v); if (!v) d.porHover = false; };
  const abierto = d => d.btn.getAttribute('aria-expanded') === 'true';
  const cerrarDrops = menos => drops.forEach(d => d !== menos && abrir(d, false));
  drops.forEach(d => {
    d.el.addEventListener('mouseenter', () => {
      clearTimeout(d.reloj);
      if (!puntero.matches || movil.matches || abierto(d)) return;
      cerrarDrops(d); abrir(d, true); d.porHover = true;
    });
    d.el.addEventListener('mouseleave', () => {
      if (d.porHover) d.reloj = setTimeout(() => abrir(d, false), 150);
    });
    d.btn.addEventListener('click', () => {
      if (d.porHover) { d.porHover = false; return; }  // ya lo abrió el mouse: el clic lo deja abierto
      const v = !abierto(d); cerrarDrops(d); abrir(d, v);
    });
    d.el.addEventListener('focusout', e => { if (!movil.matches && e.relatedTarget && !d.el.contains(e.relatedTarget)) abrir(d, false); });
    $$('a', d.el).forEach(a => a.addEventListener('click', () => abrir(d, false)));
  });
  document.addEventListener('click', e => { if (!e.target.closest('[data-drop]')) cerrarDrops(); });

  /* ---- Menú móvil ---- */
  const burger = $('[data-burger]');
  /* (03-12, error técnico 4) Con el menú abierto la página queda en pausa: no se desplaza (html.is-menu), todo lo que no es el
     header queda inerte (ni Tab ni toques ni lector de pantalla llegan ahí) y un velo oscuro sobre la página cierra el menú al tocarlo */
  const velo = document.createElement('div');
  velo.className = 'velo'; velo.setAttribute('aria-hidden', 'true');
  document.body.append(velo);
  velo.addEventListener('click', () => { menu(false); burger.focus(); });
  const menu = v => {
    header.classList.toggle('is-open', v);
    document.documentElement.classList.toggle('is-menu', v);
    [...document.body.children].forEach(e => { if (e !== header && e !== velo) e.inert = v; });
    burger.setAttribute('aria-expanded', v);
    burger.setAttribute('aria-label', v ? 'Cerrar menú' : 'Abrir menú');
    if (!v) cerrarDrops();
  };
  const menuAbierto = () => header.classList.contains('is-open');
  burger.addEventListener('click', () => menu(!menuAbierto()));
  $$('[data-menu] a').forEach(a => a.addEventListener('click', () => menu(false)));
  movil.addEventListener('change', () => menu(false));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const d = drops.find(abierto);
    if (d) { const dentro = d.el.contains(document.activeElement); abrir(d, false); if (dentro) d.btn.focus(); }
    else if (menuAbierto()) { menu(false); burger.focus(); }
  });

  /* ---- Entradas ---- */
  $$('.sol__cards, .logos').forEach(g => $$('.rv', g).forEach((el, i) => el.style.setProperty('--d', i * CASCADA_MS + 'ms')));
  $$('.paso').forEach((el, i) => el.style.setProperty('--d', i * CASCADA_MS * 2 + 'ms'));
  const rv = $$('.rv');
  if ('IntersectionObserver' in window) {
    const alEntrar = (es, io) => es.forEach(e => {
      if (!e.isIntersecting && e.boundingClientRect.top > 0) return;  // lo que ya quedó arriba también se muestra
      e.target.classList.add('is-in'); io.unobserve(e.target);
    });
    const io = new IntersectionObserver(alEntrar, { threshold: .12 });
    // Las tarjetas de Soluciones se asoman en la primera pantalla: basta con que se vea un borde
    const ioAsoma = new IntersectionObserver(alEntrar, { rootMargin: '0px 0px 24px' });
    rv.forEach(el => (el.matches('.scard') ? ioAsoma : io).observe(el));
  } else rv.forEach(el => el.classList.add('is-in'));
  // Si el foco llega a algo que aún no entró, se muestra de inmediato
  document.addEventListener('focusin', e => { const el = e.target.closest('.rv'); if (el) el.classList.add('is-in'); });
  requestAnimationFrame(() => requestAnimationFrame(() => $('.portada').classList.add('is-loaded')));

  /* ---- Hero: escala de la composición (--k) ----
     1 a 1920×1080, como el frame de Figma; baja con el alto de la ventana o el ancho del contenido */
  const heroIn = $('[data-hero]');
  if (heroIn) {
    const hero = heroIn.closest('.hero');
    const escalar = () => {
      const k = movil.matches ? 1 : Math.min(1, Math.max(.62, Math.min(innerHeight / Z() / 1080, heroIn.clientWidth / 1440)));
      hero.style.setProperty('--k', k.toFixed(3));
    };
    addEventListener('resize', escalar);
    escalar();
  }

  /* ---- Parallax del fondo de Casos ----
     La imagen va a la mitad de la velocidad del scroll mientras la sección cruza la ventana (parallax clásico).
     Solo se calcula con la sección en pantalla. Con «reducir movimiento» queda quieta. */
  const casos = $(".casos");
  if (casos && !reduce.matches) {
    let enPantalla = false, pedido = 0;
    const mover = () => {
      pedido = 0;
      const r = casos.getBoundingClientRect();
      const p = Math.min(1, Math.max(-1, (r.top + r.height / 2 - innerHeight / 2) / (innerHeight / 2 + r.height / 2)));
      casos.style.setProperty("--py", (-p * (innerHeight + r.height) / 4 / Z()).toFixed(1) + "px");
    };
    const pedir = () => { if (enPantalla && !pedido) pedido = requestAnimationFrame(mover); };
    addEventListener("scroll", pedir, { passive: true });
    addEventListener("resize", pedir);
    if ("IntersectionObserver" in window) new IntersectionObserver(([e]) => { enPantalla = e.isIntersecting; pedir(); }).observe(casos);
    else { enPantalla = true; mover(); }
  }

  /* ---- Nosotros: al hacer scroll, la sección queda fija un tramo y la columna derecha pasa a los valores ----
     En escritorio y laptop (900 o más) y sin «reducir movimiento». (01-12) Si no cabe entera en la ventana, se fija con su borde
     de abajo alineado al de la pantalla (antes pasaba a todo apilado y el video quedaba descolgado) */
  const secNos = $('[data-nos]');
  if (secNos) {
    const pin = $('.nos__pin', secNos);
    const nosFija = matchMedia('(min-width: 1200px)');   // la sección fija con cambio por scroll: solo laptop y escritorio
    let fija = false, pedido = 0, topFijo = 0;
    const medirNos = () => {
      secNos.classList.add('nos--fija');   // se mide con las dos columnas superpuestas, como se ve fija
      secNos.classList.remove('es-justa');
      let alto = pin.offsetHeight;
      const altoV = innerHeight / Z();   // alto de la ventana en px del diseño
      if (alto > altoV) { secNos.classList.add('es-justa'); alto = pin.offsetHeight; }   // márgenes más chicos si no cabe
      fija = nosFija.matches && !reduce.matches;
      topFijo = altoV - alto < -1 ? altoV - alto : 0;   // con 1 px de tolerancia (la escala de Laptop deja fracciones)   // negativo si la sección es más alta que la ventana
      secNos.style.setProperty('--nos-alto', alto + 'px');
      secNos.style.setProperty('--nos-top', topFijo + 'px');
      secNos.classList.toggle('es-alta', topFijo < 0);
      secNos.classList.toggle('nos--fija', fija);
      if (!fija) secNos.classList.remove('es-alta', 'es-justa');
      revisarNos();
    };
    const revisarNos = () => {
      pedido = 0;
      if (!fija) { poner(false); return; }
      const r = secNos.getBoundingClientRect(), tramo = secNos.offsetHeight - pin.offsetHeight;
      const p = tramo > 0 ? (topFijo - r.top / Z()) / tramo : 0;   // 0 al fijarse, 1 al soltarse
      poner(p > .5);
    };
    // Estado visible y switch
    const botonesNos = [...secNos.querySelectorAll('[data-nos-switch] button')];
    const poner = v => {
      secNos.classList.toggle('is-valores', v);
      botonesNos.forEach((b, i) => b.setAttribute('aria-current', String(i === (v ? 1 : 0))));
    };
    // Clic en el switch: lleva al punto del recorrido que muestra ese estado (así el scroll y el switch coinciden)
    botonesNos.forEach((b, i) => b.addEventListener('click', () => {
      if (!fija) return;
      const tramo = secNos.offsetHeight - pin.offsetHeight;
      const y = secNos.getBoundingClientRect().top + scrollY + (-topFijo + tramo * (i ? .78 : .22)) * Z();
      scrollTo({ top: y, behavior: reduce.matches ? 'auto' : 'smooth' });
    }));
    addEventListener('scroll', () => { if (!pedido) pedido = requestAnimationFrame(revisarNos); }, { passive: true });
    addEventListener('resize', medirNos);
    movil.addEventListener('change', medirNos); nosFija.addEventListener('change', medirNos); reduce.addEventListener('change', medirNos);
    if (document.fonts) document.fonts.ready.then(medirNos);
    medirNos();
  }

  /* ---- Formulario de contacto: valida los obligatorios y muestra el aviso de enviado ----
     El envío real está pendiente: falta definir a dónde llegan los mensajes */
  const form = $('[data-form]');
  if (form) {
    const estado = $('[data-form-estado]', form);
    const err = (el, msg) => {
      const caja = el.closest('.campo'), p = document.getElementById(el.getAttribute('aria-describedby'));
      if (caja) caja.classList.toggle('is-error', !!msg);
      if (p) p.textContent = msg || '';
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    };
    const revisar = el => {
      const v = el.value.trim();
      if (el.name === 'correo') return err(el, !v ? 'Ingresa tu correo' : !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? 'Ingresa un correo válido' : '');
      if (el.name === 'mensaje') return err(el, v ? '' : 'Escribe tu mensaje');
      if (el.name === 'consentimiento') return err(el, el.checked ? '' : 'Necesitamos tu aceptación para responderte');
      return true;
    };
    const obligatorios = [...form.querySelectorAll('[required]')];
    obligatorios.forEach(el => el.addEventListener(el.type === 'checkbox' ? 'change' : 'input', () => { if (el.getAttribute('aria-invalid') === 'true') revisar(el); }));
    form.addEventListener('submit', e => {
      e.preventDefault();
      estado.textContent = '';
      const malos = obligatorios.filter(el => !revisar(el));
      if (malos.length) { malos[0].focus(); return; }
      form.reset();
      estado.textContent = 'Gracias. Recibimos tu consulta y te responderemos en 48 horas.';
    });
  }

  /* ---- Pie de página sobre el final de Contacto: la sección reserva el alto del pie (--pie-alto) ---- */
  const pie = $('.footer');
  if (pie) new ResizeObserver(() => document.documentElement.style.setProperty('--pie-alto', pie.offsetHeight + 'px')).observe(pie);

  /* ---- Valores (01-12): carrusel automático. Tablet: se ven tres. En celular (03-12, D6) no hay carrusel: lista como en escritorio. Cada 3 s avanza una con un deslizamiento suave; los valores se repiten al final
     (copias ocultas para lectores de pantalla) para que el bucle no salte. Se pausa con el cursor, el foco o el dedo
     encima y fuera de pantalla. Con «reducir movimiento» no hay carrusel ---- */
  const lista = $('.valores');
  // Carrusel de tres valores: tablet y tablet horizontal (768 a 1199)
  const enTablet = matchMedia('(min-width: 768px) and (max-width: 1199px)');
  const enCelular = matchMedia('(max-width: 767px)');
  if (lista) {
    const caja = lista.parentElement, PASO_MS = 3000, DESLIZ_MS = 900;
    const originales = [...lista.children], N = originales.length;
    let copias = [], puntos = null, i = 0, reloj = 0, pausa = false, visible = false;
    const paso = () => { const [a, b] = lista.children; return (b.getBoundingClientRect().left - a.getBoundingClientRect().left) / Z(); };   // en px del diseño
    const marcar = () => { if (puntos) [...puntos.children].forEach((b, k) => b.setAttribute('aria-current', k === i % N ? 'true' : 'false')); };
    const mover = anim => {
      lista.style.transition = anim ? 'transform ' + DESLIZ_MS + 'ms cubic-bezier(.65, 0, .35, 1)' : 'none';
      lista.style.transform = 'translate3d(' + (-i * paso()) + 'px, 0, 0)';
      marcar();
    };
    const reiniciar = () => { clearInterval(reloj); reloj = setInterval(avanzar, PASO_MS); };
    function avanzar() { if (pausa || !visible || document.hidden) return; i++; mover(true); }
    // Al llegar a las copias, vuelve al inicio sin animación: se ve igual, así que no hay salto
    lista.addEventListener('transitionend', () => { if (i >= N) { i = 0; mover(false); } });
    const apagar = () => {
      clearInterval(reloj); copias.forEach(c => c.remove()); copias = [];
      if (puntos) { puntos.remove(); puntos = null; }
      lista.classList.remove('valores--carrusel'); caja.classList.remove('es-carrusel'); lista.style.transform = lista.style.transition = '';
    };
    const activar = () => {
      const modo = reduce.matches ? '' : enTablet.matches ? 'tablet' : '';
      if (caja.dataset.carrusel === modo) return;
      apagar(); caja.dataset.carrusel = modo;
      if (!modo) return;
      copias = originales.map(li => { const c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.removeAttribute('style'); return c; });
      lista.append(...copias); lista.classList.add('valores--carrusel'); caja.classList.add('es-carrusel');
      i = 0; mover(false); reiniciar();
    };
    ['mouseenter', 'focusin', 'touchstart'].forEach(e => caja.addEventListener(e, () => { pausa = true; }, { passive: true }));
    ['mouseleave', 'touchend'].forEach(e => caja.addEventListener(e, () => { pausa = false; }, { passive: true }));
    caja.addEventListener('focusout', e => { if (!caja.contains(e.relatedTarget)) pausa = false; });
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe(caja);
    addEventListener('resize', () => { if (copias.length) mover(false); });
    [enTablet, reduce].forEach(m => m.addEventListener('change', activar));
    activar();
  }

  /* ---- Valores en celular (03-12, D6): la franja que se desliza lleva debajo las barras de D4, una por valor. La activa
     sigue a la tarjeta que se ve y cada barra lleva a su tarjeta. Solo en celular (hasta 767) ---- */
  if (lista) {
    let barras = null;
    const pasoF = () => lista.children[1].offsetLeft - lista.children[0].offsetLeft;
    const actual = () => Math.min(lista.children.length - 1, Math.round(lista.scrollLeft / pasoF()));
    const marcarF = () => { if (!barras) return; const k = lista.scrollLeft + lista.clientWidth >= lista.scrollWidth - 2 ? lista.children.length - 1 : actual(); [...barras.children].forEach((b, n) => b.setAttribute('aria-current', String(n === k))); };
    const armar = () => {
      if (enCelular.matches && !barras) {
        barras = document.createElement('div'); barras.className = 'valores__puntos'; barras.setAttribute('role', 'group'); barras.setAttribute('aria-label', 'Elegir valor');
        [...lista.children].forEach((li, n) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', li.querySelector('.h3').textContent); b.addEventListener('click', () => lista.scrollTo({ left: n * pasoF(), behavior: reduce.matches ? 'auto' : 'smooth' })); barras.append(b); });
        lista.after(barras); marcarF();
      } else if (!enCelular.matches && barras) { barras.remove(); barras = null; }
    };
    lista.addEventListener('scroll', marcarF, { passive: true });
    enCelular.addEventListener('change', armar); armar();
  }

  /* ---- Servicios en escritorio (02-12): ruleta. Se arma con el contenido de las tarjetas (título y servicios, con sus
     enlaces) y las tarjetas se ocultan, así no hay contenido duplicado. Solo desde 1200 de ancho y sin «reducir movimiento» ---- */
  const solSec = $('#servicios');
  const enEscritorio = matchMedia('(min-width: 1200px)');
  const conHover = matchMedia('(hover: hover)');   // el cambio de foto al pasar el cursor, solo con mouse
  if (solSec) {
    const GRADOS = 34;   // separación entre números en la ruleta
    const FRASES = {     // por confirmar con el cliente
      's-software': 'Sistemas que se adaptan a cómo trabaja tu empresa, desde el diseño hasta la puesta en marcha.',
      's-datos': 'Ordenamos tus datos para que veas qué pasa en tu operación y decidas con información.',
      's-ventas': 'Equipo y herramientas para vender más y responder a tus clientes a tiempo.',
      's-continuidad': 'Comunicaciones y respaldo para que tu operación siga funcionando.'
    };
    // Foto de cada servicio al pasar el cursor (03-12): una por servicio, de banco de imágenes CC0 (créditos en Imagenes UI/Creditos.md),
    // recortadas en cuadrado. Provisorias hasta tener fotos reales de WYA
    const F = 'assets/img/servicios/';
    const FOTOS_SERVICIO = {
      'Sistemas multiplataforma': F + 'sistemas-multiplataforma.jpg',
      'Gestión de proyectos TI': F + 'gestion-proyectos.jpg',
      'Arquitectura empresarial': F + 'arquitectura-empresarial.jpg',
      'Optimización operacional con IA': F + 'optimizacion-ia.jpg',
      'Enriquecimiento de bases de datos': F + 'bases-de-datos.jpg',
      'Asesoría de ventas': F + 'asesoria-ventas.jpg',
      'Central telefónica Vicidial': F + 'central-vicidial.jpg',
      'Continuidad del negocio': F + 'continuidad.jpg',
      'Telefonía VoIP': F + 'telefonia-voip.jpg',
      'Correo corporativo Zimbra': F + 'correo-zimbra.jpg'
    };
    const wrapSol = $('.wrap', solSec), filaSol = $('.sol__row', solSec);
    let dial = null, pasos = [], fotos = [], marcas = [], giro = null, contador = null, n = 0, actual = 0, meta = 0, idAnim = 0, activo = -1, capaServicio = null;
    /* (02-12) Modo: 'rueda' desde 1200 (rueda a la izquierda, como en escritorio) o 'arco' por debajo de 1200 (la rueda pasa arriba
       como un arco horizontal y debajo van la foto y el texto, como miscstudio.nl en celular). En arco el título de la sección
       queda fuera de la escena fija y el recorrido lo da .sdial */
    let modo = null, grados = GRADOS;
    const caja0 = () => modo === 'arco' ? dial : solSec;   // el elemento cuyo alto da el recorrido
    // Pausas: al empezar, el primer paso se queda quieto un 5 % del recorrido; al final, el último un 12 %,
    // así se alcanza a ver antes de que llegue la sección siguiente
    const PAUSA_INI = .05, PAUSA_FIN = .12;
    const avance = () => {   // 0 en el primer paso, n − 1 en el último
      const el = caja0(), r = el.getBoundingClientRect(), z = Z(), recorrido = el.offsetHeight - innerHeight / z;
      const f = Math.min(1, Math.max(0, -r.top / z / recorrido));
      return Math.min(1, Math.max(0, (f - PAUSA_INI) / (1 - PAUSA_INI - PAUSA_FIN))) * (n - 1);
    };
    const pintar = p => {
      giro.style.transform = 'rotate(' + (-p * grados) + 'deg)';
      const act = Math.round(p);
      pasos.forEach((el, i) => {
        const d = i - p, ad = Math.abs(d);
        // (02-12) Movimiento contenido: 90 px de desplazamiento, hasta 8 px de desenfoque; la foto entra con un leve acercamiento
        // en arco el texto se desliza de lado, siguiendo el giro del arco
        el.style.transform = modo === 'arco' ? 'translateX(' + (d * 48).toFixed(1) + 'px)' : 'translateY(calc(-50% + ' + (d * 90).toFixed(1) + 'px))';
        el.style.opacity = Math.max(0, 1 - ad * 1.6).toFixed(3);
        el.style.filter = ad < .01 ? 'none' : 'blur(' + Math.min(8, ad * 10).toFixed(2) + 'px)';
        el.style.visibility = ad > .8 ? 'hidden' : 'visible';
        el.inert = i !== act;
        fotos[i].style.opacity = Math.max(0, 1 - ad * 1.25).toFixed(3);
        fotos[i].style.transform = 'scale(' + (1 + Math.min(ad, 1) * .04).toFixed(4) + ')';
      });
      if (act !== activo) {
        activo = act;
        if (capaServicio) capaServicio.classList.remove('is-on');   // al cambiar de categoría vuelve su foto
        marcas.forEach((m, i) => m.classList.toggle('is-activa', i === act));
        contador.innerHTML = '<b>' + String(act + 1).padStart(2, '0') + '</b> / ' + String(n).padStart(2, '0');
      }
    };
    /* (02-12) Por pasos: el recorrido se divide en un tramo por servicio. Dentro de un tramo se ve ese servicio completo y quieto;
       al cruzar al siguiente, la ruleta gira y la categoría cambia con una transición. Nunca queda a medio camino.
       La transición dura 0,9 s (más si salta varios servicios) con una curva que arranca y frena despacio */
    const DURACION = 900, POR_PASO_EXTRA = 250;
    const suave = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;   // ease-in-out cúbica
    let desde = 0, t0 = 0, dur = DURACION;
    const paso = t => {
      idAnim = 0;
      const k = Math.min(1, (t - t0) / dur);
      actual = desde + (meta - desde) * suave(k);
      if (k < 1) idAnim = requestAnimationFrame(paso); else actual = meta;
      pintar(actual);
    };
    const alScroll = () => {
      if (!dial) return;
      const m = Math.round(avance());   // el servicio del tramo donde está el scroll
      if (m === meta) return;
      // Si cambia en plena transición, la nueva parte desde donde está la escena: sin saltos
      desde = actual; meta = m; t0 = performance.now();
      dur = DURACION + POR_PASO_EXTRA * Math.max(0, Math.abs(meta - desde) - 1);
      if (!idAnim) idAnim = requestAnimationFrame(paso);
    };
    const armar = () => {
      grados = modo === 'arco' ? 20 : GRADOS;   // en arco los números van más juntos, para que los vecinos asomen en los bordes
      const tarjetas = $$('.scard', solSec); n = tarjetas.length;
      dial = document.createElement('div'); dial.className = 'sdial';
      const escena = document.createElement('div'); escena.className = 'sdial__escena';
      const cuerpo = document.createElement('div'); cuerpo.className = 'sdial__cuerpo';
      contador = document.createElement('p'); contador.className = 'sdial__contador'; contador.setAttribute('aria-hidden', 'true');
      const rueda = document.createElement('div'); rueda.className = 'sdial__rueda'; rueda.setAttribute('aria-hidden', 'true');
      rueda.innerHTML = '<div class="sdial__aro"></div><div class="sdial__giro"></div>';
      const ventana = document.createElement('div'); ventana.className = 'sdial__ventana'; ventana.append(rueda);   // en arco recorta el círculo
      giro = $('.sdial__giro', rueda);
      const lista = document.createElement('div'); lista.className = 'sdial__pasos';
      const caja = document.createElement('div'); caja.className = 'sdial__fotos'; caja.setAttribute('aria-hidden', 'true');
      tarjetas.forEach((t, i) => {
        const num = String(i + 1).padStart(2, '0');
        const m = document.createElement('div'); m.className = 'sdial__marca'; m.style.setProperty('--a', i * grados + 'deg');
        m.innerHTML = '<span class="sdial__punto"></span><span class="sdial__num">' + num + '</span>';
        giro.append(m);
        const art = document.createElement('article'); art.className = 'sdial__paso'; art.id = 'sd-' + t.id;
        const titulo = $('h3', t).textContent.replace(/\s+/g, ' ').trim();
        art.innerHTML = '<p class="over">Servicio ' + num + '</p><h3 class="sdial__titulo">' + titulo + '</h3><p class="body-l sdial__txt">' + (FRASES[t.id] || '') + '</p>';
        const ul = $('.scard__lista', t).cloneNode(true); ul.removeAttribute('id'); art.append(ul);
        lista.append(art);
        const img = document.createElement('img'); img.className = 'sdial__foto'; img.alt = ''; img.decoding = 'async';
        img.src = $('.scard__color', t).getAttribute('src'); caja.append(img);
      });
      /* (02-12) Foto por servicio: al pasar el cursor (o llegar con el teclado) por un servicio, la foto cambia en fundido por la de
         ese servicio; al salir de la lista vuelve la de la categoría. Fotos provisorias: se reusan las 7 a color del proyecto */
      // Dos capas que se alternan: al pasar de un servicio a otro, la nueva foto entra en fundido sobre la anterior
      // (03-12, error técnico 8) Se crean recién al primer uso (cursor o teclado sobre un servicio): antes nacían vacías, sin src, y las
      // herramientas las contaban como imágenes rotas; en celular y tablet, sin cursor, quedaban vacías siempre
      const capas = [];
      const crearCapas = () => { if (!capas.length) for (let k = 0; k < 2; k++) { const im = document.createElement('img'); im.className = 'sdial__foto sdial__foto--servicio'; im.alt = ''; im.decoding = 'async'; caja.append(im); capas.push(im); } };
      const capa = { classList: { remove: () => capas.forEach(c => c.classList.remove('is-on')) } };   // para pintar(): apagar ambas
      let arriba = -1;
      lista.querySelectorAll('.scard__lista a').forEach(a => {
        const src = FOTOS_SERVICIO[a.textContent.trim()]; if (!src) return;
        new Image().src = src;   // precarga
        const mostrar = () => {
          crearCapas();
          const vis = arriba >= 0 && capas[arriba].classList.contains('is-on') ? capas[arriba] : null;
          if (vis && vis.getAttribute('src') === src) return;
          arriba = arriba === 0 ? 1 : 0;
          const nueva = capas[arriba], vieja = capas[1 - arriba];
          nueva.src = src; nueva.style.zIndex = 2; vieja.style.zIndex = 1;
          nueva.classList.remove('is-on'); void nueva.offsetWidth; nueva.classList.add('is-on');
          if (vis) setTimeout(() => { if (capas[arriba] !== vieja) vieja.classList.remove('is-on'); }, 450);
        };
        a.addEventListener('mouseenter', () => { if (conHover.matches) mostrar(); }); a.addEventListener('focus', () => { if (conHover.matches) mostrar(); });
      });
      const ocultar = () => capas.forEach(c => c.classList.remove('is-on'));
      lista.addEventListener('mouseleave', ocultar);
      lista.addEventListener('focusout', e => { if (!lista.contains(e.relatedTarget)) ocultar(); });
      cuerpo.append(contador, ventana, lista, caja);
      if (modo === 'arco') { escena.append(cuerpo); dial.append(escena); filaSol.after(dial); }
      else { escena.append(filaSol, cuerpo); dial.append(escena); wrapSol.prepend(dial); }
      pasos = [...lista.children]; fotos = [...caja.children];   // las capas del fundido aún no existen: aquí solo están las fotos de categoría
      marcas = [...giro.children]; capaServicio = capa;
      solSec.classList.add('sol--dial'); solSec.classList.toggle('sol--arco', modo === 'arco');
      activo = -1; actual = meta = Math.round(avance()); pintar(actual);
    };
    const desarmar = () => {
      cancelAnimationFrame(idAnim); idAnim = 0;
      wrapSol.prepend(filaSol); dial.remove(); dial = null;
      solSec.classList.remove('sol--dial', 'sol--arco');
    };
    const decidir = () => {
      const m = reduce.matches ? null : enEscritorio.matches ? 'rueda' : 'arco';
      if (m === modo && (dial || !m)) { if (dial) alScroll(); return; }
      if (dial) desarmar();
      modo = m; if (m) armar();
      if (dial) alScroll();
    };
    // Enlaces a una categoría (#s-software, del menú y del pie): con la ruleta, llevan al punto del recorrido que la muestra
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#s-"]'); if (!a || !dial) return;
      const i = $$('.scard', solSec).findIndex(t => '#' + t.id === a.getAttribute('href')); if (i < 0) return;
      e.preventDefault();
      const el = caja0(), z = Z(), recorrido = el.offsetHeight - innerHeight / z;
      const f = PAUSA_INI + (n > 1 ? i / (n - 1) : 0) * (1 - PAUSA_INI - PAUSA_FIN);   // el punto del recorrido donde ese paso queda centrado
      scrollTo({ top: el.getBoundingClientRect().top + scrollY + recorrido * f * z + 2, behavior: 'smooth' });
    });
    addEventListener('scroll', alScroll, { passive: true });
    addEventListener('resize', alScroll);
    enEscritorio.addEventListener('change', decidir); reduce.addEventListener('change', decidir);
    decidir();
  }

  /* ---- Servicios en celular (01-12): acordeón. El título de cada tarjeta pasa a ser un botón con una flecha;
     al tocarlo se despliega la lista de servicios. En tablet y escritorio el título vuelve a ser texto ---- */
  const tarjetas = $$('.scard');
  const flecha = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';
  const acordeon = () => {
    tarjetas.forEach(t => {
      const h = $('h3', t), ul = $('.scard__lista', t), btn = $('.scard__toggle', h);
      if (enCelular.matches && !btn) {
        ul.id = ul.id || t.id + '-lista';
        h.innerHTML = '<button class="scard__toggle" type="button" aria-expanded="false" aria-controls="' + ul.id + '"><span>' + h.innerHTML + '</span>' + flecha + '</button>';
        $('.scard__toggle', h).addEventListener('click', e => { const ab = t.classList.toggle('is-abierta'); e.currentTarget.setAttribute('aria-expanded', ab); });
      } else if (!enCelular.matches && btn) {
        h.innerHTML = $('span', btn).innerHTML; t.classList.remove('is-abierta');
      }
    });
  };
  enCelular.addEventListener('change', acordeon);
  acordeon();

  /* ---- Pie en celular (03-12, D14): Servicios, Productos y Empresa se pliegan. El título de cada grupo pasa a ser un botón
     con una flecha; en tablet y escritorio vuelve a ser texto ---- */
  const plegables = $$('.footer__plegable');
  const plegar = () => {
    plegables.forEach((g, n) => {
      const h2 = $('h2', g), btn = $('.footer__plegar', h2), cuerpo = [...g.children].filter(e => e !== h2);
      if (enCelular.matches && !btn) {
        cuerpo.forEach((e, k) => { e.id = e.id || 'pie-' + n + '-' + k; });
        h2.innerHTML = '<button class="footer__plegar" type="button" aria-expanded="false" aria-controls="' + cuerpo.map(e => e.id).join(' ') + '"><span>' + h2.innerHTML + '</span>' + flecha + '</button>';
        $('.footer__plegar', h2).addEventListener('click', e => { const ab = g.classList.toggle('is-abierta'); e.currentTarget.setAttribute('aria-expanded', ab); });
      } else if (!enCelular.matches && btn) {
        h2.innerHTML = $('span', btn).innerHTML; g.classList.remove('is-abierta');
      }
    });
  };
  enCelular.addEventListener('change', plegar);
  plegar();

  /* ---- Video y destinos por definir ---- */
  const msg = $('[data-video-msg]');
  $('[data-play]').addEventListener('click', () => { msg.textContent = 'Video por definir'; msg.classList.add('is-on'); });
  const toast = $('[data-toast]');
  let relojToast = 0;
  $$('[data-pendiente]').forEach(a => a.addEventListener('click', e => {
    e.preventDefault();
    toast.textContent = 'Enlace por definir'; toast.classList.add('is-on');
    clearTimeout(relojToast); relojToast = setTimeout(() => toast.classList.remove('is-on'), 2400);
  }));

  /* =========================================================
     PRODUCTOS (02-12): carrusel de dos productos y marco de vidrio en L
     Los puntos de la tarjeta, las flechas del teclado (con el foco dentro) y el deslizamiento táctil cambian de producto.
     Los enlaces a #p-datascan y #p-vicidial (menú y footer) abren su producto. El que no se ve queda inerte.
     El marco rodea el panel y deja el hueco del título: su esquina interior la marca la tarjeta (32 px por encima y a su derecha).
     ========================================================= */
  const prd = $('[data-prd]');
  if (prd) {
    const slides = $$('.prd__slide', prd), fondos = $$('.prd__fondo', prd);
    const panel = $('[data-prd-panel]', prd), marco = $('.prd__marco', prd), trazo = $('[data-prd-marco]', prd);
    const enL = matchMedia('(min-width: 1200px)');
    let act = 0;
    const ir = (i, foco) => {
      i = (i + slides.length) % slides.length;
      if (i === act) return;
      act = i;
      slides.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.inert = k !== i; });
      fondos.forEach((f, k) => f.classList.toggle('is-on', k === i));
      $$('[data-ir]', prd).forEach(b => { if (+b.dataset.ir === i) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      if (foco) $(`[data-ir="${i}"]`, slides[i]).focus({ preventScroll: true });
    };
    slides.forEach((s, k) => { s.inert = k !== act; });
    // Rotación automática: cuando la barra de carga del producto activo se llena (30 s), pasa al siguiente
    prd.addEventListener('animationend', e => { if (e.animationName === 'prd-carga') ir(act + 1); });
    prd.addEventListener('click', e => { const b = e.target.closest('[data-ir]'); if (b) ir(+b.dataset.ir, e.detail === 0); });   // el foco pasa al punto nuevo solo con el teclado
    prd.addEventListener('keydown', e => {
      if (!e.target.closest('[data-ir]')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); ir(act + 1, true); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); ir(act - 1, true); }
    });
    // Deslizar con el dedo sobre el producto
    let x0 = null, y0 = 0;
    $('.prd__slides', prd).addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') { x0 = e.clientX; y0 = e.clientY; } });
    addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(act + (dx < 0 ? 1 : -1));
    });
    addEventListener('pointercancel', () => { x0 = null; });
    // Enlaces del menú y del footer
    const ids = slides.map(s => '#' + s.id);
    document.addEventListener('click', e => { const a = e.target.closest('a[href^="#p-"]'); if (a && ids.includes(a.getAttribute('href'))) ir(ids.indexOf(a.getAttribute('href'))); }, true);
    if (ids.includes(location.hash)) ir(ids.indexOf(location.hash));
    // Marco en L (solo con el panel de escritorio)
    const R = 32, K = .5523;
    const redondear = pts => pts.map((v, i) => {
      const p = pts[(i + pts.length - 1) % pts.length], n = pts[(i + 1) % pts.length];
      const u = (a, b) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / d, (b[1] - a[1]) / d]; };
      const a = u(v, p), b = u(v, n), s = [v[0] + a[0] * R, v[1] + a[1] * R], t = [v[0] + b[0] * R, v[1] + b[1] * R];
      const c1 = [s[0] - a[0] * R * K, s[1] - a[1] * R * K], c2 = [t[0] - b[0] * R * K, t[1] - b[1] * R * K];
      return (i ? 'L' : 'M') + s.join(' ') + 'C' + c1.join(' ') + ' ' + c2.join(' ') + ' ' + t.join(' ');
    }).join('') + 'Z';
    const trazar = () => {
      if (!enL.matches) { trazo.removeAttribute('d'); marco.style.clipPath = ''; return; }
      const W = prd.offsetWidth, H = prd.offsetHeight, x = panel.offsetLeft, y = panel.offsetTop, w = panel.offsetWidth, h = panel.offsetHeight;
      // El hueco del título deja a la derecha del texto el mismo espacio que queda debajo de él
      const card = $('.prd__card', slides[0]), tit = $('.prd__titulo', prd), ny = y + card.offsetTop - R;
      // (03-12) Como en Figma: se mide desde la caja del título (474 px de ancho en 1440), no desde el borde de las letras
      const textoDer = x + tit.offsetLeft + tit.offsetWidth, textoAbajo = y + tit.offsetHeight;
      const nx = Math.round(Math.min(textoDer + (ny - textoAbajo), x + card.offsetLeft + card.offsetWidth));
      marco.setAttribute('viewBox', `0 0 ${W} ${H}`);
      const d = `M0 0H${W}V${H}H0Z` + redondear([[nx, y], [x + w, y], [x + w, y + h], [x, y + h], [x, ny], [nx, ny]]);
      trazo.setAttribute('d', d);
      marco.style.clipPath = `path(evenodd, "${d}")`;   // el desenfoque de fondo solo dentro del marco
    };
    new ResizeObserver(trazar).observe(prd);
    document.fonts.ready.then(trazar);   // el ancho del título depende de Geist
    // Las manchas del fondo se detienen fuera de pantalla
    new IntersectionObserver(([e]) => prd.classList.toggle('is-quieto', !e.isIntersecting)).observe(prd);
    enL.addEventListener('change', trazar);
    trazar();
    /* (03-12) Capturas que rotan (Data Scan y Vicidial): cada 6,5 s la ventana de adelante se desvanece y reaparece al fondo, y
       las otras avanzan un puesto (el deslizamiento lo hace la transición de CSS, 1,4 s). Con clic, la ventana elegida pasa al frente.
       Se detiene con el mouse encima, con la sección fuera de pantalla o con el otro producto.
       Con movimiento reducido no rota sola y los cambios son sin animación */
    $$('[data-rotar]', prd).forEach(mock => {
      const wins = $$('.prd__win', mock), frente = wins.length - 1, slide = mock.closest('.prd__slide');
      const pos = w => +w.dataset.pos;
      let ocupado = false, ultimo = performance.now(), pendiente = null;
      const conMouse = matchMedia('(hover: hover)');
      const espera = ms => new Promise(r => setTimeout(r, ms));
      // La ventana w salta a "destino" (0: al fondo, frente: adelante); las que estaban entre medio se corren un puesto.
      // (03-12) Mientras se desvanece, w va por encima de todas (z-index 9): la que avanza a su puesto ya no la tapa de golpe.
      // Si el navegador congela la animación (pestaña oculta), el tope de tiempo evita que la rotación quede trabada
      // Un clic que llega en pleno movimiento no se pierde: queda en espera y se aplica al terminar
      const libre = () => { ocupado = false; ultimo = performance.now(); if (pendiente) { const q = pendiente; pendiente = null; saltar(q, frente); } };
      const saltar = async (w, destino) => {
        if (ocupado) { if (destino === frente) pendiente = w; return; }
        if (pos(w) === destino) return;
        ocupado = true; ultimo = performance.now();
        const p = pos(w), animar = !reduce.matches;
        // Con clic (al frente): la ventana elegida se desliza adelante por encima de las demás, sin desvanecerse; las otras retroceden
        if (destino === frente) {
          const dur = animar ? 700 : 0;
          wins.forEach(o => { o.style.transitionDuration = dur + 'ms'; });
          w.style.zIndex = 9;
          wins.forEach(o => { if (o !== w && pos(o) > p) o.dataset.pos = pos(o) - 1; });
          w.dataset.pos = destino;
          await espera(dur + 50);
          wins.forEach(o => { o.style.transitionDuration = ''; });
          w.style.zIndex = '';
          libre();
          return;
        }
        w.style.zIndex = 9;
        wins.forEach(o => { if (o === w) return; const q = pos(o); if (destino === 0 && q < p) o.dataset.pos = q + 1; if (destino === frente && q > p) o.dataset.pos = q - 1; });
        let sale = null;
        if (animar) { sale = w.animate([{ opacity: 1 }, { opacity: 0, scale: .98 }], { duration: 600, easing: 'cubic-bezier(.45, 0, .55, 1)', fill: 'forwards' }); await Promise.race([sale.finished, espera(700)]).catch(() => {}); }
        w.style.transition = 'none'; w.style.zIndex = ''; w.dataset.pos = destino; w.offsetWidth; w.style.transition = '';
        if (animar) { w.animate([{ opacity: 0, scale: .98 }, { opacity: 1, scale: 1 }], { duration: 1000, easing: 'cubic-bezier(.25, 0, .25, 1)' }); sale.cancel(); }
        await espera(animar ? 1000 : 0);
        libre();
      };
      mock.addEventListener('click', e => { const w = e.target.closest('.prd__win'); if (w) saltar(w, frente); });
      // El reloj vuelve a cero al entrar el producto y al sacar el mouse: la primera rotación llega 6,5 s después, no a mitad de la entrada
      new MutationObserver(() => { if (slide.classList.contains('is-on')) ultimo = performance.now(); }).observe(slide, { attributes: true, attributeFilter: ['class'] });
      mock.addEventListener('pointerleave', () => { ultimo = performance.now(); });
      const activa = () => !reduce.matches && !(conMouse.matches && mock.matches(':hover')) && slide.classList.contains('is-on') && !prd.classList.contains('is-quieto') && !document.hidden;
      setInterval(() => { if (!activa()) { ultimo = Math.max(ultimo, performance.now() - 5500); return; } if (performance.now() - ultimo >= 6500) saltar(wins.find(w => pos(w) === frente), 0); }, 250);
    });
  }

  window.__wyaListo = true;
})();
