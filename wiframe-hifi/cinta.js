/* Cinta de marca · Grupo WYA · sin librerías
   Réplica de la cinta de Figma: la misma curva (Vector 1 del blend 146:2249) recorrida por círculos con
   degradado #5B21B6 → #280F50, igual que el blend de Figma, pero sellados en un canvas (unos 1 000 por cuadro).
   · Hero: al cargar, la cinta entra arrastrándose por su trazo; ondula lento y cada tanto sale y vuelve a entrar.
     Cinta y anillo con grano y desenfoque progresivo (de nítido a 25, como Frame 41 y 42) sobre tres manchas moradas muy desenfocadas con grano, que derivan y se deforman despacio (30-11; ya sin vidrio).
   · Plataformas: al bajar, la cinta sale de cada tarjeta y entra en la siguiente.
   · Contacto: manchas lilas y la cinta clara con desenfoque progresivo (copia girada y reflejada de la del hero).
   Con «reducir movimiento» se dibuja quieta y completa. Se pausa fuera de pantalla. */
(() => {
  'use strict';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Escala de Laptop (zoom, script del <head>): getBoundingClientRect da px de pantalla; se dividen por ella para pasar a px del diseño
  const Z = () => window.__z || 1;
  // Hay scroll en curso hasta 180 ms después del último evento
  let desplazando = false, finScroll = 0;
  addEventListener('scroll', () => { desplazando = true; clearTimeout(finScroll); finScroll = setTimeout(() => { desplazando = false; }, 180); }, { passive: true });
  const CUADRO_MS = 1000 / 30;   // 30 cuadros por segundo bastan para un movimiento lento
  /* (01-12) Las cintas del hero y de Contacto cuestan unos 30 ms por cuadro en una gráfica integrada: a 30 por segundo
     unos cuadros llegaban y otros no, y se veía trabado. A 24 (como el cine), siempre parejos, el movimiento queda continuo */
  const CINTA_MS = 1000 / 24;
  const PASO = 5;                // distancia entre sellos, en px del diseño

  /* ---------- Geometría ---------- */
  const bez = (a, b, c, d, t) => { const u = 1 - t; return [u * u * u * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t * t * t * d[0], u * u * u * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t * t * t * d[1]]; };
  const densa = (segs, n = 120) => { const p = []; segs.forEach((s, k) => { for (let i = k ? 1 : 0; i <= n; i++) p.push(bez(s[0], s[1], s[2], s[3], i / n)); }); return p; };
  // Puntos a distancia fija a lo largo de una polilínea
  function cadaPaso(p, paso) {
    const out = [p[0]]; let resto = paso;
    for (let i = 1; i < p.length; i++) {
      let [ax, ay] = p[i - 1]; const [bx, by] = p[i]; let d = Math.hypot(bx - ax, by - ay);
      while (d >= resto) { const t = resto / d; ax += (bx - ax) * t; ay += (by - ay) * t; out.push([ax, ay]); d -= resto; resto = paso; }
      resto -= d;
    }
    return out;
  }

  /* ---------- Sello y grano ---------- */
  // Círculo con degradado de arriba (claro) a abajo (oscuro), girado como las elipses de Figma (8,42°)
  function sello(px, c0, c1, giro) {
    const c = document.createElement('canvas'); c.width = c.height = px;
    const x = c.getContext('2d'), r = px / 2, a = giro * Math.PI / 180;
    const g = x.createLinearGradient(r - Math.sin(a) * r, r - Math.cos(a) * r, r + Math.sin(a) * r, r + Math.cos(a) * r);
    g.addColorStop(0, c0); g.addColorStop(1, c1);
    x.fillStyle = g; x.beginPath(); x.arc(r, r, r, 0, Math.PI * 2); x.fill();
    return c;
  }
  // Grano de las cintas (01-12): el mismo de las manchas del hero, puntos negros de 1 px hasta 25 % de opacidad.
  // k: tamaño del punto en px del lienzo (en un lienzo con densidad de pantalla se pasa esa densidad para que se vea igual)
  function grano(ctx, k = 1) {
    const n = 128, a = document.createElement("canvas"); a.width = a.height = n;
    const ax = a.getContext("2d"), d = ax.createImageData(n, n);
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.random() * 64;
    ax.putImageData(d, 0, 0);
    if (k <= 1) return ctx.createPattern(a, "repeat");
    const b = document.createElement("canvas"); b.width = b.height = Math.round(n * k);
    const bx = b.getContext("2d"); bx.imageSmoothingEnabled = false; bx.drawImage(a, 0, 0, b.width, b.height);
    return ctx.createPattern(b, "repeat");
  }
  const capaDebajo = lz0 => { const c = document.createElement('canvas'); c.className = lz0.className; c.setAttribute('aria-hidden', 'true'); lz0.before(c); return c; };
  // Limpia los rectángulos [x, y, w, h] de una lista (lo que se pintó en el cuadro anterior) en vez del lienzo entero
  const limpiarCajas = (c, cajas) => { for (const r of cajas) if (r) c.clearRect(r[0], r[1], r[2], r[3]); };
  const sellar = (ctx, img, pts, n, d) => { const r = d / 2; for (let i = 0; i < n; i++) ctx.drawImage(img, pts[i][0] - r, pts[i][1] - r, d, d); };
  const suave = t => 1 - Math.pow(1 - Math.min(Math.max(t, 0), 1), 3);

  // Bucle de animación que corre solo mientras su sección se ve. (01-12) Los 100 px de arriba no cuentan:
  // ahí está el header fijo, y una franja de la sección asomando detrás de él no justifica redibujar todo el lienzo
  /* (01-12) Durante el scroll se redibuja solo 12 veces por segundo: casi todo el cuadro queda para el scroll,
     pero la animación nunca se ve congelada. Fuera de pantalla el reloj se detiene: al volver sigue desde donde quedó
     (sin salto) y el primer cuadro se pinta apenas la sección asoma */
  const DESPLAZANDO_MS = 1000 / 12;
  // entre (opcional): trabajos lentos (manchas, anillo) que se hacen en los cuadros de pantalla libres entre dos de la cinta,
  // así nunca caen dos trabajos pesados en el mismo cuadro
  function bucle(el, cuadro, cuadroMs = CUADRO_MS, entre = null) {
    // Agenda fija: cada cuadro se agenda desde el anterior previsto (no desde el real), así un retraso de la pantalla
    // no se acumula; antes, con cuadros de pantalla de ~22 ms, el dibujo caía cada 44 ms (22 por segundo) en vez de 33
    let on = false, id = 0, proximo = 0, pausa = 0, salida = 0, primero = false;
    const tick = t => {
      id = requestAnimationFrame(tick);
      const intervalo = desplazando ? DESPLAZANDO_MS : cuadroMs;
      if (!primero && t < proximo - 2) { if (entre) entre(t - pausa); return; }
      proximo = primero || t - proximo > intervalo ? t + intervalo : proximo + intervalo;
      primero = false; cuadro(t - pausa);
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !on) {
        on = true; primero = true;
        if (salida) { pausa += performance.now() - salida; salida = 0; }   // el tiempo fuera de pantalla no cuenta
        id = requestAnimationFrame(tick);
      } else if (!e.isIntersecting && on) { on = false; salida = performance.now(); cancelAnimationFrame(id); }
    }, { rootMargin: '-100px 0px 0px 0px' }).observe(el);
  }

  /* =========================================================
     HERO
     ========================================================= */
  const portada = document.querySelector('.portada');
  const lienzo = document.querySelector('[data-cinta]');
  if (portada && lienzo) {
    // Vector 1 (146:2249) en sus coordenadas locales, recorrido desde el extremo (0, 0) como el blend
    const P = [[963.4705, 1091.7954], [846.6372, 1115.6287], [542.7706, 1108.1951], [261.9706, 887.7951], [-18.8294, 667.3951], [121.6265, 382.1577], [336.9706, 315.2950],
      [531.8458, 254.7877], [728.4706, 362.4951], [748.4706, 637.2951], [768.4706, 912.0951], [617.4706, 906.7951], [533.9706, 866.2951],
      [465.9706, 825.4618], [324.3706, 751.9513], [415.9706, 299.9513], [455.7204, 103.8060], [265.0009, 17.2291], [0, 0]];
    const segs = []; for (let i = 0; i + 3 < P.length; i += 3) segs.push([P[i], P[i + 1], P[i + 2], P[i + 3]]);
    // Transformación de la capa en Figma (giro de 8,42°) y desfase de los círculos respecto del trazo
    const A = .98923, B = .14639;
    const base = cadaPaso(densa(segs).reverse().map(([x, y]) => [A * x + B * y + 859.6 - 8.5, -B * x + A * y - 61.55 + 10.3]), PASO);
    /* (01-12) La cola de la cinta sale del frame de 1920 por la derecha (x 1964). En pantallas más anchas el contenido queda centrado
       y ese extremo se veía terminar dentro de la pantalla: se prolonga 1200 px en su misma dirección para que siempre salga por el borde.
       En 1920, tablet y celular la prolongación queda fuera de la pantalla */
    { const a = base[base.length - 2], b = base[base.length - 1], dl = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ux = (b[0] - a[0]) / dl, uy = (b[1] - a[1]) / dl;
      for (let j = 1; j <= 1200 / PASO; j++) base.push([b[0] + ux * PASO * j, b[1] + uy * PASO * j]); }
    // Anillo (149:8269): círculo de radio 178,9 con centro en (9,5; 984,5), sellos de 103 px. Girado 45°: empieza arriba a la izquierda
    const ANILLO = { cx: 9.5, cy: 984.5, r: 178.9, d: 103.16, inicio: -3 * Math.PI / 4 };
    const nAnillo = Math.round(2 * Math.PI * ANILLO.r / PASO);
    /* Entrada: la cinta se arrastra como una serpiente. Conserva su largo y se desliza por un camino que empieza
       fuera de la pantalla, por arriba (la cinta nace en y −51 del diseño), y sigue por su recorrido final.
       El cuerpo sigue a la punta por el mismo trazo, sin moverse de costado, y frena al quedar en su lugar.
       Cada 10 s sale por el mismo camino y vuelve a entrar. */
    const N = base.length;
    const t0x = base[1][0] - base[0][0], t0y = base[1][1] - base[0][1], tn = Math.hypot(t0x, t0y);
    const tf = [t0x / tn, t0y / tn];                         // hacia dónde arranca la cinta
    const S = [base[0][0] - 700, base[0][1] - 1300];         // fuera de pantalla, arriba a la izquierda del inicio
    const curva = densa([[S, [S[0], S[1] + 700], [base[0][0] - tf[0] * 500, base[0][1] - tf[1] * 500], base[0]]]);
    const largoCurva = cadaPaso(curva, PASO).length;
    const subida = [[S[0], S[1] - Math.max(0, N - largoCurva + 20) * PASO], S];   // tramo recto más arriba, para que quepa la cinta entera
    const entrada = cadaPaso(subida.concat(curva.slice(1)), PASO);
    const fin = entrada[entrada.length - 1];
    if (Math.hypot(fin[0] - base[0][0], fin[1] - base[0][1]) > .5) entrada.push(base[0]);   // termina justo donde empieza la cinta
    else entrada[entrada.length - 1] = base[0];
    const camino = entrada.concat(base.slice(1));
    const NL = camino.length - N;                            // cuánto avanza la punta durante la entrada
    const normal = camino.map((_, i) => {
      const a = camino[Math.max(0, i - 2)], b = camino[Math.min(camino.length - 1, i + 2)];
      const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1;
      return [-dy / n, dx / n];
    });
    const ARRASTRE = 3600;                                  // duración de la entrada y de la salida (ms)
    const QUIETO = 10000, FUERA = 300;                       // cuánto queda en su lugar y cuánto fuera de pantalla antes de volver
    const CICLO = ARRASTRE + QUIETO + ARRASTRE + FUERA;
    // Avance de la cinta en su recorrido: 0 = fuera de pantalla (arriba), 1 = en su lugar.
    // pv = desde qué avance se empieza a ver (lo mide medir()): entrada y salida usan solo el tramo visible,
    // así no hay segundos de pantalla vacía. Entra frenando al acomodarse; sale por el mismo camino, acelerando; repite.
    const avance = (T, pv) => {
      const t = T % CICLO;
      if (t < ARRASTRE) return pv + (1 - pv) * (1 - Math.pow(1 - t / ARRASTRE, 2));
      if (t < ARRASTRE + QUIETO) return 1;
      if (t < 2 * ARRASTRE + QUIETO) { const x = (t - ARRASTRE - QUIETO) / ARRASTRE; return pv + (1 - pv) * (1 - x * x); }
      return 0;
    };
    // Punto j (con decimales) del camino, desplazado o px de costado
    const enCamino = (j, o) => {
      const a = Math.min(Math.floor(j), camino.length - 1), b = Math.min(a + 1, camino.length - 1), f = j - a;
      const x = camino[a][0] + (camino[b][0] - camino[a][0]) * f, y = camino[a][1] + (camino[b][1] - camino[a][1]) * f;
      return [x + o * normal[a][0], y + o * normal[a][1]];
    };

    /* Fondo (30-11): tres manchas moradas (302:306, 302:308, 302:322) #4A1A94 al 50 % (antes #5B21B6 al 75 %; cambios del usuario el 02-12), con desenfoque de capa de 292 y grano fino.
       Posición en px del frame: x, y, ancho, alto, y a qué borde del contenido se anclan (i = izquierdo, d = derecho) */
    const MANCHAS = [[-453, -575, 1051, 894, 'i'], [403, 176, 408, 413, 'i'], [1467, 694, 551, 634, 'd']];
    // Desenfoque de las manchas: un tercio del radio de Figma (ajustado contra el render de Figma: con la mitad quedaban muy tenues).
    // La cinta y el anillo se ven nítidos y con grano en el render de Figma (el desenfoque de capa de 25 apenas suaviza el borde):
    // se dibujan a resolución completa (sin filtro: aplicado a cada círculo sería muy pesado) y con el grano encima
    const BLUR_MANCHA = 292 / 3;
    /* (01-12) Tablet, 560 a 899 (Figma «Inicio · Tablet 768», 369:535): la cinta es la misma, girada 135° y sin escalar
       (Frame 41 en 714,7; 1601,4 del frame de 768), que cruza del hero a Servicios; sin anillo; dos manchas a la izquierda.
       Las medidas son del frame de 768 y se escalan con el ancho */
    const enTablet = matchMedia('(min-width: 560px) and (max-width: 1023px)');
    const AT = .70711, TAB = { tx: 714.69409, ty: 1601.38538, dx: 786.91937, dy: -275.26917 };   // dx, dy: Frame 41 en el hero de escritorio
    const aTablet = ([x, y], k) => { const u = x - TAB.dx, v = y - TAB.dy; return [k * (-AT * u + AT * v + TAB.tx), k * (-AT * u - AT * v + TAB.ty)]; };
    const MANCHAS_T = [[71, 114, 261, 264], [-477, 287, 673, 572]];   // x, y, ancho, alto en el frame de 768 (Group 1, 371:2034)
    /* (01-12) Celular, menos de 560 (Figma «Inicio · Móvil 425», 379:8): la cinta girada 23,4° y al 48,9 % (ajuste exacto de los
       601 círculos del blend contra los del hero de escritorio), círculos al 53 %; sin anillo; dos manchas a la izquierda */
    const enCelularC = matchMedia('(max-width: 559px)');
    const MOV = { a: .448981, b: .194456, tx: -159.128, ty: -169.168, esc: .48928, sello: 77 / 145 };
    const aCelular = ([x, y], k) => [k * (MOV.a * x - MOV.b * y + MOV.tx), k * (MOV.b * x + MOV.a * y + MOV.ty)];
    const MANCHAS_M = [[44, 223, 260, 263], [-501, 395, 669, 568]];   // en el frame de 425 (Group 1, 381:4024)

    const ctx = lienzo.getContext('2d');
    const lienzoBajo = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
    const [capa, cctx] = lienzoBajo();   // la cinta o el anillo, a resolución completa, con su grano
    /* Desenfoque PROGRESIVO (Frame 41 y 42 de Figma): 0 en un punto y 25 en otro, en línea recta entre ambos.
       Se mezclan la versión nítida y una desenfocada con un degradado: nítida al inicio, desenfocada al final.
       Puntos en px del frame (calculados de los offsets de Figma):
       · cinta: nítida en (1094, 736), desenfoque 25 en (1920, 0): se desenfoca hacia arriba a la derecha
       · anillo: nítido en (9,5; 754), desenfoque 25 en (9,5; 1310): se desenfoca hacia abajo */
    const PROGRESIVO = { cinta: [[1094, 736], [1920, 0]], anillo: [[9.5, 754], [9.5, 1310]] };
    // Desenfoque máximo: el radio completo de Figma (25). Comparado con la captura de Frame 41: con la mitad casi no se notaba
    const BLUR_CINTA = 25;
    // Tres niveles mezclados: nítido (0), medio (12) y máximo (25). Con solo nítido + máximo, a mitad de camino
    // se vería una imagen doble en lugar de un desenfoque intermedio
    const [baja, bjctx] = lienzoBajo();  // nivel medio, a 1/4 (el desenfoque esconde la baja resolución)
    const [baja2, bj2ctx] = lienzoBajo(); // nivel máximo, a 1/4
    const [mix, mxctx] = lienzoBajo();   // a 1/4: suma de los dos niveles desenfocados, cada uno con su máscara
    const [mix2, mx2ctx] = lienzoBajo(); // a 1/4: nivel máximo con su máscara, antes de sumarlo
    const [nit, nctx] = lienzoBajo();    // resolución completa: nítido con su máscara + lo desenfocado ampliado
    // Manchas con su grano, en su propio lienzo debajo de la cinta: se rehacen 10 veces por segundo (se mueven muy despacio)
    const fondo = capaDebajo(lienzo), fctx = fondo.getContext('2d');
    // (01-12) El anillo, en su propio lienzo entre las manchas y la cinta: gira y respira tan despacio que basta rehacerlo
    // 10 veces por segundo (30 mientras se dibuja al cargar)
    const lzAnillo = capaDebajo(lienzo), actx = lzAnillo.getContext('2d');
    let cajasCtx = [], cajaCapa = null, cajaAnillo = null;   // lo pintado en el cuadro anterior (cinta, capa y anillo)
    const conFiltro = 'filter' in cctx;
    const K = 1 / 4;                       // resolución del lienzo de las manchas (se desenfocan igual)
    let granoCinta = null;
    const sp1 = sello(128, '#5b21b6', '#280f50', 8.42), sp2 = sello(128, '#5b21b6', '#280f50', 0);   // 128 px: el borde no se ablanda al ampliar
    let g = null, t0 = 0;

    // Grano fino (NOISE de las manchas: monótono, tamaño 0,5, negro 25 %)
    function granoFino(c2) {
      const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n;
      const cx = cv.getContext('2d'), d = cx.createImageData(n, n);
      for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.random() * 64;
      cx.putImageData(d, 0, 0);
      return c2.createPattern(cv, 'repeat');
    }
    /* Manchas vivas: cada una deriva despacio (unos 110 px), cambia de proporción (±14 %) y de giro, y dentro de ella orbita
       una forma más chica, así el contorno se deforma de manera orgánica. Ciclos de 8 a 16 s.
       Se pintan en cada cuadro en un lienzo diminuto (1/8) que se desenfoca y se amplía: cuesta poco */
    const [mlz, mctx] = lienzoBajo();
    const KM = conFiltro ? 1 / 8 : 1 / 32;   // sin filtro, el desenfoque sale de ampliar un lienzo aún más chico
    const ONDAS = MANCHAS.map((_, i) => ({ f: 1 + i * .37, p: i * 2.1 }));   // cada mancha con su propio ritmo
    function pintarManchas(T) {
      const { manchas } = g, s = g.sm;   // escala de las manchas (en celular no es la de la cinta)
      mctx.setTransform(1, 0, 0, 1, 0, 0); mctx.clearRect(0, 0, mlz.width, mlz.height);
      mctx.setTransform(KM, 0, 0, KM, 0, 0); mctx.fillStyle = '#4a1a94';   // 02-12: color nuevo del usuario en Figma (302:306, 302:308, 302:322)
      manchas.forEach(([X, Y, rx, ry], i) => {
        const { f, p } = ONDAS[i], t = T * .001;
        const sn = (w, fase) => Math.sin(t * w * f + p + fase);
        const cx = X + 110 * s * sn(.42, 0), cy = Y + 80 * s * sn(.34, 1.3);
        const ex = rx * (1 + .14 * sn(.46, 2.2)), ey = ry * (1 + .14 * sn(.38, .4)), giro = .3 * sn(.26, 3.1);
        mctx.beginPath(); mctx.ellipse(cx, cy, ex, ey, giro, 0, Math.PI * 2); mctx.fill();
        // forma interior que orbita y empuja el borde
        const ox = cx + rx * .5 * sn(.58, .7), oy = cy + ry * .5 * sn(.5, 2.6);
        mctx.beginPath(); mctx.ellipse(ox, oy, rx * .62, ry * .55, -giro, 0, Math.PI * 2); mctx.fill();
      });
    }

    // Medidas: todo se ancla al título del hero y a los bordes del contenido (frame 135:2430, 1920 de ancho)
    function medir() {
      // (02-12) Con la ruleta de Servicios la portada mide varias pantallas: los lienzos llegan hasta donde llegan la cinta y las
      // manchas (dos veces el alto del hero), no más, para no redibujar píxeles vacíos
      const conRuleta = !!document.querySelector('.sol--dial'), altoHero = portada.querySelector('.hero').offsetHeight;
      const W = portada.clientWidth, H = conRuleta ? Math.min(portada.clientHeight, Math.round(altoHero * 2.2)) : portada.clientHeight, o = portada.getBoundingClientRect();
      portada.querySelectorAll('.cinta').forEach(cv => { cv.style.height = conRuleta ? H + 'px' : ''; });
      const rel = sel => { const r = portada.querySelector(sel).getBoundingClientRect(), z = Z(); return { l: (r.left - o.left) / z, r: (r.right - o.left) / z, t: (r.top - o.top) / z }; };
      const wrap = rel('.hero .wrap'), h1 = rel('#t-hero');
      const tab = enTablet.matches, kT = W / 768, cel = enCelularC.matches, kM = W / 425;
      // s: escala de la cinta (desenfoque y márgenes); sd: escala del diámetro de los círculos
      const s = tab ? kT : cel ? kM * MOV.esc : Math.min(1, Math.max((wrap.r - wrap.l) / 1440, .55));
      const sd = cel ? kM * MOV.sello : s;
      const oy = h1.t - 362 * s;               // dónde empieza el frame de Figma (el título está en y 362)
      const xi = wrap.l - 240 * s, xd = wrap.r - 1680 * s;   // x 0 del frame, anclado al borde izquierdo o al derecho del contenido
      // De px del hero de escritorio a px del lienzo
      const mapa = tab ? q => aTablet(q, kT) : cel ? q => aCelular(q, kM) : ([x, y]) => [xd + x * s, oy + y * s];
      // Desde qué avance asoma la cinta: el primer punto del cuerpo que entra en el lienzo (con 2 % de margen)
      let pv = 0;
      for (let k = 0; k <= NL; k += 4) {
        let ve = false;
        for (let i = N - 1; i >= 0; i -= 6) { const [X, Y] = mapa(enCamino(i + k, 0)); if (Y > -70 * s && Y < H + 70 * s && X > -70 * s && X < W + 70 * s) { ve = true; break; } }
        if (ve) { pv = Math.max(0, k / NL - .02); break; }
      }
      const manchas = tab || cel ? (tab ? MANCHAS_T : MANCHAS_M).map(([x, y, w, h]) => { const k = tab ? kT : kM; return [(x + w / 2) * k, (y + h / 2) * k, w / 2 * k, h / 2 * k]; })
        : MANCHAS.map(([x, y, w, h, lado]) => [(lado === 'd' ? xd : xi) + (x + w / 2) * s, oy + (y + h / 2) * s, w / 2 * s, h / 2 * s]);
      const pt = ([x, y], x0) => [x0 + x * s, oy + y * s];
      g = { W, H, pv, s, sd, sm: cel ? kM : s, manchas, mapa, sinAnillo: tab || cel, fondoT: -1e9, granoF: granoFino(fctx), cinta: { ox: xd, oy }, anillo: { ox: xi, oy },
        prog: { cinta: PROGRESIVO.cinta.map(mapa), anillo: PROGRESIVO.anillo.map(q => pt(q, xi)) } };
      lienzo.width = W; lienzo.height = H; lzAnillo.width = W; lzAnillo.height = H; cajasCtx = []; cajaCapa = null; cajaAnillo = null; g.anilloT = -1e9;
      capa.width = W; capa.height = H; nit.width = W; nit.height = H;
      mix.width = mix2.width = Math.ceil(W / 4); mix.height = mix2.height = Math.ceil(H / 4); fondo.width = W; fondo.height = H;
      baja.width = baja2.width = Math.ceil(W / 4); baja.height = baja2.height = Math.ceil(H / 4);
      if (conFiltro) { bjctx.filter = 'blur(' + (BLUR_CINTA / 2 * s / 4).toFixed(1) + 'px)'; bj2ctx.filter = 'blur(' + (BLUR_CINTA * s / 4).toFixed(1) + 'px)'; }
      mlz.width = Math.ceil(W * KM); mlz.height = Math.ceil(H * KM);
      if (conFiltro) mctx.filter = 'blur(' + (BLUR_MANCHA * g.sm * KM).toFixed(1) + 'px)';
      granoCinta = grano(cctx);   // mismo grano que las manchas
    }

    // Rectángulo (en px del lienzo, múltiplos de 4) que cubre unos puntos con círculos de diámetro d, más el margen del desenfoque
    function caja(pts, n, d) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < n; i++) { const [x, y] = pts[i]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
      const m = d / 2 + BLUR_CINTA * g.s * 3 + 8;
      x0 = Math.max(0, Math.floor((x0 - m) / 4) * 4); y0 = Math.max(0, Math.floor((y0 - m) / 4) * 4);
      x1 = Math.min(g.W, Math.ceil((x1 + m) / 4) * 4); y1 = Math.min(g.H, Math.ceil((y1 + m) / 4) * 4);
      return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
    }
    // Pinta en el lienzo principal lo que hay en «capa» con desenfoque progresivo de A (nítido) a B (máximo).
    // Todo el trabajo se limita al rectángulo r del elemento: así cuesta poco aunque el lienzo sea grande
    function progresivo([A, B], r, destino = ctx) {
      if (!r) return;
      const [x, y, w, h] = r, q = [x / 4, y / 4, w / 4, h / 4], p = [q[0] - 8, q[1] - 8, q[2] + 16, q[3] + 16];
      // máscara lineal de A a B con pesos en 0, ½ y 1 (los tres niveles suman 1 en todo punto); k = escala del lienzo
      const masc = (c, pesos, k) => { const gr = c.createLinearGradient(A[0] * k, A[1] * k, B[0] * k, B[1] * k); pesos.forEach((v, i) => gr.addColorStop(i / 2, 'rgb(0 0 0 / ' + v + ')')); return gr; };
      // 1. A 1/4: niveles medio y máximo, cada uno con su máscara, sumados (todo barato: 1/16 de los píxeles)
      for (const c of [bjctx, bj2ctx]) { c.clearRect(...p); c.drawImage(capa, x, y, w, h, ...q); }
      mxctx.globalCompositeOperation = 'source-over'; mxctx.clearRect(...p); mxctx.drawImage(baja, ...p, ...p);
      mxctx.globalCompositeOperation = 'destination-in'; mxctx.fillStyle = masc(mxctx, [0, 1, 0], .25); mxctx.fillRect(...p);
      mx2ctx.globalCompositeOperation = 'source-over'; mx2ctx.clearRect(...p); mx2ctx.drawImage(baja2, ...p, ...p);
      mx2ctx.globalCompositeOperation = 'destination-in'; mx2ctx.fillStyle = masc(mx2ctx, [0, 0, 1], .25); mx2ctx.fillRect(...p);
      mxctx.globalCompositeOperation = 'lighter'; mxctx.drawImage(mix2, ...p, ...p);
      // 2. A resolución completa: nítido con su máscara + lo desenfocado ampliado (suma exacta) y al lienzo principal
      nctx.globalCompositeOperation = 'source-over'; nctx.clearRect(x, y, w, h); nctx.drawImage(capa, x, y, w, h, x, y, w, h);
      nctx.globalCompositeOperation = 'destination-in'; nctx.fillStyle = masc(nctx, [1, 0, 0], 1); nctx.fillRect(x, y, w, h);
      nctx.globalCompositeOperation = 'lighter'; nctx.imageSmoothingQuality = 'high'; nctx.drawImage(mix, ...q, x, y, w, h);
      destino.drawImage(nit, x, y, w, h, x, y, w, h);
    }

    const limpiar = () => { cctx.setTransform(1, 0, 0, 1, 0, 0); cctx.globalCompositeOperation = 'source-over'; if (cajaCapa) cctx.clearRect(...cajaCapa); cajaCapa = null; };
    const granear = r => { if (!r) return; cctx.globalCompositeOperation = 'source-atop'; cctx.fillStyle = granoCinta; cctx.fillRect(...r); };
    // 1. Manchas (al 50 % desde el 02-12, antes 75 %, con su grano fino): 10 veces por segundo, en un cuadro libre
    function manchas(T) {
      const { W, H } = g;
      g.fondoT = T;
      pintarManchas(T);
      fctx.globalCompositeOperation = 'source-over'; fctx.clearRect(0, 0, W, H);
      fctx.globalAlpha = .5; fctx.imageSmoothingQuality = 'high'; fctx.drawImage(mlz, 0, 0, W, H); fctx.globalAlpha = 1;
      fctx.globalCompositeOperation = 'source-atop'; fctx.fillStyle = g.granoF; fctx.fillRect(0, 0, W, H);
    }
    // Cuadros libres: un solo trabajo por cuadro (primero las manchas, si les toca; si no, el anillo)
    function entre(t) {
      if (!g || !t0) return;
      const T = t - t0;
      if (T - g.fondoT >= 100) manchas(T);
      else if (!g.sinAnillo && T - g.anilloT >= (T - 400 < 2100 ? CINTA_MS : 100)) anillo(T);   // mientras se dibuja, al ritmo de la cinta
    }
    function cuadro(t) {
      if (!g) return;
      if (!t0) t0 = t;
      const T = reduce ? 0 : t - t0;
      const { s } = g;
      if (reduce) manchas(T);
      // Solo se borra lo que se pintó en el cuadro anterior (antes se borraba y copiaba el lienzo entero en cada cuadro)
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over';
      // 2. Cinta a resolución completa, con ondulación lenta, grano y desenfoque progresivo
      const am = reduce ? 0 : 24, ph = T * .00031, ph2 = T * .00023;
      const c = g.cinta, p = reduce ? 1 : avance(T, g.pv), moviendo = p < 1;
      const k = p * NL;
      limpiarCajas(ctx, cajasCtx); limpiar();
      const pts = [];
      for (let i = 0; i < N; i++) {
        // cada punto avanza por el mismo trazo: el cuerpo sigue a la punta, sin moverse de costado
        const [x, y] = moviendo ? enCamino(i + k, 0) : base[i];
        pts.push(g.mapa([x + am * Math.sin(y * .0042 + ph), y + am * Math.sin(x * .0037 + ph2 + 1.7)]));
      }
      sellar(cctx, sp1, pts, N, 128 * g.sd);
      const rc = caja(pts, N, 128 * g.sd);
      cajaCapa = rc; granear(rc); progresivo(g.prog.cinta, rc);
      cajasCtx = [rc];
      if (reduce && !g.sinAnillo) anillo(T);
    }
    // 3. Anillo: se dibuja 400 ms después, gira y respira apenas; grano y desenfoque progresivo. En su propio lienzo,
    // en cuadros libres: 10 por segundo una vez completo
    function anillo(T) {
      const { s } = g;
      g.anilloT = T;
      limpiar();
      if (cajaAnillo) actx.clearRect(...cajaAnillo);
      const a = g.anillo, giro = T * .00004, rr = ANILLO.r * (1 + .02 * Math.sin(T * .0005)), ap = [], TA = T - 400, DA = 2000;
      for (let i = 0; i < nAnillo; i++) {
        const th = ANILLO.inicio + giro + i / nAnillo * Math.PI * 2;
        ap.push([a.ox + (ANILLO.cx + rr * Math.cos(th)) * s, a.oy + (ANILLO.cy + rr * Math.sin(th)) * s]);
      }
      const nA = reduce ? ap.length : Math.floor(ap.length * suave(TA / DA));
      sellar(cctx, sp2, ap, nA, ANILLO.d * s);
      // Cierre parejo: donde el anillo termina, los últimos círculos tapan a los primeros y queda una marca.
      // Se redibuja solo esa zona (un sector de ±0,6 rad) con la secuencia empezando del lado opuesto: ahí queda continua
      if (nA >= ap.length) {
        const cx = a.ox + ANILLO.cx * s, cy = a.oy + ANILLO.cy * s, th0 = ANILLO.inicio + giro, R = (rr + ANILLO.d) * s;
        const L = ap.length, mitad = L >> 1, m = Math.ceil(.9 / (Math.PI * 2) * L);
        const giroSec = []; for (let j = mitad - m; j <= mitad + m; j++) giroSec.push(ap[(j + mitad) % L]);   // empieza en el lado opuesto
        cctx.save(); cctx.beginPath(); cctx.moveTo(cx, cy); cctx.arc(cx, cy, R, th0 - .6, th0 + .6); cctx.closePath(); cctx.clip();
        sellar(cctx, sp2, giroSec, giroSec.length, ANILLO.d * s);
        cctx.restore();
      }
      const ra = caja(ap, nA, ANILLO.d * s);
      cajaCapa = ra; cajaAnillo = ra; granear(ra); progresivo(g.prog.anillo, ra, actx);
    }

    const rehacer = () => { medir(); if (reduce) cuadro(1); };
    new ResizeObserver(rehacer).observe(portada);
    enTablet.addEventListener('change', rehacer); enCelularC.addEventListener('change', rehacer);
    if (document.fonts) document.fonts.ready.then(rehacer);
    if (!reduce) bucle(portada, cuadro, CINTA_MS, entre);
  }

  /* =========================================================
     NOSOTROS (Figma 306:370, 01-12): dos manchas lilas #F5F1FD al 75 % a la izquierda (358:85 arriba, 358:84 abajo),
     con desenfoque de capa de 292 y grano fino. Se mueven igual que las del hero: derivan unos 110 px,
     cambian de proporción y giro, y una forma interior deforma el contorno. Se rehacen 10 veces por segundo
     ========================================================= */
  const pinN = document.querySelector('.nos__pin');
  const lzN = document.querySelector('[data-manchas-nos]');
  if (pinN && lzN) {
    // x, y, ancho, alto (caja visible, px del frame de 1920) y opacidad
    const MANCHAS_N = [[-412, 2, 598, 627, .75], [-102, 522, 430, 505, .75]];
    const cxN = lzN.getContext('2d');
    const mzN = document.createElement('canvas'), mzcN = mzN.getContext('2d');
    const KMN = 'filter' in mzcN ? 1 / 8 : 1 / 32;
    const granoN = (() => { const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), d = x.createImageData(n, n); for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.random() * 64; x.putImageData(d, 0, 0); return cxN.createPattern(cv, 'repeat'); })();
    let gN = null, t0N = 0, ultN = -1e9;
    function medirN() {
      const W = pinN.clientWidth, H = pinN.clientHeight, o = pinN.getBoundingClientRect();
      const w = pinN.querySelector('.wrap').getBoundingClientRect(), hd = pinN.querySelector('.nos__head').getBoundingClientRect();
      const s = Math.min(1, Math.max(w.width / Z() / 1440, .55));
      const xi = (w.left - o.left) / Z() - 240 * s, oy = (hd.top - o.top) / Z() - 130 * s;   // el encabezado está en y 130 del frame
      gN = { W, H, s, manchas: MANCHAS_N.map(([x, y, mw, mh, op]) => [xi + (x + mw / 2) * s, oy + (y + mh / 2) * s, mw / 2 * s, mh / 2 * s, op]) };
      lzN.width = W; lzN.height = H;
      mzN.width = Math.ceil(W * KMN); mzN.height = Math.ceil(H * KMN);
      if (KMN === 1 / 8) mzcN.filter = 'blur(' + (292 / 3 * s * KMN).toFixed(1) + 'px)';
      ultN = -1e9;
    }
    function cuadroN(t) {
      if (!gN) return;
      if (!t0N) t0N = t;
      const T = reduce ? 0 : t - t0N;
      if (T - ultN < 100) return;
      ultN = T;
      const { W, H, s } = gN, tt = T * .001;
      mzcN.setTransform(1, 0, 0, 1, 0, 0); mzcN.clearRect(0, 0, mzN.width, mzN.height); mzcN.setTransform(KMN, 0, 0, KMN, 0, 0); mzcN.fillStyle = '#f5f1fd';
      gN.manchas.forEach(([X, Y, rx, ry, op], i) => {
        const f = 1 + i * .37, p = i * 2.1, sn = (w, fa) => Math.sin(tt * w * f + p + fa);
        const cx = X + 110 * s * sn(.42, 0), cy = Y + 80 * s * sn(.34, 1.3), giro = .3 * sn(.26, 3.1);
        mzcN.globalAlpha = op;
        mzcN.beginPath(); mzcN.ellipse(cx, cy, rx * (1 + .14 * sn(.46, 2.2)), ry * (1 + .14 * sn(.38, .4)), giro, 0, Math.PI * 2); mzcN.fill();
        mzcN.beginPath(); mzcN.ellipse(cx + rx * .5 * sn(.58, .7), cy + ry * .5 * sn(.5, 2.6), rx * .62, ry * .55, -giro, 0, Math.PI * 2); mzcN.fill();
      });
      mzcN.globalAlpha = 1;
      cxN.globalCompositeOperation = 'source-over'; cxN.clearRect(0, 0, W, H);
      cxN.imageSmoothingQuality = 'high'; cxN.drawImage(mzN, 0, 0, W, H);
      cxN.globalCompositeOperation = 'source-atop'; cxN.fillStyle = granoN; cxN.fillRect(0, 0, W, H);
    }
    const rehacerN = () => { medirN(); cuadroN(performance.now()); };
    new ResizeObserver(rehacerN).observe(pinN);
    if (document.fonts) document.fonts.ready.then(rehacerN);
    if (!reduce) bucle(pinN, cuadroN);
  }

  /* =========================================================
     CONTACTO (Figma 135:2529): fondo morado con tres manchas lilas muy desenfocadas y la cinta clara abajo a la izquierda.
     La cinta usa los centros exactos de los círculos del blend 327:632 (está girada y reflejada respecto de la del hero),
     círculos con degradado de #1F0B3F (derecha) a #F5F1FD (izquierda), grano y desenfoque progresivo:
     nítida en (546, 781) y 25 en (−211, 1218). Entra arrastrándose, queda, sale y vuelve, con el mismo ciclo y la misma ondulación que la del hero (sin reiniciarse en cada visita); las manchas derivan. Solo corre con la sección en pantalla
     ========================================================= */
  const secC = document.querySelector('.contacto');
  const lzC = document.querySelector('[data-cinta-contacto]');
  if (secC && lzC) {
    const crudo = '718.7,1283;719,1270.5;719.2,1258.2;719.2,1245.8;719.1,1233.4;718.9,1221;718.6,1208.6;718.2,1196.3;717.6,1183.9;716.8,1171.6;715.9,1159.2;714.8,1146.9;713.6,1134.6;712.2,1122.3;710.6,1110;708.8,1097.7;706.8,1085.5;704.5,1073.4;702.1,1061.2;699.3,1049.2;696.4,1037.1;693.1,1025.2;689.5,1013.4;685.6,1001.6;681.4,990;676.8,978.5;671.8,967.1;666.5,956;660.6,945.1;654.3,934.4;647.6,924.1;640.3,914.1;632.4,904.5;624.1,895.4;615.2,886.8;605.7,878.7;595.8,871.4;585.3,864.8;574.4,858.9;563.2,853.8;551.5,849.5;539.7,846;527.6,843.3;515.4,841.4;503,840.2;490.7,839.7;478.3,839.8;466,840.5;454.4,841.7;442.1,843;429.8,844.2;417.4,845.3;405.1,846.3;392.8,847.3;380.4,848.1;368.1,848.9;355.7,849.6;343.3,850.2;331,850.6;318.6,851;306.2,851.2;293.8,851.4;281.5,851.3;269.1,851.2;256.7,850.9;244.4,850.5;232,849.9;219.6,849.2;207.3,848.3;195,847.2;182.7,845.9;170.4,844.4;158.1,842.7;145.9,840.7;133.7,838.5;121.6,836.1;109.5,833.4;97.5,830.4;85.6,827;73.8,823.4;62.1,819.3;50.6,814.9;39.2,810.1;28,804.9;17,799.2;6.2,793.1;-4.2,786.4;-14.3,779.3;-24,771.6;-33.3,763.5;-42.1,754.8;-50.4,745.7;-58.2,736.1;-65.5,726.1;-72.2,715.7;-78.5,705;-84.3,694.2;-90.1,682.3;-95.5,670.9;-99.5,659.2;-102.7,647.2;-105.3,635.1;-107.2,622.9;-108.2,610.6;-108.4,598.2;-107.6,585.8;-105.9,573.6;-102.9,561.5;-98.8,549.9;-93.5,538.7;-86.9,528.2;-79.2,518.5;-70.4,509.8;-60.7,502.1;-50.3,495.5;-39.4,489.8;-28,485;-16.2,481.1;-4.3,477.9;7.8,475.5;20,473.6;32.3,472.3;44.7,471.5;57,471.1;69.4,471.2;81.8,471.6;94.1,472.3;106.4,473.3;118.8,474.6;131,476.1;143.4,477.9;155.8,479.9;167.9,482.1;180.1,484.6;192.1,487.3;204.1,490.3;216.1,493.6;227.9,497.2;239.6,501.2;251.3,505.4;262.8,509.9;274.2,514.8;285.4,520;296.5,525.5;307.3,531.5;318,537.7;328.5,544.3;338.7,551.3;348.6,558.7;358.3,566.4;367.7,574.5;376.7,583;385.4,591.8;393.7,601;401.6,610.5;409.1,620.3;416.2,630.5;422.8,640.9;428.9,651.7;434.6,662.7;439.7,674;444.4,685.4;448.5,697.1;452.1,709;455.2,721;457.7,733.1;459.7,745.3;461.2,757.6;462.2,769.9;462.7,782.3;462.6,794.7;462.1,807;461.1,819.4;459.6,831.7;457.6,843.9;455.2,856;452.4,868.1;449.1,880;445.5,891.8;441.4,903.5;437,915.1;432.2,926.4;426.9,937.7;421.3,948.7;415.2,959.5;408.8,970.1;402,980.4;394.8,990.5;387.3,1000.3;379.4,1009.8;371.2,1019.1;362.6,1028.1;353.8,1036.7;344.6,1045;335.1,1053;325.4,1060.6;315.4,1067.9;305.1,1074.8;294.6,1081.3;283.8,1087.4;272.8,1093.1;261.6,1098.3;250.1,1103.1;238.5,1107.4;226.8,1111.2;214.9,1114.6;202.8,1117.4;190.6,1119.7;178.4,1121.5;166.1,1122.7;153.7,1123.4;141.3,1123.6;129,1123.1;116.6,1122.1;104.3,1120.6;92.1,1118.5;80.1,1115.9;68.1,1112.7;56.3,1109;44.6,1104.8;33.2,1100.1;21.9,1094.9;10.9,1089.3;0.1,1083.2;-10.4,1076.8;-20.8,1069.9;-30.8,1062.7;-40.6,1055.2;-50.2,1047.3;-59.5,1039.2;-68.5,1030.7;-77.3,1022;-85.8,1013;-94.1,1003.8;-102.2,994.4;-110,984.8;-117.6,975;-124.9,965.1;-132,954.9;-138.9,944.6;-145.3,934.8;-151.9,924.3;-158.3,913.8;-164.7,903.1;-170.9,892.4;-177,881.6;-182.9,870.8;-188.7,859.9;-194.4,848.9;-200,837.8;-205.4,826.7;-210.7,815.5;-215.8,804.2;-220.8,792.9;-225.7,781.5;-230.4,770.1;-235,758.6;-239.4,747;-243.7,735.4;-247.9,723.7;-251.9,712;-255.7,700.3;-259.4,688.4;-263,676.6;-266.4,664.7;-269.7,652.8;-272.8,640.8;-275.8,628.8;-278.6,616.7;-281.3,604.6;-283.8,592.5;-286.2,580.4;-288.4,568.2;-290.4,556;-292.3,543.7;-294.1,531.5;-295.7,519.2;-297.1,506.9;-298.4,494.6;-299.5,482.3;-300.5,469.9;-301.2,457.6;-301.9,445.2;-302.3,432.8;-302.6,420.5;-302.8,408.1;-302.7,395.7;-302.5,383.3;-302.1,371;-301.5,358.6;-300.8,346.3;-299.8,333.9;-298.6,321.6;-297.3,309.3;-295.7,297;-293.9,284.8;-291.8,272.6;-289.5,260.5;-286.9,248.4;-283.8,235.9;-280.4,223.7'.split(';').map(p => p.split(',').map(Number));
    // Círculos cada 2 px (no 5): con un degradado tan contrastado (casi negro a casi blanco), a 5 px el borde de cada círculo
    // se marca sobre el anterior y se forma un patrón de líneas concéntricas
    const PASO_C = 2;
    /* (01-12) El extremo de la cinta (y 1283 del frame) se prolonga 800 px hacia abajo en su misma dirección: en tablet, celular y
       tablet horizontal terminaba por encima del pie y quedaba colgando; así siempre pasa por detrás del pie */
    crudo.unshift([crudo[0][0] + (crudo[0][0] - crudo[1][0]) / (crudo[0][1] - crudo[1][1]) * 800, crudo[0][1] + 800]);
    const camC = cadaPaso(crudo, PASO_C), NC = camC.length;
    /* Entrada como en el hero: la cinta se arrastra por su propio trazo. Nace fuera de la sección, por abajo (y 1283),
       así que el camino de entrada sigue esa misma dirección hacia abajo, con largo suficiente para esconder la cinta entera */
    const dx0 = camC[0][0] - camC[1][0], dy0 = camC[0][1] - camC[1][1], dl0 = Math.hypot(dx0, dy0) || 1;
    const entradaC = []; for (let j = NC; j >= 1; j--) entradaC.push([camC[0][0] + dx0 / dl0 * PASO_C * j, camC[0][1] + dy0 / dl0 * PASO_C * j]);
    const caminoC = entradaC.concat(camC), NLC = entradaC.length;
    const enCaminoC = j => { const a = Math.min(Math.floor(j), caminoC.length - 1), b = Math.min(a + 1, caminoC.length - 1), t = j - a; return [caminoC[a][0] + (caminoC[b][0] - caminoC[a][0]) * t, caminoC[a][1] + (caminoC[b][1] - caminoC[a][1]) * t]; };
    // Mismo ciclo que el hero: entra 3,6 s, queda 10 s, sale por el mismo camino 3,6 s, 0,3 s fuera y vuelve
    const ARR_C = 3600, QUIETO_C = 10000, FUERA_C = 300, CICLO_C = ARR_C * 2 + QUIETO_C + FUERA_C;
    const avanceC = (T, pv) => {
      const t = T % CICLO_C;
      if (t < ARR_C) return pv + (1 - pv) * (1 - Math.pow(1 - t / ARR_C, 2));
      if (t < ARR_C + QUIETO_C) return 1;
      if (t < 2 * ARR_C + QUIETO_C) { const x = (t - ARR_C - QUIETO_C) / ARR_C; return pv + (1 - pv) * (1 - x * x); }
      return 0;
    };
    // x, y, ancho, alto (px del frame) y borde del contenido al que se anclan (i = izquierdo, d = derecho)
    const MANCHAS_C = [[-202, 660, 551, 634, 'i'], [1005, 142, 408, 413, 'd'], [1218, -609, 1051, 894, 'd']];
    const PROG_C = [[546, 781], [-211, 1218]], BLUR_C = 25;
    const spC = sello(128, '#1f0b3f', '#f5f1fd', -95.2);
    const lz = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; };
    const cx = lzC.getContext('2d');
    const [capa, cc] = lz(), [baja, bc] = lz(), [baja2, bc2] = lz(), [mix, mc] = lz(), [mix2, mc2] = lz(), [nit, nc] = lz(), [mz, mzc] = lz();
    const fondo = capaDebajo(lzC), fc = fondo.getContext('2d');   // manchas en su propio lienzo, debajo de la cinta
    let cajaC = null, cajaS = null;   // rectángulo de la cinta en el cuadro anterior (en el lienzo visible y en los internos)
    /* (01-12) La cinta (los ~1 750 círculos, el desenfoque progresivo y sus máscaras) se arma en lienzos internos con escala R
       y se pasa al lienzo visible (probamos 2/3 para aliviar la gráfica, pero el borde quedaba dentado). El grano va al final, a resolución
       completa, para que el punto siga midiendo 1 px; ahora queda nítido también sobre la parte desenfocada, como en las manchas */
    const R = 1;   // (01-12) a 2/3 el borde de la cinta se veía dentado al ampliarse: va a resolución completa
    const filtro = 'filter' in cc, KM = filtro ? 1 / 8 : 1 / 32;
    let gC = null, t0C = 0;
    const granoF = c2 => { const n = 128, cv = document.createElement('canvas'); cv.width = cv.height = n; const x = cv.getContext('2d'), d = x.createImageData(n, n); for (let i = 3; i < d.data.length; i += 4) d.data[i] = Math.random() * 64; x.putImageData(d, 0, 0); return c2.createPattern(cv, 'repeat'); };
    function medirC() {
      const W = secC.clientWidth, H = secC.clientHeight, o = secC.getBoundingClientRect();
      const r = sel => { const b = secC.querySelector(sel).getBoundingClientRect(), z = Z(); return { l: (b.left - o.left) / z, r: (b.right - o.left) / z, t: (b.top - o.top) / z }; };
      const wrap = r('.contacto__grid'), form = r('.form');
      const s = Math.min(1, Math.max((wrap.r - wrap.l) / 1440, .55));
      const oy = form.t - 130 * s, xi = wrap.l - 240 * s, xd = wrap.r - 1680 * s;   // el formulario está en y 130 del frame
      const pt = ([x, y], x0) => [x0 + x * s, oy + y * s];
      gC = { W, H, s, oy, xi, xd, fondoT: -1e9, prog: PROG_C.map(q => pt(q, xi)), grano: grano(cx), granoM: granoF(fc),
        manchas: MANCHAS_C.map(([x, y, w, h, lado]) => [(lado === 'd' ? xd : xi) + (x + w / 2) * s, oy + (y + h / 2) * s, w / 2 * s, h / 2 * s]) };
      let pv = 0;
      for (let k = 0; k <= NLC; k += 8) {
        let ve = false;
        for (let i = NC - 1; i >= 0; i -= 10) { const [x, y] = enCaminoC(i + k), X = xi + x * s, Y = oy + y * s; if (Y > -70 * s && Y < H + 70 * s && X > -70 * s && X < W + 70 * s) { ve = true; break; } }
        if (ve) { pv = Math.max(0, k / NLC - .02); break; }
      }
      gC.pv = pv;
      const ws = Math.ceil(W * R), hs = Math.ceil(H * R);
      gC.ws = ws; gC.hs = hs;
      for (const c of [lzC, fondo]) { c.width = W; c.height = H; }
      for (const c of [capa, nit]) { c.width = ws; c.height = hs; }
      cajaC = cajaS = null;
      for (const c of [baja, baja2, mix, mix2]) { c.width = Math.ceil(ws / 4); c.height = Math.ceil(hs / 4); }
      mz.width = Math.ceil(W * KM); mz.height = Math.ceil(H * KM);
      if (filtro) { bc.filter = 'blur(' + (BLUR_C / 2 * s * R / 4).toFixed(1) + 'px)'; bc2.filter = 'blur(' + (BLUR_C * s * R / 4).toFixed(1) + 'px)'; mzc.filter = 'blur(' + (292 / 3 * s * KM).toFixed(1) + 'px)'; }
    }
    function cuadroC(t) {
      if (!gC) return;
      const T = reduce || !t0C ? 0 : t - t0C, { W, H, s } = gC;
      const p = reduce ? 1 : (t0C ? avanceC(T, gC.pv) : 0), moviendo = p < 1, k = p * NLC;
      // 1. Manchas: con «reducir movimiento» aquí; si no, en cuadros libres (manchasC)
      if (reduce || gC.fondoT < -1e8) manchasC(T);
      // 2…3. Cinta
      cintaC(T, p, moviendo, k);
    }
    // Manchas: 10 veces por segundo, en un cuadro libre entre dos de la cinta.
    // (01-12) T vuelve a 0 en cada visita a la sección: si quedó por debajo de la última marca, se rehace igual
    function entreC(t) {
      if (!gC) return;
      const T = reduce || !t0C ? 0 : t - t0C;
      if (T - gC.fondoT >= 100 || T < gC.fondoT) manchasC(T);
    }
    function manchasC(T) {
      const { W, H, s } = gC;
      {
        gC.fondoT = T;
        mzc.setTransform(1, 0, 0, 1, 0, 0); mzc.clearRect(0, 0, mz.width, mz.height); mzc.setTransform(KM, 0, 0, KM, 0, 0); mzc.fillStyle = '#f5f1fd';
        gC.manchas.forEach(([X, Y, rx, ry], i) => {
          const f = 1 + i * .37, p = i * 2.1, tt = T * .001, sn = (w, fa) => Math.sin(tt * w * f + p + fa);
          const cxm = X + 110 * s * sn(.42, 0), cym = Y + 80 * s * sn(.34, 1.3), giro = .3 * sn(.26, 3.1);
          mzc.beginPath(); mzc.ellipse(cxm, cym, rx * (1 + .14 * sn(.46, 2.2)), ry * (1 + .14 * sn(.38, .4)), giro, 0, Math.PI * 2); mzc.fill();
          mzc.beginPath(); mzc.ellipse(cxm + rx * .5 * sn(.58, .7), cym + ry * .5 * sn(.5, 2.6), rx * .62, ry * .55, -giro, 0, Math.PI * 2); mzc.fill();
        });
        fc.globalCompositeOperation = 'source-over'; fc.clearRect(0, 0, W, H);
        fc.globalAlpha = .75; fc.imageSmoothingQuality = 'high'; fc.drawImage(mz, 0, 0, W, H); fc.globalAlpha = 1;
        fc.globalCompositeOperation = 'source-atop'; fc.fillStyle = gC.granoM; fc.fillRect(0, 0, W, H);
      }
    }
    function cintaC(T, p, moviendo, k) {
      const { W, H, s } = gC;
      // 2. Cinta con ondulación lenta y desenfoque progresivo, armada a 2/3 (solo en su rectángulo; se borra solo el del cuadro anterior)
      const { ws, hs } = gC;
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.globalCompositeOperation = 'source-over'; if (cajaC) cx.clearRect(...cajaC);
      cc.setTransform(1, 0, 0, 1, 0, 0); cc.globalCompositeOperation = 'source-over'; if (cajaS) cc.clearRect(...cajaS);
      cajaC = cajaS = null;
      cc.setTransform(R, 0, 0, R, 0, 0);   // los círculos se dan en px de la sección
      const am = reduce ? 0 : 24, ph = T * .00031, ph2 = T * .00023, d = 128 * s   /* (01-12) misma ondulación que la del hero */, rad = d / 2;
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < NC; i++) {
        const [x, y] = moviendo ? enCaminoC(i + k) : camC[i];   // cada punto avanza por el mismo trazo
        const X = gC.xi + (x + am * Math.sin(y * .0042 + ph)) * s, Y = gC.oy + (y + am * Math.sin(x * .0037 + ph2 + 1.7)) * s;
        if (X < -rad || Y < -rad || X > W + rad || Y > H + rad) continue;   // fuera de la sección: no se ve
        cc.drawImage(spC, X - rad, Y - rad, d, d);
        if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y;
      }
      cc.setTransform(1, 0, 0, 1, 0, 0);
      // Rectángulo en los lienzos internos (múltiplos de 4 para los de 1/4), con el margen del desenfoque
      const m = (rad + BLUR_C * s * 3 + 8) * R;
      x0 = Math.max(0, Math.floor((x0 * R - m) / 4) * 4); y0 = Math.max(0, Math.floor((y0 * R - m) / 4) * 4);
      x1 = Math.min(ws, Math.ceil((x1 * R + m) / 4) * 4); y1 = Math.min(hs, Math.ceil((y1 * R + m) / 4) * 4);
      if (x1 <= x0 || y1 <= y0) return;
      const rx = x0, ry = y0, rw = x1 - x0, rh = y1 - y0, q = [rx / 4, ry / 4, rw / 4, rh / 4], pq = [q[0] - 8, q[1] - 8, q[2] + 16, q[3] + 16];
      cajaS = [rx, ry, rw, rh];
      const fx = Math.floor(rx / R), fy = Math.floor(ry / R), fw = Math.min(W, Math.ceil(x1 / R)) - fx, fh = Math.min(H, Math.ceil(y1 / R)) - fy;
      cajaC = [fx, fy, fw, fh];
      const [A, B] = gC.prog;   // en px de la sección: se escalan a cada lienzo con k2
      const masc = (c2, pesos, k2) => { const gr = c2.createLinearGradient(A[0] * k2, A[1] * k2, B[0] * k2, B[1] * k2); pesos.forEach((v, i) => gr.addColorStop(i / 2, 'rgb(0 0 0 / ' + v + ')')); return gr; };
      for (const c2 of [bc, bc2]) { c2.clearRect(...pq); c2.drawImage(capa, rx, ry, rw, rh, ...q); }
      mc.globalCompositeOperation = 'source-over'; mc.clearRect(...pq); mc.drawImage(baja, ...pq, ...pq);
      mc.globalCompositeOperation = 'destination-in'; mc.fillStyle = masc(mc, [0, 1, 0], R / 4); mc.fillRect(...pq);
      mc2.globalCompositeOperation = 'source-over'; mc2.clearRect(...pq); mc2.drawImage(baja2, ...pq, ...pq);
      mc2.globalCompositeOperation = 'destination-in'; mc2.fillStyle = masc(mc2, [0, 0, 1], R / 4); mc2.fillRect(...pq);
      mc.globalCompositeOperation = 'lighter'; mc.drawImage(mix2, ...pq, ...pq);
      nc.globalCompositeOperation = 'source-over'; nc.clearRect(rx, ry, rw, rh); nc.drawImage(capa, rx, ry, rw, rh, rx, ry, rw, rh);
      nc.globalCompositeOperation = 'destination-in'; nc.fillStyle = masc(nc, [1, 0, 0], R); nc.fillRect(rx, ry, rw, rh);
      nc.globalCompositeOperation = 'lighter'; nc.imageSmoothingQuality = 'high'; nc.drawImage(mix, ...q, rx, ry, rw, rh);
      // 3. Al lienzo visible, ampliada, y el grano fino encima a resolución completa
      cx.imageSmoothingQuality = 'high'; cx.drawImage(nit, rx, ry, rw, rh, rx / R, ry / R, rw / R, rh / R);
      cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = gC.grano; cx.fillRect(fx, fy, fw, fh);
      cx.globalCompositeOperation = 'source-over';
    }
    const rehacerC = () => { medirC(); cuadroC(performance.now()); };
    new ResizeObserver(rehacerC).observe(secC);
    if (document.fonts) document.fonts.ready.then(rehacerC);
    /* El ciclo arranca la primera vez que se ve un cuarto de la sección (así la entrada se ve). (01-12) Ya no se reinicia en cada
       visita: como en el hero, sigue su ciclo; fuera de pantalla su reloj se detiene y al volver continúa desde donde quedó */
    let listoC = false;
    if (!reduce) {
      new IntersectionObserver(([e]) => { if (e.intersectionRatio >= .24) listoC = true; }, { threshold: [0, .25] }).observe(secC);
      bucle(secC, t => { if (!t0C && listoC) t0C = t; cuadroC(t); }, CINTA_MS, entreC);
    }
  }
  /* =========================================================
     PLATAFORMAS: la cinta sale de una tarjeta y entra en la siguiente
     Datascan → WYA Comercial → WYA Pedidos y Puntos de Venta → fuera de la pantalla por la izquierda. Cada tramo nace y termina debajo de
     una tarjeta, así parece salir de ella. La punta sigue una línea al 72 % de la ventana: avanza al bajar
     y retrocede al subir. Con «reducir movimiento» se dibuja completa. En celular no se muestra.
     ========================================================= */
  const prodIn = document.querySelector('.prod__in');
  const lienzosP = [...document.querySelectorAll('[data-pcinta]')];
  const tarjetas = [...document.querySelectorAll('.prod__cards .pcard')];
  if (prodIn && lienzosP.length === 3 && tarjetas.length >= 3) {
    const sp = sello(128, '#5B21B6', '#280F50', 8.42);
    const D = 84;           // grosor de la cinta con la tarjeta a 662 px de ancho (1440 de contenido)
    const LINEA = .72;      // la punta de la cinta va a esta altura de la ventana
    // Puntos de control relativos a una tarjeta: [tarjeta, x en anchos, y en altos]. Tarjeta -1: x es el borde izquierdo de la ventana
    const TRAMOS = [
      [[0, .369, .499], [0, -.613, .567], [1, -.798, .66], [1, .26, .501]],    // Datascan → Comercial: sale por la izquierda y entra por la izquierda
      [[1, .486, .66], [1, .713, 1.476], [2, 1.541, .664], [2, .755, .574]],    // Comercial → Pedidos: sale por abajo y entra por la derecha
      [[2, .55, .6], [2, .5, 1.53], [2, .05, 1.75], [-1, 0, 1.45]]              // Pedidos → afuera: sale por abajo, baja y se va por la izquierda
    ];
    const movilP = matchMedia('(max-width: 1199px)');   // la cinta de Productos solo en laptop y escritorio
    let tramos = [], id = 0;

    function medir() {
      tramos = [];
      if (movilP.matches) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const caja = tarjetas.map(t => ({ x: t.offsetLeft, y: t.offsetTop, w: t.offsetWidth, h: t.offsetHeight }));
      const s = caja[0].w / 662, d = D * s, m = d / 2 + 2;
      const borde = -prodIn.getBoundingClientRect().left / Z();   // borde izquierdo de la ventana, en coordenadas de la sección
      TRAMOS.forEach((tr, i) => {
        const P = tr.map(([k, fx, fy]) => k < 0 ? [borde - d, caja[2].y + fy * caja[2].h] : [caja[k].x + fx * caja[k].w, caja[k].y + fy * caja[k].h]);
        const pts = cadaPaso(densa([P]), 4 * s);
        // El lienzo no pasa del borde de la ventana: lo que sale de pantalla no crea scroll horizontal
        const x0 = Math.max(borde, Math.min(...pts.map(p => p[0])) - m), y0 = Math.min(...pts.map(p => p[1])) - m;
        const x1 = Math.max(...pts.map(p => p[0])) + m, y1 = Math.max(...pts.map(p => p[1])) + m;
        const c = lienzosP[i], ctx = c.getContext('2d');
        Object.assign(c.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
        c.width = Math.round((x1 - x0) * dpr); c.height = Math.round((y1 - y0) * dpr);
        // Altura alcanzada hasta cada punto: la punta avanza mientras la línea de la ventana la pasa
        let alto = -Infinity; const tope = pts.map(p => (alto = Math.max(alto, p[1])));
        tramos.push({ c, ctx, pts: pts.map(([x, y]) => [x - x0, y - y0]), tope, d, dpr, patron: grano(ctx, dpr), n: -1, ver: reduce ? pts.length : 0 });
      });
    }
    function pintar(t) {
      const r = t.d / 2, n = Math.round(t.ver);
      if (n === t.n) return; t.n = n;
      const { ctx, c, dpr } = t;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, c.width, c.height);
      if (!n) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = 0; i < n; i++) ctx.drawImage(sp, t.pts[i][0] - r, t.pts[i][1] - r, t.d, t.d);
      ctx.globalCompositeOperation = 'source-atop'; ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = t.patron; ctx.fillRect(0, 0, c.width, c.height);
    }
    // Cuántos sellos tocan con la línea en su posición actual
    const meta = t => {
      const y = (innerHeight * LINEA - prodIn.getBoundingClientRect().top) / Z();
      let a = 0, b = t.tope.length;
      while (a < b) { const k = (a + b) >> 1; if (t.tope[k] <= y) a = k + 1; else b = k; }
      return a;
    };
    function paso() {
      id = 0; let falta = false;
      tramos.forEach(t => {
        const n = meta(t);
        if (reduce) t.ver = t.pts.length;
        else { t.ver += (n - t.ver) * .22; if (Math.abs(n - t.ver) < .5) t.ver = n; else falta = true; }   // suaviza los saltos de la rueda
        pintar(t);
      });
      if (falta) id = requestAnimationFrame(paso);
    }
    const pedir = () => { if (!id) id = requestAnimationFrame(paso); };
    const rehacer = () => { medir(); tramos.forEach(t => { t.ver = reduce ? t.pts.length : meta(t); }); paso(); };
    addEventListener('scroll', pedir, { passive: true });
    new ResizeObserver(rehacer).observe(prodIn);
    addEventListener("resize", rehacer);   // el borde de la ventana cambia aunque la sección mida igual (más de 1488 px)
    movilP.addEventListener('change', rehacer);
  }

})();
