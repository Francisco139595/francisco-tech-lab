// Pepillo, el perico del taller, saluda al cliente por su nombre, según cómo va su equipo. Si lo tocan, reacciona.
(() => {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const hola = (n, x = '¡Hola') => n ? `${x}, ${n}!` : `${x}!`;
  // estado: [dibujo, título, mensaje]
  const DICE = {
    recibido: (n, e) => ['saluda', hola(n), `Soy Pepillo. Tu ${e} ya está con nosotros y lo vamos a cuidar bien.`],
    diagnostico: (n, e) => ['lupa', hola(n), `Estoy buscando qué le pasa a tu ${e}.`],
    diagnosticado: (n, e, r) => ['lupa', hola(n), `Ya sé qué necesita tu ${e}: ${r}.`],
    esperando_pieza: (n, e) => ['espera', hola(n), `Ya pedimos la pieza de tu ${e}. En cuanto llegue, seguimos.`],
    en_reparacion: (n, e) => ['repara', hola(n), `Tu ${e} ya está en la mesa. ¡Manos a la obra!`],
    listo: (n, e) => ['feliz', hola(n, '¡Buenas noticias'), `Ya terminamos con tu ${e}. ¡Te esperamos!`],
    entregado: (n, e) => ['feliz', hola(n, '¡Gracias'), `Disfruta tu ${e}. Si algo no va bien, aquí estamos.`],
    cotizacion: (n, e) => ['saluda', hola(n), `Soy Pepillo. Te traigo la cotización de tu ${e}. Revísala con calma.`],
    aprobada: n => ['feliz', hola(n, '¡Gracias'), 'Ya le avisé al taller que aprobaste.'],
    no_aprobada: n => ['saluda', hola(n, '¡Gracias por avisarnos'), 'Si cambias de idea, aquí vamos a estar.'],
    vencida: (n, e) => ['espera', hola(n), `La cotización de tu ${e} ya venció, pero te la actualizamos.`],
    otro: n => ['saluda', hola(n), 'Aquí estamos para lo que necesites.'] };
  const TOQUES = ['¡Ey, me diste cosquillas!', '¡Pío, pío! Soy Pepillo.', '¡Qué gusto que nos visites!', 'Si tienes dudas, escríbenos por WhatsApp.'];
  let ultimo = '', toques = 0, regreso = 0;
  window.saludoPerico = ({ nombre, equipo, estado, reparacion }) => {
    const [dibujo, titulo, texto] = (DICE[estado] || DICE.otro)(String(nombre || '').trim(), String(equipo || '').trim() || 'equipo', reparacion);
    const nuevo = ultimo !== estado; ultimo = estado; toques = 0; clearTimeout(regreso);
    return `<section class="saludo${nuevo ? ' entra' : ''}"><button type="button" class="saludo-ave" aria-label="Saludar a Pepillo"><img src="./marca/perico-${dibujo}.svg" data-base="${dibujo}" alt="" width="128" height="139"></button><div class="saludo-globo" role="status"><small>Pepillo</small><b>${esc(titulo)}</b><p data-base="${esc(texto)}">${esc(texto)}</p></div></section>`;
  };
  document.addEventListener('click', e => {
    const b = e.target.closest?.('.saludo-ave'); if (!b) return;
    const img = b.querySelector('img'), p = b.parentElement.querySelector('.saludo-globo p');
    img.src = './marca/perico-feliz.svg'; p.textContent = TOQUES[toques++ % TOQUES.length];
    b.classList.remove('salta'); void b.offsetWidth; b.classList.add('salta');
    clearTimeout(regreso); regreso = setTimeout(() => { if (!img.isConnected) return; img.src = `./marca/perico-${img.dataset.base}.svg`; p.textContent = p.dataset.base; b.classList.remove('salta'); }, 3200);
  });
})();
