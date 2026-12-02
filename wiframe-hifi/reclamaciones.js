/* Hoja de reclamaciones · valida los obligatorios y muestra el aviso de registrado.
   El envío real está pendiente: falta definir a dónde llega, el número correlativo y la copia al correo */
(() => {
  'use strict';
  const form = document.querySelector('[data-rec-form]');
  if (!form) return;
  const estado = form.querySelector('[data-rec-estado]');
  const archivo = form.querySelector('#comprobante'), nombreArchivo = form.querySelector('[data-rec-archivo]');

  const err = (el, msg) => {
    const caja = el.closest('.rcampo'), p = document.getElementById(el.getAttribute('aria-describedby'));
    if (caja) caja.classList.toggle('is-error', !!msg);
    if (p) p.textContent = msg || '';
    el.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  };
  const revisar = el => {
    const v = el.value.trim();
    if (!v) return err(el, el.tagName === 'SELECT' ? 'Elige una opción' : 'Completa este campo');
    if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return err(el, 'Ingresa un correo válido');
    if (el.type === 'tel' && !/^[+\d][\d\s-]{5,}$/.test(v)) return err(el, 'Ingresa un teléfono válido');
    if (el.type === 'number' && !(Number(v) >= 0)) return err(el, 'Ingresa un monto válido');
    return err(el, '');
  };
  const obligatorios = [...form.querySelectorAll('[required]')];
  obligatorios.forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    if (el.tagName === 'SELECT') el.classList.add('is-elegido');
    if (el.getAttribute('aria-invalid') === 'true') revisar(el);
  }));

  // Las descripciones crecen con el texto (en Figma la caja mide 54 px de alto)
  form.querySelectorAll('textarea').forEach(t => t.addEventListener('input', () => { t.style.height = 'auto'; t.style.height = t.scrollHeight + 2 + 'px'; }));

  if (archivo) archivo.addEventListener('change', () => { nombreArchivo.textContent = archivo.files[0] ? archivo.files[0].name : 'Añadir archivo'; });

  form.addEventListener('submit', e => {
    e.preventDefault();
    estado.textContent = '';
    const malos = obligatorios.filter(el => !revisar(el));
    if (malos.length) { malos[0].focus(); return; }
    form.reset();
    form.querySelectorAll('select').forEach(s => s.classList.remove('is-elegido'));
    form.querySelectorAll('textarea').forEach(t => { t.style.height = ''; });
    if (nombreArchivo) nombreArchivo.textContent = 'Añadir archivo';
    estado.textContent = 'Gracias. Registramos su reclamo y le enviaremos una copia al correo indicado.';
  });
})();
