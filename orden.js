(function(){
  const content = document.getElementById('content');
  const refreshBtn = document.getElementById('refreshBtn');
  const refreshText = document.getElementById('refreshText');
  const refreshMsg = document.getElementById('refreshMsg');
  const viewer = document.getElementById('viewer');
  const viewerBody = document.getElementById('viewerBody');
  const bigPhoto = document.getElementById('bigPhoto');
  const viewerCounter = document.getElementById('viewerCounter');
  const viewerStage = document.getElementById('viewerStage');
  const viewerHint = document.getElementById('viewerHint');
  const prevBtn = document.getElementById('prevPhoto');
  const nextBtn = document.getElementById('nextPhoto');
  const closeBtn = document.getElementById('closeViewer');

  const params = new URLSearchParams(location.search);
  const code = params.get('c') || '';
  const cfg = window.TALLER_CONFIG || {};

  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const EST = { ok:'✓ Funciona', bad:'✗ No funciona', np:'⏻ No se pudo probar', na:'—' };
  const TIPOS = { celular:'Celular', tablet:'Tablet', laptop:'Laptop', pc:'PC', bocina:'Bocina', consola:'Consola', smartwatch:'Smartwatch' };
  const PIEZA = { original:'Original nueva', generica:'Genérica nueva', reacondicionada:'Reacondicionada', usada:'Usada' };
  const isVideo = src => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(String(src || ''));
  const imgData = x => typeof x === 'string' && x.startsWith('data:image/png;base64,') ? x : '';

  const parseLocalDate = x => {
    const s = String(x || '').trim();
    if (!s) return null;
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    const t = new Date(s);
    return isNaN(t) ? null : t;
  };
  const fechaDia = x => {
    const t = parseLocalDate(x);
    if (!t) return '';
    return t.toLocaleDateString('es-MX', { day:'numeric', month:'long', year:'numeric' });
  };
  const fechaHora = x => {
    const t = parseLocalDate(x);
    if (!t) return '';
    const hasTime = /T|\d{2}:\d{2}/.test(String(x || ''));
    return hasTime
      ? t.toLocaleString('es-MX', { day:'numeric', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })
      : t.toLocaleDateString('es-MX', { day:'numeric', month:'short', year:'numeric' });
  };

  const ICONS = {
    recibido: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/></svg>',
    diagnostico: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    en_reparacion: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/></svg>',
    esperando_pieza: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
    listo: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 3 1.9 5.8L20 10l-5.1 3.7L16.8 20 12 16.3 7.2 20l1.9-6.3L4 10l6.1-1.2Z"/></svg>',
    entregado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    cancelado: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/></svg>'
  };

  const STEPS = [
    { key:'recibido', label:'Recibido' },
    { key:'diagnostico', label:'Diagnóstico' },
    { key:'en_reparacion', label:'En reparación' },
    { key:'listo', label:'Listo' },
    { key:'entregado', label:'Entregado' }
  ];

  const estadoInfo = estado => {
    switch (estado) {
      case 'recibido':
        return { label:'Recibido', cls:'', icon:ICONS.recibido, step:0, next:'Revisaremos tu equipo para confirmar el diagnóstico y los pasos a seguir.' };
      case 'diagnostico':
        return { label:'Diagnóstico', cls:'', icon:ICONS.diagnostico, step:1, next:'Estamos revisando tu equipo a detalle. Te avisaremos en cuanto tengamos el diagnóstico.' };
      case 'esperando_pieza':
        return { label:'Esperando pieza', cls:'is-warn', icon:ICONS.esperando_pieza, step:2, waitingPart:true, next:'Ya solicitamos la refacción necesaria. En cuanto llegue retomaremos la reparación de tu equipo.' };
      case 'en_reparacion':
        return { label:'En reparación', cls:'', icon:ICONS.en_reparacion, step:2, next:'Estamos trabajando en tu equipo. Te avisaremos en cuanto quede listo para entrega.' };
      case 'listo':
        return { label:'Listo para entrega', cls:'is-done', icon:ICONS.listo, step:3, next:'¡Tu equipo ya está listo! Puedes coordinar la entrega con nosotros.' };
      case 'entregado':
        return { label:'Entregado', cls:'is-done', icon:ICONS.entregado, step:4, next:'Tu equipo fue entregado. Este enlace sigue funcionando hasta que termine tu garantía.' };
      case 'cancelado':
        return { label:'Cancelado', cls:'is-bad', icon:ICONS.cancelado, step:-1, cancelled:true, next:'Esta orden fue cancelada. Si tienes dudas o deseas retomarla, escríbenos y con gusto te atendemos.' };
      default: {
        const clean = estado ? String(estado).replace(/_/g, ' ') : 'En proceso';
        return { label:clean.charAt(0).toUpperCase() + clean.slice(1), cls:'', icon:ICONS.diagnostico, step:-1, next:'Estamos dando seguimiento a tu equipo. Te mantendremos al tanto de cualquier avance.' };
      }
    }
  };

  const garantia = (texto, entrega) => {
    if (/^\s*sin\s+garant/i.test(texto || '')) return 'Esta reparación se hizo sin garantía';
    const m = String(texto || '30 días').match(/(\d+(?:[.,]\d+)?)\s*(día|dia|semana|mes|año|ano)s?/i);
    const n = m ? Number(m[1].replace(',', '.')) : 30;
    const u = (m?.[2] || 'día').toLowerCase();
    const dias = Math.round(n * (u.startsWith('sem') ? 7 : u.startsWith('mes') ? 30 : u.startsWith('a') ? 365 : 1));
    if (!entrega) return 'La garantía empieza al entregar';
    const [y, mo, d] = String(entrega).slice(0, 10).split('-').map(Number);
    const vence = new Date(y, mo - 1, d);
    if (!y || !mo || !d || isNaN(vence)) return 'La garantía empieza al entregar';
    vence.setDate(vence.getDate() + dias);
    const h = new Date();
    const hoy = new Date(h.getFullYear(), h.getMonth(), h.getDate());
    const quedan = Math.ceil((vence - hoy) / 86400000);
    const f = vence.toLocaleDateString('es-MX', { day:'numeric', month:'long', year:'numeric' });
    if (quedan > 1) return `Tu garantía vence el ${f} (quedan ${quedan} días)`;
    if (quedan === 1) return `Tu garantía vence el ${f} (queda 1 día)`;
    if (quedan === 0) return `Tu garantía vence hoy (${f})`;
    return `Garantía vencida (venció el ${f})`;
  };

  const garantiaSec = d => {
    if (!d.garantia || d.estado === 'cancelado' || noRep(d)) return '';
    const texto = garantia(d.garantia, d.fecha_entrega);
    const cls = !d.fecha_entrega || texto.includes('sin garantía') ? '' : texto.startsWith('Garantía vencida') ? 'expired' : 'ok';
    return `<div class="warranty ${cls}">${ICONS.shield}<div><div class="warranty-title">Garantía · ${esc(d.garantia)}</div><div class="warranty-text">${esc(texto)}</div></div></div>`;
  };

  const renderStepper = info => {
    if (info.step < 0) return '';
    return `<div class="stepper" role="list" aria-label="Progreso de reparación">${STEPS.map((s, i) => {
      const isDone = info.step === 4 ? true : i < info.step;
      const isWarn = info.waitingPart && i === info.step;
      const isCur = !info.waitingPart && info.step < 4 && i === info.step;
      const cls = ['st-item'];
      if (isDone) cls.push('done');
      else if (isWarn) cls.push('warn');
      else if (isCur) cls.push('cur');
      if (i > 0) {
        if (i < info.step || (i === info.step && !info.waitingPart)) cls.push('line-l-done');
        else if (i === info.step && info.waitingPart) cls.push('line-l-warn');
      }
      if (i < info.step) {
        cls.push(info.waitingPart && i === info.step - 1 ? 'line-r-warn' : 'line-r-done');
      }
      const icon = isDone ? ICONS.check : isWarn ? ICONS.esperando_pieza : ICONS[s.key];
      const sub = isWarn ? '<span class="st-sub">Esperando pieza</span>' : '';
      return `<div class="${cls.join(' ')}" role="listitem" ${isCur || isWarn ? 'aria-current="step"' : ''}><div class="st-dot">${icon}</div><div class="st-lbl">${esc(s.label)}</div>${sub}</div>`;
    }).join('')}</div>`;
  };

  const confirmBlock = d => {
    const p = d.pruebas || {}, a = p.ingreso, f = d.firmas || {};
    if (!a) return '';
    const conf = d.confirmacion;
    const firmada = f.recibir && a && f.recibir.fecha && a.fecha && new Date(f.recibir.fecha) >= new Date(a.fecha);
    if (conf && conf.prueba_fecha === a.fecha) {
      return `<div class="conf done" role="status">✔ Confirmaste el resultado de la prueba el ${esc(fechaHora(conf.fecha))} — ¡Gracias!</div>`;
    }
    if (!firmada && !['cancelado', 'entregado'].includes(d.estado)) {
      return `<div class="conf" id="confirmBox"><b>Revisa el resultado de la prueba que le hicimos a tu equipo.</b><div class="small">Si estás de acuerdo con cómo lo recibimos, confírmalo aquí. Si algo no coincide, escríbenos por WhatsApp antes de confirmar.</div><button type="button" id="confirmBtn">✔ Estoy de acuerdo</button><div class="conf-err" id="confirmErr" aria-live="polite"></div></div>`;
    }
    return '';
  };

  const pruebaSec = d => {
    const p = d.pruebas || {}, a = p.ingreso, b = p.entrega, f = d.firmas || {};
    if (!a && !b && !f.recibir && !f.entregar) return '';
    const keys = [...new Set([...Object.keys(a?.items || {}), ...Object.keys(b?.items || {})])];

    let okCount = 0, badCount = 0, npCount = 0, repCount = 0;
    for (const k of keys) {
      const av = a?.items?.[k];
      const bv = b?.items?.[k];
      const fin = b ? (bv || av) : av;
      if (fin === 'ok') okCount++;
      else if (fin === 'bad') badCount++;
      else if (fin === 'np') npCount++;
      if (a && b && av === 'bad' && bv === 'ok') repCount++;
    }

    const chips = keys.length ? `<div class="chips" aria-label="Resumen de pruebas">
      <span class="chip ok">✓ ${okCount} ${okCount === 1 ? 'funciona' : 'funcionan'}</span>
      <span class="chip bad${badCount === 0 ? ' zero' : ''}">✗ ${badCount} ${badCount === 1 ? 'falla' : 'fallas'}</span>
      ${(a && b) || repCount > 0 ? `<span class="chip rep">🔧 ${repCount} ${repCount === 1 ? 'reparado' : 'reparados'}</span>` : ''}
      ${npCount > 0 ? `<span class="chip np">⏻ ${npCount} sin probar</span>` : ''}
    </div>` : '';

    const tabla = keys.length ? `<details class="pt-details">
      <summary>Ver detalle de pruebas (${keys.length})</summary>
      <div class="pt-wrap">
        <table class="pt">
          <thead><tr><th>Función</th>${a ? '<th>Al recibirlo</th>' : ''}${b ? '<th>Al entregarlo</th>' : ''}</tr></thead>
          <tbody>${keys.map(k => {
            const av = a?.items?.[k] || 'na';
            const bv = b?.items?.[k] || 'na';
            const rep = a && b && av === 'bad' && bv === 'ok';
            return `<tr><td>${esc(k)}</td>${a ? `<td class="${esc(av)}">${EST[av] || '—'}</td>` : ''}${b ? `<td class="${esc(bv)}">${EST[bv] || '—'}${rep ? '<span class="tag-rep">Reparado</span>' : ''}</td>` : ''}</tr>`;
          }).join('')}</tbody>
        </table>
      </div>
    </details>` : '';

    const fir = (x, t) => x && imgData(x.img)
      ? `<div class="firma"><div class="label">${t}</div><img src="${imgData(x.img)}" alt="${t}"><div class="small">${esc(x.nombre)}${x.fecha ? ' · ' + esc(fechaHora(x.fecha)) : ''}</div>${x.texto ? `<pre>${esc(String(x.texto).replace(/ \(serie (?:[^()\n]|\([^()\n]*\))*\)/g, ''))}</pre>` : ''}</div>`
      : '';

    const meta = [];
    if (a) meta.push(`<p class="small">Al recibirlo: ${esc(fechaHora(a.fecha))}${a.obs ? ' — ' + esc(a.obs) : ''}</p>`);
    if (b) meta.push(`<p class="small">Al entregarlo: ${esc(fechaHora(b.fecha))}${b.obs ? ' — ' + esc(b.obs) : ''}</p>`);

    return `<section class="card"><h2>Prueba de funcionamiento</h2>${meta.length ? `<div class="meta-list">${meta.join('')}</div>` : ''}${chips}${tabla}${fir(f.recibir, 'Firma al recibir')}${fir(f.entregar, 'Firma al entregar')}${confirmBlock(d)}</section>`;
  };

  let currentData = null;
  let viewerItems = [];
  let viewerIdx = 0;

  const mediaSec = (d, info) => {
    viewerItems = [];
    const gallery = d.fotos || {};
    const stages = [
      { key:'ingreso', title:'Así lo recibimos' },
      { key:'proceso', title:'Durante la reparación' },
      { key:'entrega', title:'Así se entrega', showEmpty: info.step >= 3 }
    ];
    const blocks = [];
    for (const st of stages) {
      const list = Array.isArray(gallery[st.key]) ? gallery[st.key] : [];
      const fotos = list.filter(src => !isVideo(src));
      const videos = list.filter(src => isVideo(src));
      if (!list.length) {
        if (st.showEmpty) {
          blocks.push(`<div class="stage-group"><div class="stage-head"><h3>${st.title}</h3></div><p class="empty">Aún no agregamos las fotos de entrega.</p></div>`);
        }
        continue;
      }
      const counts = [];
      if (fotos.length) counts.push(`${fotos.length} ${fotos.length === 1 ? 'foto' : 'fotos'}`);
      if (videos.length) counts.push(`${videos.length} ${videos.length === 1 ? 'video' : 'videos'}`);

      const fotosHtml = fotos.length ? `<div class="gallery">${fotos.map(src => {
        const idx = viewerItems.length;
        viewerItems.push({ src, stage: st.title });
        return `<button type="button" class="photo-btn" data-idx="${idx}" aria-label="Ver foto ${idx + 1} · ${esc(st.title)}"><img src="${esc(src)}" alt="Foto: ${esc(st.title)}" loading="lazy"></button>`;
      }).join('')}</div>` : '';

      const videosHtml = videos.length ? `<div class="video-list">${videos.map(src =>
        `<video class="stage-video" src="${esc(src)}" controls preload="metadata" playsinline></video>`
      ).join('')}</div>` : '';

      blocks.push(`<div class="stage-group"><div class="stage-head"><h3>${st.title}</h3><span class="stage-count">${counts.join(' · ')}</span></div>${fotosHtml}${videosHtml}</div>`);
    }
    if (!blocks.length) return '';
    return `<section class="card"><h2>Fotos y videos</h2>${blocks.join('')}</section>`;
  };

  /* Ruta de reparación animada: 6 etapas */
  var STAGES = [
    ['Recibido','Tu equipo fue','Ya quedó registrado en el taller.','<path d="M4 12h12M11 7l5 5-5 5M20 4v16"/>'],
    ['Diagnóstico','Tu equipo está en','Lo estamos revisando para encontrar la causa de la falla.','<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4 4"/>'],
    ['Esperando pieza','Tu equipo está','El trabajo sigue en cuanto llegue la pieza.','<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>'],
    ['En reparación','Tu equipo está','Estamos trabajando en tu equipo.','<path d="M14 2 5 13h6l-1 9 9-12h-6l1-8Z"/>'],
    ['Listo','Tu equipo está','La reparación terminó. Ya puedes pasar por tu equipo.','<path d="m5 12 4 4L19 6"/>'],
    ['Entregado','Tu equipo fue','Gracias por confiar en Francisco Tech Lab.','<path d="M12 3l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.8 6.4 20l1.3-6.2L3 9.5l6.3-.7Z"/>']
  ];
  var STAGE_OF = { recibido:0, diagnostico:1, esperando_pieza:2, en_reparacion:3, listo:4, entregado:5 };
  var journeyTimer = null, shownState = null, art = null;

  function noRep(d) {
    if (['cancelado', 'listo', 'entregado'].indexOf(d.estado) < 0) return '';
    var x = String(d.trabajo_realizado || '');
    if (/^\s*requiere\s+servicio\s+especializado/i.test(x)) return 'Requiere servicio especializado';
    if (/no\s+(se\s+pudo|se\s+puede|fue\s+posible|es\s+posible|tiene)\s*(reparar|arreglar|reparaci)|irreparable|no\s+reparable|sin\s+reparaci[oó]n/i.test(x)) return 'No se pudo reparar';
    if (/no\s+(conviene|vale\s+la\s+pena|es\s+rentable|tiene\s+caso)/i.test(x)) return 'No conviene reparar';
    return '';
  }
  function noRepText(d) {
    var nr = noRep(d), m = /motivo:\s*([^.]+)\./i.exec(String(d.trabajo_realizado || ''));
    var base = nr === 'No conviene reparar' ? 'Tu equipo se puede reparar, pero el costo no conviene frente a lo que vale.'
      : nr === 'No se pudo reparar' ? 'El daño no permitió recuperar tu equipo.'
      : 'Revisamos tu equipo y necesita herramientas especializadas. Te recomendamos llevarlo a un centro especializado.';
    return base + (m ? ' Motivo: ' + m[1].trim() + '.' : '');
  }
  /* Lo que contó el cliente y lo que se le va a hacer son cosas distintas: la reparación aparece hasta el diagnóstico. */
  var ES_ARREGLO = /^\s*(cambio|reemplazo|reparaci[oó]n|instalaci[oó]n|desbloqueo|limpieza|mantenimiento|sustituci[oó]n|formateo|service\s*pack)(?![a-záéíóúñ])/i;
  function corta(t, n) { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; }
  function minus(t) { return /^[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(t) ? t.charAt(0).toLowerCase() + t.slice(1) : t; }
  function partes(d) {
    var type = artType(d.tipo_equipo), falla = String(d.falla_reportada || '').trim(), arreglo = ES_ARREGLO.test(falla), adivina = window.guessFault || function () { return ''; };
    var noVa = noRep(d) || /^\s*(no\s+(conviene|se\s+pudo)|requiere\s+servicio)/i.test(d.trabajo_realizado || ''), rep = (noVa ? '' : String(d.trabajo_realizado || '').trim()) || (arreglo ? falla : ''), sintoma = arreglo ? '' : falla, k = rep ? adivina(type, rep) : '';
    /* Lo que se ve roto a simple vista no espera al diagnóstico. */
    var kk = k || (arreglo ? adivina(type, falla) : ''), daños = [].concat(d.condicion || []).join(' ').toLowerCase();
    var visto = /pantalla rota/.test(daños) ? 'pantalla' : /tapa trasera rota/.test(daños) ? 'tapa' : /bisagra/.test(daños) ? 'bisagra' : '';
    var evidente = ['pantalla', 'tapa', 'bisagra'].indexOf(kk) >= 0 && (arreglo || visto === kk || adivina(type, falla) === kk) ? kk : '';
    if (d.estado === 'recibido' && !evidente) rep = '';
    return { type: type, sintoma: sintoma, evidente: evidente, fSintoma: adivina(type, sintoma) || evidente || (sintoma ? '' : visto), rep: rep, fRep: k || adivina(type, falla), nombre: rep ? minus((k && window.deviceRepair && window.deviceRepair(type, k)) || corta(rep.split(/[.\n]/)[0], 48)) : '' };
  }
  function heroBody(d, info, equipo) {
    var nr = noRep(d), i = STAGE_OF[d.estado], head, em, body;
    if (nr) { head = 'Revisamos tu equipo'; em = nr; body = noRepText(d); }
    else if (i !== undefined) { head = STAGES[i][1]; em = STAGES[i][0]; body = STAGES[i][2]; if (i === 1 && partes(d).rep) body = 'Ya sabemos qué necesita: ' + partes(d).nombre + '.'; }
    else return '<h1>' + esc(equipo) + '</h1><div class="status-row"><span class="status-pill ' + info.cls + '">' + info.icon + '<span>' + esc(info.label) + '</span></span></div>';
    return '<h1>' + esc(head) + ' <em class="' + (nr ? 'mal' : i === 2 ? 'espera' : i === 4 ? 'listo' : '') + '">' + esc(em) + '</em></h1>' + (nr || (i === 1 && partes(d).rep) ? '<p class="h-body">' + esc(body) + '</p>' : '') + '<div class="status-row"><span class="status-pill">' + esc(equipo) + '</span></div>';
  }
  function stamp(text) {
    var spec = text === 'Requiere servicio especializado', c = spec ? '#fbbf24' : '#f87171', bg = spec ? '#2b2210' : '#2d1517';
    var icon = spec ? 'M148 105h60M186 80l26 25-26 25' : 'M152 77l56 56M208 77l-56 56';
    return '<g class="nr-stamp"><circle cx="180" cy="105" r="62" fill="' + bg + '" fill-opacity=".9" stroke="' + c + '" stroke-width="6"/><path d="' + icon + '" fill="none" stroke="' + c + '" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<rect x="50" y="178" width="260" height="32" rx="8" fill="' + bg + '" stroke="' + c + '" stroke-width="2"/><text x="180" y="200" text-anchor="middle" font-family="system-ui,sans-serif" font-size="15" font-weight="800" fill="#fff">' + (spec ? 'SERVICIO ESPECIALIZADO' : text.toUpperCase()) + '</text></g>';
  }
  function artType(t) {
    return { celular:'Celular', tablet:'Tablet', laptop:'Laptop', pc:'PC', bocina:'Bocina', consola:'Consola', smartwatch:'Celular' }[t] || 'Laptop';
  }
  function stagesFor(d) {
    var nr = noRep(d);
    if (!nr) return STAGES;
    var list = [STAGES[0], STAGES[1], [nr, '', '', '<path d="M6 6l12 12M18 6 6 18"/>']];
    if (d.estado === 'entregado') list.push(['Devuelto', '', '', STAGES[5][3]]);
    return list;
  }
  function journeyHtml(d) {
    var list = stagesFor(d);
    if (STAGE_OF[d.estado] === undefined && !noRep(d)) return '';
    return '<section class="dev"><div class="dev-head"><span>Tu equipo en el taller</span><button type="button" id="replayBtn">Ver de nuevo</button></div>' +
      '<div class="dev-art" id="devArt" aria-hidden="true"></div><div class="dev-foot"><strong id="devStage"></strong><span>' + esc([d.marca, d.modelo].filter(Boolean).join(' ')) + '</span></div></section>' +
      '<section class="route" aria-label="Ruta de reparación"><div class="track" style="grid-template-columns:repeat(' + list.length + ',minmax(0,1fr))"><div class="rail" style="left:' + (50 / list.length) + '%;width:' + (100 - 100 / list.length) + '%"></div><div class="rail-lit" id="railLit" style="left:' + (50 / list.length) + '%"></div>' +
      list.map(function (s) { return '<div class="step"><span class="node"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + s[3] + '</svg></span><small>' + s[0] + '</small></div>'; }).join('') +
      '</div></section>';
  }
  function paintStage(i) {
    var box = document.getElementById('devArt');
    if (!box) return;
    var nr = art.noRep, list = art.list, n = list.length;
    if (window.deviceArt) {
      var p = art.partes, conRep = !nr && p.rep && i > 0, falla = i > 1 || conRep ? p.fRep : p.fSintoma, rotulo = '';
      if (i === 1 && conRep) rotulo = 'Diagnóstico: ' + corta(p.nombre, 34);
      else if (i < 2 && !falla && p.sintoma) rotulo = (i ? 'Revisando: ' : 'Recibido: ') + minus(corta(p.sintoma, 32));
      var svg = window.deviceArt(art.type, nr ? Math.min(i, 1) : i === 2 ? 3 : i === 3 ? 2 : i, falla, rotulo);
      if (nr && i >= 2) svg = i === 3 ? window.deviceArt(art.type, 5, falla) : svg.replace('</svg>', stamp(nr) + '</svg>');
      box.innerHTML = svg;
    }
    document.getElementById('devStage').textContent = list[i][0];
    document.getElementById('railLit').style.width = (i * 100 / n) + '%';
    var steps = document.querySelectorAll('.route .step');
    for (var j = 0; j < steps.length; j++) {
      var piece = !nr && j === 2;
      steps[j].className = 'step' + (j < i ? ' done' : '') + (j === i ? ' cur' : '') + (piece && i === 2 ? ' wait' : '') + (nr && j === 2 && i === 2 ? ' bad' : '') + (piece && art.target !== 2 ? ' skip' : '');
      if (j === i) steps[j].setAttribute('aria-current', 'step'); else steps[j].removeAttribute('aria-current');
    }
  }
  function playJourney() {
    clearTimeout(journeyTimer);
    var path = art.list.map(function (_, n) { return n; }).filter(function (n) { return n <= art.target && (art.noRep ? true : n !== 2 || art.target === 2); });
    var k = 0, btn = document.getElementById('replayBtn');
    (function tick() {
      paintStage(path[k]);
      var last = k === path.length - 1;
      btn.textContent = last ? 'Ver de nuevo' : 'Saltar';
      if (!last) { k++; journeyTimer = setTimeout(tick, 3400); } else journeyTimer = null;
    })();
  }
  function startJourney(d) {
    clearTimeout(journeyTimer); journeyTimer = null;
    var nr = noRep(d), i = nr ? (d.estado === 'entregado' ? 3 : 2) : STAGE_OF[d.estado];
    if (i === undefined) return;
    var p = partes(d);
    art = { type: p.type, partes: p, target: i, noRep: nr, list: stagesFor(d) };
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!still && shownState !== d.estado && i > 0) playJourney(); else paintStage(i);
    shownState = d.estado;
    document.getElementById('replayBtn').onclick = function () {
      if (journeyTimer) { clearTimeout(journeyTimer); journeyTimer = null; paintStage(art.target); this.textContent = 'Ver de nuevo'; }
      else playJourney();
    };
  }

  const renderOrder = d => {
    currentData = d;
    const info = estadoInfo(d.estado);
    const equipo = `${TIPOS[d.tipo_equipo] || 'Equipo'} ${[d.marca, d.modelo].filter(Boolean).join(' ')}`.trim();
    const pz = partes(d), hecho = ['listo', 'entregado', 'cancelado'].includes(d.estado);
    const fIngreso = fechaDia(d.fecha_ingreso) || '—';
    const fEntrega = fechaDia(d.fecha_entrega) || 'Pendiente';

    content.removeAttribute('aria-busy');
    content.removeAttribute('aria-label');
    content.innerHTML = `
      ${saludoPerico({ nombre: d.nombre, equipo: [d.marca, d.modelo].filter(Boolean).join(' '), estado: noRep(d) ? 'otro' : d.estado === 'diagnostico' && pz.rep ? 'diagnosticado' : d.estado, reparacion: pz.nombre })}
      <section class="hero${info.cancelled ? ' cancelled' : ''}">
        <div class="eyebrow">Orden #${esc(d.folio)}</div>
        ${heroBody(d, info, equipo)}
        <div class="next-box">
          <span class="next-tag">Qué sigue</span>
          <p>${esc(noRep(d) ? (d.estado === 'entregado' ? 'Tu equipo ya te fue devuelto.' : (noRep(d) === 'Requiere servicio especializado' ? 'Escríbenos para recoger tu equipo y llevarlo a un centro especializado.' : 'Escríbenos para coordinar la devolución de tu equipo.')) : info.next)}</p>
        </div>
      </section>
      ${journeyHtml(d)}
      <section class="card">
        <h2>Tu reparación</h2>
        <div class="grid">
          ${pz.sintoma ? `<div class="field"><div class="label">Lo que nos contaste</div><div class="value">${esc(pz.sintoma)}</div></div>` : ''}
          <div class="field"><div class="label">${noRep(d) || d.estado === 'cancelado' ? 'Resultado' : hecho ? 'Trabajo realizado' : 'Reparación'}</div><div class="value">${esc(noRep(d) ? d.trabajo_realizado : d.estado === 'cancelado' ? pz.rep || 'Orden cancelada' : pz.rep || (hecho ? '—' : ['esperando_pieza', 'en_reparacion'].includes(d.estado) ? 'En proceso' : 'Por definir con el diagnóstico'))}</div></div>
          ${!noRep(d) && d.estado !== 'cancelado' && d.estado !== 'recibido' && PIEZA[d.pieza] ? `<div class="field"><div class="label">Tipo de pieza</div><div class="value">${PIEZA[d.pieza]}</div></div>` : ''}
          <div class="field"><div class="label">Fecha de ingreso</div><div class="value">${esc(fIngreso)}</div></div>
          ${d.estado === 'cancelado' && !d.fecha_entrega ? '' : `<div class="field"><div class="label">Fecha de entrega</div><div class="value">${esc(fEntrega)}</div></div>`}
        </div>
        ${garantiaSec(d)}
      </section>
      ${pruebaSec(d)}
      ${Array.isArray(d.condicion) && d.condicion.length ? `<section class="card"><h2>Cómo lo recibimos</h2><div class="field"><div class="value">${d.condicion.map(esc).join('<br>')}</div></div></section>` : ''}
      ${mediaSec(d, info)}
      <p class="small footer">Gracias por confiar en Francisco Tech Lab 🙌</p>
    `;
    refreshBtn.classList.remove('hidden');
    startJourney(d);
  };

  const skeletonHtml = content.innerHTML;

  const botonWa = (texto, cls) => `<a class="${cls}" target="_blank" rel="noopener" href="https://wa.me/523329726099?text=${encodeURIComponent(texto)}">Escríbenos por WhatsApp</a>`;
  const aviso = (t, m) => {
    content.removeAttribute('aria-busy');
    content.removeAttribute('aria-label');
    content.innerHTML = `<section class="card notice"><h1>${esc(t)}</h1><p class="small">${esc(m)}</p><div class="acciones"><button type="button" id="retryBtn" class="btn-primary">Intentar de nuevo</button>${botonWa('Hola, no puedo abrir el seguimiento de mi equipo.', 'btn-2')}</div></section>`;
  };

  const invalid = () => {
    refreshBtn.classList.add('hidden');
    content.removeAttribute('aria-busy');
    content.removeAttribute('aria-label');
    content.innerHTML = '<section class="card notice"><h1>Este enlace no está disponible</h1><p class="small">Revisa que hayas abierto el enlace completo. Si necesitas ayuda, escríbenos por WhatsApp y con gusto te atendemos.</p><div class="acciones">' + botonWa('Hola, el enlace de mi reparación no me abre.', 'btn-primary') + '</div></section>';
  };

  const openViewer = idx => {
    if (!viewerItems.length) return;
    viewerIdx = ((idx % viewerItems.length) + viewerItems.length) % viewerItems.length;
    const item = viewerItems[viewerIdx];
    bigPhoto.src = item.src;
    bigPhoto.alt = `Foto ${viewerIdx + 1} de ${viewerItems.length} · ${item.stage}`;
    viewerCounter.textContent = `${viewerIdx + 1} / ${viewerItems.length}`;
    viewerStage.textContent = item.stage;
    const multi = viewerItems.length > 1;
    prevBtn.classList.toggle('hidden', !multi);
    nextBtn.classList.toggle('hidden', !multi);
    viewerHint.classList.toggle('hidden', !multi);
    if (!viewer.open) viewer.showModal();
  };

  const stepViewer = delta => {
    if (viewerItems.length > 1) openViewer(viewerIdx + delta);
  };

  prevBtn.addEventListener('click', e => { e.stopPropagation(); stepViewer(-1); });
  nextBtn.addEventListener('click', e => { e.stopPropagation(); stepViewer(1); });
  closeBtn.addEventListener('click', () => viewer.close());
  viewer.addEventListener('click', e => {
    if (e.target === viewer || e.target === viewerBody) viewer.close();
  });
  viewer.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { e.preventDefault(); stepViewer(-1); }
    else if (e.key === 'ArrowRight') { e.preventDefault(); stepViewer(1); }
  });

  let touchX = null, touchY = null;
  viewerBody.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) return;
    touchX = e.touches[0].clientX;
    touchY = e.touches[0].clientY;
  }, { passive: true });
  viewerBody.addEventListener('touchend', e => {
    if (touchX === null || e.changedTouches.length !== 1) return;
    const dx = e.changedTouches[0].clientX - touchX;
    const dy = e.changedTouches[0].clientY - touchY;
    touchX = null; touchY = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      stepViewer(dx < 0 ? 1 : -1);
    }
  }, { passive: true });

  content.addEventListener('click', async e => {
    const photoBtn = e.target.closest('.photo-btn');
    if (photoBtn) {
      openViewer(Number(photoBtn.dataset.idx) || 0);
      return;
    }
    if (e.target.closest('#retryBtn')) {
      cargarOrden({ skeleton: true, manual: false });
      return;
    }
    const cbtn = e.target.closest('#confirmBtn');
    if (cbtn) {
      const errEl = document.getElementById('confirmErr');
      cbtn.disabled = true;
      cbtn.textContent = 'Guardando…';
      if (errEl) errEl.textContent = '';
      try {
        const r = await fetch(cfg.supabaseUrl.replace(/\/$/, '') + '/functions/v1/orden-publica', {
          method: 'POST',
          headers: { apikey: cfg.supabasePublishableKey, 'Content-Type': 'application/json' },
          body: JSON.stringify({ c: code, accion: 'confirmar' })
        });
        const resData = await r.json().catch(() => ({}));
        if (!r.ok) throw resData.error || 0;
        const conf = resData && resData.confirmacion && resData.confirmacion.fecha
          ? resData.confirmacion
          : { fecha: new Date().toISOString(), prueba_fecha: currentData?.pruebas?.ingreso?.fecha || '' };
        if (currentData) currentData.confirmacion = conf;
        const box = document.getElementById('confirmBox');
        if (box) {
          box.outerHTML = `<div class="conf done" role="status">✔ Confirmaste el resultado de la prueba el ${esc(fechaHora(conf.fecha))} — ¡Gracias!</div>`;
        }
      } catch (e) {
        cbtn.disabled = false;
        cbtn.textContent = '✔ Estoy de acuerdo';
        if (errEl) errEl.textContent = typeof e === 'string' ? e : 'No se pudo guardar, intenta de nuevo.';
      }
    }
  });

  let loading = false;
  let msgTimer = null;

  async function cargarOrden({ skeleton = false, manual = false } = {}) {
    if (loading) return;
    loading = true;
    clearTimeout(msgTimer);
    refreshMsg.textContent = '';
    refreshMsg.className = 'refresh-msg';
    refreshBtn.disabled = true;
    refreshBtn.classList.add('loading');
    refreshText.textContent = 'Actualizando…';
    if (skeleton) {
      content.setAttribute('aria-busy', 'true');
      content.setAttribute('aria-label', 'Cargando seguimiento');
      content.innerHTML = skeletonHtml;
    }
    try {
      const url = cfg.supabaseUrl.replace(/\/$/, '') + '/functions/v1/orden-publica?c=' + encodeURIComponent(code);
      const res = await fetch(url, { headers: { apikey: cfg.supabasePublishableKey } }).catch(() => { throw Error('red'); });
      if (res.status === 410) throw Error('vencido');
      if (res.status === 404 || res.status === 400 || res.status === 403) throw Error('no existe');
      if (!res.ok) throw Error('servidor');
      const d = await res.json().catch(() => { throw Error('servidor'); });
      renderOrder(d);
      if (manual) {
        refreshMsg.textContent = 'Seguimiento actualizado';
        msgTimer = setTimeout(() => { refreshMsg.textContent = ''; }, 2500);
      }
    } catch (e) {
      if (e && e.message === 'vencido') {
        aviso('Este enlace ya terminó', 'La garantía de tu reparación venció y el seguimiento se cerró. Si necesitas algo de tu equipo, escríbenos por WhatsApp.');
        refreshBtn.classList.add('hidden');
        content.querySelector('.acciones').innerHTML = botonWa('Hola, necesito ayuda con mi equipo.', 'btn-primary');
      } else if (currentData && manual) {
        refreshMsg.className = 'refresh-msg err';
        refreshMsg.textContent = e && e.message === 'red'
          ? 'Sin conexión. Intenta de nuevo en un momento.'
          : 'No se pudo actualizar. Intenta de nuevo.';
      } else if (e && e.message === 'red') {
        aviso('No pudimos conectarnos', 'Revisa tu conexión a internet e intenta de nuevo.');
      } else if (e && e.message === 'servidor') {
        aviso('Hubo un problema al cargar', 'Nuestro sistema no respondió. Intenta de nuevo en unos minutos.');
      } else {
        invalid();
      }
    } finally {
      loading = false;
      refreshBtn.disabled = false;
      refreshBtn.classList.remove('loading');
      refreshText.textContent = 'Actualizar';
    }
  }

  refreshBtn.addEventListener('click', () => cargarOrden({ skeleton: false, manual: true }));

  if (!/^[A-Za-z0-9_-]{24,64}$/.test(code) || !cfg.supabaseUrl || !cfg.supabasePublishableKey) {
    invalid();
    return;
  }
  cargarOrden({ skeleton: false, manual: false });
})();
(() => {
  const mount = () => {
    const content = document.getElementById('content');
    if (!content || !content.querySelector('.hero') || content.querySelector('[data-support-wa]')) return;
    const order = content.querySelector('.eyebrow')?.textContent.match(/Orden\s+#?([\w-]+)/i)?.[1] || '';
    const card = document.createElement('section');
    card.className = 'card';
    card.innerHTML = `<a class="btn-primary" data-support-wa="1" target="_blank" rel="noopener" href="https://wa.me/523329726099?text=${encodeURIComponent(`Hola, necesito ayuda con mi orden #${order}.`)}">Escríbenos por WhatsApp</a>`;
    const pie = content.querySelector('.footer');
    if (pie) pie.before(card); else content.append(card);
  };
  new MutationObserver(mount).observe(document.getElementById('content'), { childList: true });
})();
