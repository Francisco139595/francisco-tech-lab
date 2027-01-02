// La orden en secciones que se abren una a la vez (cerradas muestran un resumen), cómo llegó el equipo,
// un solo botón de dictar y el Inicio con lo importante primero. No cambia qué se guarda ni los nombres de los campos.
(()=>{'use strict';
 const SIN='Sin daños a la vista',DANOS={
  celular:['Pantalla rota','Tapa trasera rota','Marco dañado','Rayones','No enciende','Señales de humedad','Batería inflada','Cámara dañada','Botones dañados','Puerto de carga dañado','Faltan tornillos'],
  laptop:['Pantalla rota','Carcasa rota','Bisagra dañada','Faltan teclas','Rayones','No enciende','Señales de humedad','Batería inflada','Puertos dañados','Faltan tornillos'],
  pc:['Gabinete golpeado','Cristal roto','No enciende','Señales de humedad','Puertos dañados','Faltan piezas','Mucho polvo'],
  consola:['Carcasa rota','Rayones','No enciende','Señales de humedad','Puerto HDMI dañado','Lector dañado','Sello roto','Faltan tornillos'],
  bocina:['Carcasa rota','Malla dañada','Cono roto','No enciende','Señales de humedad','Puerto de carga dañado'],
  otro:['Carcasa rota','Rayones','No enciende','Señales de humedad','Faltan piezas']};DANOS.tablet=DANOS.celular;DANOS.smartwatch=['Pantalla rota','Tapa trasera rota','Rayones','Correa dañada','No enciende','Señales de humedad'];
 const corto=(t,n=64)=>{t=String(t||'').replace(/\s+/g,' ').trim();return t.length>n?t.slice(0,n-1).trimEnd()+'…':t},pesos=n=>'$'+Number(n||0).toLocaleString('es-MX',{maximumFractionDigits:2}),J=x=>{try{return typeof x==='string'?JSON.parse(x||'{}')||{}:x||{}}catch{return{}}};
 const abiertas=new Map();let recien=false;
 const campo=(f,n)=>{const e=f.elements.namedItem(n);return e&&!(e instanceof RadioNodeList)?String(e.value||'').trim():''};
 // clave, título, resumen cuando está cerrada, ¿aparece en una orden nueva?
 const GRUPOS=[
  ['cliente','Cliente',f=>{const s=f.elements.cliente_id,o=s?.value?s.selectedOptions[0]?.textContent.replace(/ · $/,''):'';return o||[campo(f,'nuevo_nombre'),campo(f,'nuevo_telefono')].filter(Boolean).join(' · ')||'Falta elegirlo'},1],
  ['equipo','Equipo',f=>[[campo(f,'marca'),campo(f,'modelo')].filter(Boolean).join(' ')||'Falta la marca y el modelo',campo(f,'color'),campo(f,'patron_clave')?'con contraseña':'sin contraseña'].filter(Boolean).join(' · '),1],
  ['llego','Cómo llegó',f=>[campo(f,'detail_condicion'),campo(f,'detail_condicion_nota')].filter(Boolean).join(' · ')||'Sin marcar',1],
  ['falla','Falla y trabajo',f=>campo(f,'trabajo_realizado')||campo(f,'falla_reportada')||'Sin escribir',1],
  ['precio','Precio y garantía',f=>{const c=Number(campo(f,'costo')||0),a=Number(campo(f,'anticipo')||0),e=campo(f,'estado');return c<=0?'Falta poner precio':e==='entregado'||a>=c?`${pesos(c)} · pagado`:`${pesos(c)} · resta ${pesos(c-a)}`},1],
  ['fechas','Fechas',f=>{const p=campo(f,'detail_fecha_prometida'),e=campo(f,'fecha_entrega'),i=campo(f,'fecha_ingreso');return e?'Entregado el '+fechaLista(e):p?'Prometida para el '+fechaLista(p):i?'Ingresó el '+fechaLista(i):'Sin fecha de entrega'},1],
  ['fotos','Fotos',f=>{const n=f.querySelectorAll('.photos>div').length;return n?`${n} ${n===1?'foto':'fotos'}`:'Sin fotos todavía'},0],
  ['pruebas','Pruebas y firmas',f=>{const p=J(campo(f,'detail_pruebas')),s=J(campo(f,'detail_firmas')),x=[p.ingreso&&'prueba al recibir',p.entrega&&'prueba al entregar',s.recibir&&'firma al recibir',s.entregar&&'firma al entregar'].filter(Boolean).join(' · ');return x?x[0].toUpperCase()+x.slice(1):'Sin hacer'},1],
  ['enlace','Enlace para el cliente',()=>$('#shareActive')?.checked?'Activo':'Apagado',0],
  ['notas','Notas del taller',f=>corto(campo(f,'notas')||campo(f,'notas_tecnicas'))||'Solo las ves tú',1]];
 const grupoDe=e=>{const id=e.id||'',t=(e.querySelector(':scope>h3,:scope>h2,:scope>.row>h3')?.textContent||'').toLowerCase();
  return e.dataset.grupo||(({costosBox:'precio',abonosBox:'precio',garantiaBox:'precio',techPanel:'notas',sharePanel:'enlace'})[id])||(/^cliente/.test(t)?'cliente':/tipo de equipo/.test(t)?'equipo':/falla/.test(t)?'falla':/foto/.test(t)?'fotos':/prueba/.test(t)?'pruebas':/costo|abono|garant/.test(t)?'precio':e.querySelector?.('[name=detail_refaccion_id]')?'precio':e.classList.contains('editor-extras')?'precio':'notas')};
 const etiqueta=(f,n)=>{const e=f.elements.namedItem(n);return e&&!(e instanceof RadioNodeList)?e.closest('label'):null};
 const mas=(titulo,clase)=>{const d=document.createElement('details');d.className='mas-campos '+(clase||'');d.innerHTML=`<summary>${titulo}</summary><div class="grid"></div>`;return d};

 // Se hace una sola vez por formulario: junta cada campo en la sección donde se busca.
 function acomodar(f){if(f.dataset.simple)return;f.dataset.simple='1';const sec=(id,g,html)=>{const s=document.createElement('section');s.className='panel';s.id=id;s.dataset.grupo=g;s.dataset.plegable='1';s.innerHTML=html;f.append(s);return s};
  const det=(editing?Nube.base?.detalles:null)||{};let c=det.condicion||'',n=det.condicion_nota||'';
  try{const b=JSON.parse(localStorage.getItem(_draftKey())||'null');if(b&&(!editing||b._v===Nube.version)){c=b.detail_condicion??c;n=b.detail_condicion_nota??n}}catch{}
  const ll=sec('secLlego','llego',`<p class="muted">Toca lo que ya traía el equipo. Sale en la hoja que firma tu cliente y en su enlace.</p><div class="danos" role="group" aria-label="Daños al recibirlo"></div><input type="hidden" name="detail_condicion"><label>Otro detalle (lo verá tu cliente)<input name="detail_condicion_nota" maxlength="200" placeholder="Ej.: esquina inferior golpeada"></label>`);ll.querySelector('[name=detail_condicion]').value=c;ll.querySelector('[name=detail_condicion_nota]').value=n;
  ll.querySelector('.danos').onclick=e=>{const b=e.target.closest('[data-d]');if(!b)return;const i=f.elements.detail_condicion,a=i.value.split(', ').filter(Boolean),d=b.dataset.d;i.value=(a.includes(d)?a.filter(x=>x!==d):d===SIN?[SIN]:[...a.filter(x=>x!==SIN),d]).join(', ');i.dispatchEvent(new Event('input',{bubbles:true}))};
  const p=sec('secPrecio','precio','<div class="grid"></div>').firstChild;for(const k of ['costo','anticipo','detail_garantia']){const l=etiqueta(f,k);if(l)p.append(l)}const wb=$('#warrantyBadge');if(wb)p.after(wb);
  const fe=sec('secFechas','fechas','<div class="grid"></div>').firstChild;for(const k of ['fecha_ingreso','fecha_entrega']){const l=etiqueta(f,k);if(l)fe.append(l)}
  const no=sec('secNotas','notas','<div class="grid"></div>').firstChild,ln=etiqueta(f,'notas');if(ln){ln.firstChild.textContent='Notas (solo las ves tú)';no.append(ln)}
  const eq=etiqueta(f,'marca')?.closest('section'),g=etiqueta(f,'marca')?.parentElement;if(g){const d=mas('Más datos del equipo');const im=etiqueta(f,'imei_serie');if(im)d.lastChild.append(im);const tf=$('#typeFields');if(tf)d.lastChild.append(tf);eq.append(d)}
  for(const [k,t] of [['falla_reportada','Qué le pasa (como lo cuenta tu cliente)'],['diagnostico','Diagnóstico (solo lo ves tú)'],['trabajo_realizado','Reparación (tu cliente la ve desde el diagnóstico)'],['piezas','Piezas usadas (solo lo ves tú)']]){const l=etiqueta(f,k);if(l)l.firstChild.textContent=t}
  {const i=f.elements.falla_reportada,j=f.elements.trabajo_realizado;if(i&&!i.placeholder)i.placeholder='Ej.: no enciende, la batería dura poco, pantalla estrellada';if(j&&!j.placeholder)j.placeholder='Ej.: cambio de batería'}
  const nr=$('#noRepSel')?.closest('label'),nm=$('#noRepMotivo')?.closest('label');if(nr){const d=mas('No se va a reparar'),s=nr.closest('section');if($('#noRepSel').value)d.open=true;s.append(d);d.lastChild.append(nr);if(nm)d.lastChild.append(nm)}
  // Cliente: con uno elegido no hacen falta los campos de cliente nuevo.
  const cs=f.elements.cliente_id,nuevos=['nuevo_nombre','nuevo_telefono','nuevo_email'].map(k=>etiqueta(f,k)).filter(Boolean);if(cs){cs.closest('label').firstChild.textContent='¿Ya es tu cliente?';cs.options[0].textContent='No, es nuevo';const ver=()=>nuevos.forEach(l=>l.hidden=!!cs.value);ver();cs.addEventListener('change',ver)}
  f.addEventListener('input',()=>pintar(f));f.addEventListener('change',()=>pintar(f));f.addEventListener('click',()=>setTimeout(()=>f.isConnected&&pintar(f),30));
  f.addEventListener('submit',()=>{if(editing)abiertas.delete(editing);else recien=true});
  const k=editing||'nueva';if(editing&&recien){abiertas.set(k,'fotos');recien=false}if(!editing&&!abiertas.has(k))abiertas.set(k,'cliente');f.dataset.abierta=abiertas.get(k)||''}
 function danos(f){const box=f.querySelector('.danos');if(!box)return;const tipo=f.querySelector('[name=tipo_equipo]:checked')?.value||'otro',a=(f.elements.detail_condicion?.value||'').split(', ').filter(Boolean),l=[...new Set([...(DANOS[tipo]||DANOS.otro),...a.filter(x=>x!==SIN),SIN])],firma=tipo+'|'+a.join();if(box.dataset.firma===firma)return;box.dataset.firma=firma;box.innerHTML=l.map(d=>`<button type="button" data-d="${esc(d)}" aria-pressed="${a.includes(d)}">${esc(d)}</button>`).join('')}
 const poner=(e,t)=>{if(e.textContent!==t)e.textContent=t};
 function pintar(f){danos(f);const ab=f.dataset.abierta;for(const [k,,res] of GRUPOS){const b=f.querySelector(`:scope>.acc-t[data-g="${k}"]`);if(!b)continue;let t='';try{t=corto(res(f))}catch{}poner(b.querySelector('small'),t);b.setAttribute('aria-expanded',String(k===ab))}resumenArriba(f)}
 function abrir(f,k,mover=true){f.dataset.abierta=k;abiertas.set(editing||'nueva',k);_orderTabsSync();if(mover&&k){const b=f.querySelector(`:scope>.acc-t[data-g="${k}"]`);b?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'start'})}}

 _orderTabsSync=function(){const f=$('#repForm'),ed=$('.order-editor');if(!f||!ed)return;const nueva=!editing;ed.classList.toggle('orden-nueva',nueva);ed.classList.toggle('orden-simple',true);
  const der=ed.querySelector('.editor-right');if(der)for(const s of [...der.querySelectorAll(':scope>section.panel,:scope>.print-only')])f.append(s);ed.querySelectorAll('.editor-columns>.editor-extras,:scope>.editor-extras').forEach(x=>{if(x.parentElement!==f)f.append(x)});
  acomodar(f);const lp=etiqueta(f,'detail_fecha_prometida'),fe=$('#secFechas>.grid');if(lp&&fe&&lp.parentElement!==fe)fe.prepend(lp);
  const vis=GRUPOS.filter(g=>!nueva||g[3]),ab=f.dataset.abierta;
  vis.forEach(([k,t],i)=>{let b=f.querySelector(`:scope>.acc-t[data-g="${k}"]`);if(!b){b=document.createElement('button');b.type='button';b.className='acc-t';b.dataset.g=k;b.innerHTML='<span><b></b><small></small></span><i aria-hidden="true"></i>';b.querySelector('b').textContent=t;b.style.order=i*10+10;b.onclick=()=>abrir(f,f.dataset.abierta===k?'':k);f.append(b)}
   if(nueva&&!f.querySelector(`:scope>.acc-sig[data-g="${k}"]`)&&i<4){const s=document.createElement('button');s.type='button';s.className='acc-sig primary';s.dataset.g=k;s.style.order=i*10+19;const sig=vis[i+1];s.textContent='Siguiente: '+sig[1].toLowerCase();s.onclick=()=>abrir(f,sig[0]);f.append(s)}});
  if(nueva&&!f.querySelector(':scope>.acc-guardar')){const s=document.createElement('button');s.type='button';s.className='acc-guardar primary';s.textContent='Guardar orden';s.style.order=999;s.onclick=()=>f.requestSubmit();f.append(s)}
  for(const e of f.children){if(e.matches('.acc-t,.acc-guardar,.borrador-aviso,#deliveryReminder,.print-only,input[type=hidden],.order-tabs,.order-more-toggle'))continue;if(e.matches('.acc-sig')){e.classList.toggle('acc-oculto',e.dataset.g!==ab);continue}if(!e.matches('section,.editor-extras,label,div'))continue;
   const g=grupoDe(e);if(e.dataset.grupo!==g)e.dataset.grupo=g;const i=vis.findIndex(x=>x[0]===g);const o=String(i*10+(/^sec/.test(e.id)?11:e.id==='costosBox'?14:12));if(e.style.order!==o)e.style.order=o;e.classList.toggle('acc-oculto',i<0||g!==ab);e.classList.toggle('acc-m',true);e.classList.toggle('order-tab-hidden',false);const sub=['costosBox','garantiaBox'].includes(e.id);if(sub&&!e.dataset.accListo){e.dataset.accListo='1';e.classList.toggle('plegada',true)}if(sub)continue;e.classList.toggle('plegada',false);
   if(e.matches('.editor-extras')){for(const s of e.children)if(!s.dataset.accListo){s.dataset.accListo='1';s.classList.toggle('plegada',s.id==='garantiaBox')}continue}
   if(!e.dataset.accListo){e.dataset.accListo='1';for(const h of e.querySelectorAll('.pleg-title')){h.classList.toggle('pleg-title',false);h.removeAttribute('role');h.removeAttribute('tabindex');h.onclick=null;h.onkeydown=null}}}
  encabezado(ed,nueva);pintar(f);
  if(!_orderTabObserver||_orderTabObserver._f!==f){_orderTabObserver?.disconnect();_orderTabObserver=new MutationObserver(()=>{if(!_orderTabFrame)_orderTabFrame=requestAnimationFrame(()=>{_orderTabFrame=0;_orderTabsSync()})});_orderTabObserver._f=f;_orderTabObserver.observe(f,{childList:true})}};
 _orderTabSet=()=>{};
 document.addEventListener('invalid',e=>{const f=e.target.closest?.('#repForm'),m=e.target.closest?.('.acc-oculto');if(!f||!m)return;abrir(f,m.dataset.grupo,false);e.target.closest('details')?.setAttribute('open','');setTimeout(()=>e.target.focus(),0)},true);

 // Arriba: qué equipo es, en qué va y qué falta. Lo que se usa poco queda en "Más".
 function encabezado(ed,nueva){const h=ed.querySelector('.order-editor-head>.row');if(!h)return;let m=h.querySelector('.cab-mas');if(!m&&!nueva){m=document.createElement('details');m.className='cab-mas';m.innerHTML='<summary>Más</summary><div></div>';h.append(m);m.addEventListener('click',e=>{if(e.target.closest('button'))m.open=false})}
  if(m)for(const b of [...h.querySelectorAll(':scope>button:not(.primary)')])if(!/^Volver$/.test(b.textContent.trim()))m.lastChild.append(b);
  if(nueva)for(const b of h.querySelectorAll(':scope>button'))if(/Imprimir|Etiqueta/.test(b.textContent))b.hidden=true;
  const ia=ed.querySelector(':scope>.ai-assistant>h3');if(ia&&nueva&&!ia.dataset.nombre){ia.dataset.nombre='1';ia.textContent='Llenar hablando o con una foto'}}
 function resumenArriba(f){const ed=f.closest('.order-editor');if(!editing||!detail||detail.id!==editing)return;let b=$('#ordenCorta');if(!b){b=document.createElement('section');b.id='ordenCorta';ed.querySelector('.order-editor-head').after(b)}
  const d=detail,pr=J(campo(f,'detail_pruebas')||d.detalles?.pruebas),falta=[],resta=restaOrden(d),e=campo(f,'estado')||d.estado,wa=waLink(d.cliente_telefono);
  if(!['entregado','cancelado'].includes(e)){if(!Number(d.costo))falta.push('poner precio');if(!pr.ingreso)falta.push('prueba al recibir');if(!f.querySelector('.photos>div'))falta.push('fotos');if(e==='listo'){if(!pr.entrega)falta.push('prueba al entregar');falta.push('entregar')}if(resta>0)falta.push('cobrar '+pesos(resta))}
  const html=`<div><b>${esc(d.cliente_nombre||'Sin cliente')}</b>${wa?`<a class="wa-btn" href="${esc(wa)}" target="_blank" rel="noopener">WhatsApp</a>`:''}</div><p>${falta.length?`<span>Falta:</span> ${esc(falta.join(' · '))}`:e==='entregado'?'Entregada. Nada pendiente.':e==='cancelado'?'Orden cancelada.':'Nada pendiente.'}</p>`;if(b.dataset.h!==html){b.dataset.h=html;b.innerHTML=html}}

 // ---------- Dictar: un solo botón, en el campo donde se está escribiendo ----------
 document.addEventListener('pointerdown',e=>{if(e.target.closest?.('.voice-button'))e.preventDefault()});
 document.addEventListener('focusin',e=>{if(!e.target.matches?.('textarea,input,select'))return;document.querySelectorAll('textarea.usando').forEach(x=>x!==e.target&&x.classList.remove('usando'));if(e.target.matches('textarea'))e.target.classList.add('usando')});

 // ---------- Inicio ----------
 function inicio(){const body=$('#diaBody'),wb=body?.querySelector('.workbench'),al=$('#homeAlerts');if(!wb||!al||wb.dataset.simple)return;wb.dataset.simple='1';wb.querySelector('.workbench-top').after(al);
  const sub=wb.querySelector('.work-production header small');if(sub)sub.textContent='Toca una etapa para ver solo esas';
  const et=[...wb.querySelectorAll('.work-stage.has-orders')],ca=[...wb.querySelectorAll('.work-lane')];for(const s of et){s.setAttribute('role','button');s.tabIndex=0;s.setAttribute('aria-pressed','false');const t=()=>{const on=s.getAttribute('aria-pressed')!=='true';et.forEach(x=>x.setAttribute('aria-pressed',String(on&&x===s)));ca.forEach(x=>x.hidden=on&&x.dataset.e!==s.dataset.e)};s.onclick=t;s.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();t()}}}
  const b=document.createElement('button');b.type='button';b.className='avisos-mas';const ver=()=>{const n=al.querySelectorAll(':scope>details').length;al.classList.toggle('con-avisos',n>0);b.hidden=n<=3;const t=al.classList.contains('todos')?'Ver menos':`Ver ${n-3} ${n-3===1?'aviso':'avisos'} más`;if(b.textContent!==t)b.textContent=t;if(al.lastElementChild!==b)al.append(b)};b.onclick=()=>{al.classList.toggle('todos');ver()};ver();new MutationObserver(ver).observe(al,{childList:true})}
 const _dia=miDia;miDia=async function(){const p=_dia.apply(this,arguments),t=setInterval(inicio,40);try{return await p}finally{clearInterval(t);inicio()}};
})();
