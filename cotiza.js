// Cotizaciones por enlace (lado del taller): enviar, ver qué respondió el cliente y convertir en orden.
(()=>{'use strict';
 const SN={si:'Sí',no:'No',no_se:'No sabe'},cot=id=>'COT-'+String(id).padStart(4,'0'),pesos=n=>'$'+Number(n||0).toLocaleString('es-MX',{maximumFractionDigits:2}),
  cuando=f=>new Date(f).toLocaleString('es-MX',{day:'numeric',month:'short',hour:'numeric',minute:'2-digit'}),eq=q=>[q.marca,q.modelo].filter(x=>String(x||'').trim()).join(' ')||'equipo',
  base=()=>((window.TALLER_CONFIG||{}).publicUrl||'https://francisco139595.github.io/francisco-tech-lab/orden.html').replace(/orden\.html.*$/,'cotizacion.html'),
  enlace=q=>`${base()}?c=${encodeURIComponent(q.enlace_token)}`,buscar=id=>quotesCache.find(x=>x.id===id),
  nuevoToken=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'[x&63]).join('');
 async function cambiar(q,d){const a=await api('/rest/v1/cotizaciones?id=eq.'+q.id,{method:'PATCH',headers:{Prefer:'return=representation'},body:JSON.stringify(d)}),n=Array.isArray(a)?a[0]:a;if(!n)throw Error('La cotización ya no existe');Object.assign(q,n);return q}

 // Mensaje corto de WhatsApp: el precio y las condiciones se ven en la página.
 function mensajeEnlace(q,url){const n=String(q.cliente_nombre||'').trim().split(/\s+/)[0]||'',ya=q.respuesta;return `Hola${n?' '+n:''} 👋 Soy Francisco, de *Francisco Tech Lab*.\n\n${ya?'Aquí puedes consultar':'Ya está lista'} la cotización de tu *${eq(q)}*.${ya?'':' Ábrela aquí para ver el precio y la garantía, y aprobarla si estás de acuerdo:'}\n${url}\n\nSi tienes alguna duda, escríbeme por aquí.`}
 async function activar(q){
  if(!(q.opciones||[]).some(o=>Number(o.precio)>0)&&!Number(q.total)){toast('Primero ponle precio a la cotización');return false}
  if(q.estado==='vencida'){if(!await preguntar(`La cotización ${cot(q.id)} ya venció.\n¿Renovarla desde hoy, con ${q.vigencia_dias||15} días de vigencia?`,{ok:'Renovar'}))return false;await cambiar(q,{estado:'pendiente',creado:new Date().toISOString()})}
  if(!q.enlace_token||!q.enlace_activo)await cambiar(q,{enlace_activo:true,enlace_token:q.enlace_token||nuevoToken()});return true}
 window.enviarCotizacion=async q=>{try{if(!await activar(q))return;let t=String(q.cliente_contacto||'').replace(/\D/g,'');if(t.length===10)t='52'+t;if(t.length<11)toast('Sin teléfono: elige el contacto en WhatsApp');window.open((t.length>=11?'https://wa.me/'+t:'https://wa.me/')+'?text='+encodeURIComponent(mensajeEnlace(q,enlace(q))),'_blank','noopener');if($('#quoteRows'))renderQuotes()}catch(e){toast('No se pudo preparar el enlace: '+e.message)}};
 quoteWhatsApp=id=>{const q=buscar(id);if(q)return enviarCotizacion(q)};
 window.cotAccion=async(id,a)=>{const q=buscar(id);if(!q)return;try{
  if(a==='copiar'){if(!await activar(q))return;await navigator.clipboard.writeText(enlace(q));toast('Enlace copiado');renderQuotes()}
  if(a==='ver'){const w=window.open('','_blank');if(!await activar(q)){w?.close();return}const u=enlace(q)+'&vista=1';if(w&&w.location)w.location.href=u;else window.open(u,'_blank');renderQuotes()}
  if(a==='apagar'&&await preguntar('¿Desactivar el enlace?\nTu cliente ya no podrá abrir esta cotización. Lo puedes activar otra vez.',{ok:'Desactivar'})){await cambiar(q,{enlace_activo:false});renderQuotes();toast('Enlace desactivado')}
  if(a==='otra'&&await preguntar('¿Pedir una respuesta nueva?\nSe quita la respuesta actual para que tu cliente pueda contestar otra vez. La contraseña que dejó se conserva.',{ok:'Pedir otra'})){await cambiar(q,{respuesta:null,estado:'pendiente'});renderQuotes()}
  if(a==='clave'){const i=document.createElement('input');i.value=q.clave_cliente;bigLock(i);document.querySelector('#lockBig [data-edit]')?.remove()}
 }catch(e){toast(e.message)}};

 function respuestaHtml(q){const r=q.respuesta;if(!r)return q.enlace_activo&&q.estado==='pendiente'?`<p class="cot-linea">${q.visto?`La abrió el ${esc(cuando(q.visto))} · falta su respuesta`:'Enlace activo. Todavía no la abre.'}</p>`:'';
  if(r.decision!=='aceptar')return `<div class="cot-resp no"><b>Respondió que por ahora no</b><small>${esc(cuando(r.fecha))}</small>${r.motivo?`<p>${esc(r.motivo)}</p>`:''}</div>`;
  const op=r.opcion||{},d=[['Opción',`${op.nombre||''} · ${pesos(op.precio)}`],['Tipo de pieza',op.pieza&&PIEZAS[op.pieza]+(r.acepto_pieza?' (la aceptó)':'')],['Se mojó',SN[r.mojado]],['Lo abrieron antes',SN[r.abierto]],['Tiene respaldo',SN[r.respaldo]],['Otras fallas',r.fallas]].filter(x=>x[1]),k=q.clave_cliente;
  return `<div class="cot-resp"><b>Aprobada por ${esc(r.nombre||'el cliente')}</b><small>${esc(cuando(r.fecha))}</small><dl>${d.map(x=>`<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join('')}<div><dt>Contraseña</dt><dd>${k?`<button type="button" onclick="cotAccion(${q.id},'clave')">Ver contraseña</button>`:r.clave_tipo==='no_tiene'?'No tiene':'La da en persona'}</dd></div></dl></div>`}
 const clase={pendiente:'',aceptada:'ok',rechazada:'mal',vencida:'mal',convertida:'ok'};
 renderQuotes=function(){const h=$('#quoteRows');if(!h)return;const t=($('#quoteSearch')?.value||'').trim().toLowerCase(),f=$('#quoteStates .active')?.dataset.state||'todos';
  const ver=quotesCache.filter(q=>(f==='todos'||q.estado===f)&&(!t||[cot(q.id),q.cliente_nombre,q.cliente_contacto,q.marca,q.modelo,q.descripcion,q.notas,...(q.opciones||[]).map(o=>o.nombre)].join(' ').toLowerCase().includes(t)));
  ver.sort((a,b)=>(b.estado==='aceptada')-(a.estado==='aceptada'));
  h.innerHTML=ver.map(q=>{const conv=q.estado==='convertida',btn=(a,x,c='')=>`<button type="button"${c?` class="${c}"`:''} onclick="${a}">${x}</button>`;
   return `<article class="panel cot-card"><div class="row space"><b>${cot(q.id)} · ${esc(q.cliente_nombre||'Sin cliente')}</b><span class="badge ${clase[q.estado]||''}">${esc(q.estado)}</span></div><p>${esc(eq(q))}${q.descripcion?' · '+esc(q.descripcion):''}<br><small>${fmtDate(q.creado)} · ${(q.opciones||[]).length>1?'desde ':''}${pesos(q.total)}</small></p>${respuestaHtml(q)}<div class="row">${q.estado==='aceptada'?btn(`convertQuote(${q.id})`,'Convertir en orden','primary'):''}${conv?(q.reparacion_id?btn(`openDetail(${q.reparacion_id})`,'Ver orden #'+q.reparacion_id,'primary'):''):btn(`quoteWhatsApp(${q.id})`,'📲 Enviar enlace',q.estado==='aceptada'?'':'primary')}${btn(`quoteForm(${q.id})`,'Editar')}</div><details class="cot-mas"><summary>Más opciones</summary><div class="row">${conv?'':btn(`cotAccion(${q.id},'ver')`,'Ver como cliente')+btn(`cotAccion(${q.id},'copiar')`,'Copiar enlace')+(q.enlace_activo?btn(`cotAccion(${q.id},'apagar')`,'Desactivar enlace'):'')+(q.respuesta?btn(`cotAccion(${q.id},'otra')`,'Pedir otra respuesta'):'')+(q.estado!=='aceptada'?btn(`convertQuote(${q.id})`,'Convertir en orden'):'')}${btn(`quoteWhatsapp(${q.id})`,'Copiar todo en texto')}${btn(`quotePrint(${q.id})`,'Imprimir / PDF')}${btn(`quoteDelete(${q.id})`,'Borrar','danger')}</div></details></article>`}).join('')||`<p class="panel muted">${quotesCache.length?'Ninguna cotización coincide.':'Aún no tienes cotizaciones. Toca “＋ Nueva cotización”.'}</p>`};

 // Convertir: lo que aprobó el cliente pasa a la orden, y su mismo enlace se vuelve el de seguimiento.
 const _conv=convertQuote;convertQuote=async function(id){const q=buscar(id);if(!q)return;let ops=(q.opciones||[]).filter(o=>o.nombre||Number(o.precio));if(!ops.length)return _conv(id);
  try{const [f]=await api('/rest/v1/cotizaciones?select=*&id=eq.'+id);if(!f)return toast('Esa cotización ya no existe');Object.assign(q,f);ops=(q.opciones||[]).filter(o=>o.nombre||Number(o.precio))}catch(e){return toast('No se pudo leer la cotización: '+e.message)}
  if(q.estado==='convertida')return toast('Ya se convirtió en la orden #'+q.reparacion_id);
  const r=q.respuesta?.decision==='aceptar'?q.respuesta:null;let o=r?.opcion;
  if(!o&&ops.length>1){const n=await elegir('¿Qué opción eligió el cliente?',ops.map(x=>`${x.nombre} — ${pesos(x.precio)}`));if(n===null)return;o=ops[n]}o=o||ops[0];
  if(!await preguntar(`¿Crear la orden de ${q.cliente_nombre||'este cliente'}?\n${eq(q)} · ${o.nombre} · ${pesos(o.precio)}`,{ok:'Crear orden'}))return;
  const ant=Number(q.anticipo)||0,pagado=ant>0&&await preguntar(`¿Ya te pagó el anticipo de ${pesos(ant)}?`,{ok:'Sí, ya lo pagó',cancelar:'Todavía no'});
  const nota=r?[`Aprobó ${cot(id)} por enlace el ${new Date(r.fecha).toLocaleString('es-MX',{day:'numeric',month:'long',year:'numeric',hour:'numeric',minute:'2-digit'})} (${r.nombre}).`,r.mojado&&`¿Se ha mojado? ${SN[r.mojado]}.`,r.abierto&&`¿Lo han abierto antes? ${SN[r.abierto]}.`,r.respaldo&&`¿Tiene respaldo? ${SN[r.respaldo]}.`,r.fallas&&`Otras fallas que mencionó: ${r.fallas}`,!q.clave_cliente&&(r.clave_tipo==='no_tiene'?'Dijo que no tiene contraseña.':'Dará la contraseña en persona.')].filter(Boolean).join('\n'):'';
  const g=String(o.garantia||'').trim(),garantia=/^sin garant/i.test(g)?'Sin garantía (0 días)':g.match(/\d+(?:[.,]\d+)?\s*(?:d[ií]a|semana|mes|a[ñn]o)(?:e?s)?/i)?.[0]||'30 días';
  try{const rep=await post('/api/reparaciones',{tipo_equipo:q.tipo_equipo,marca:q.marca,modelo:q.modelo,falla_reportada:q.descripcion,trabajo_realizado:o.nombre,costo:Number(o.precio||0),anticipo:pagado?ant:0,detalles:{garantia,...(o.pieza?{pieza_tipo:o.pieza}:{})},...(q.clave_cliente?{patron_clave:q.clave_cliente}:{}),...(nota?{notas:nota}:{}),...(q.enlace_activo?{enlace_token:nuevoToken(),enlace_activo:true}:{}),...(await clienteDeCotizacion(q))});
   await cambiar(q,{estado:'convertida',reparacion_id:rep.id});toast(`Orden #${rep.id} creada${ant>0&&!pagado?'. Anota el anticipo cuando te lo paguen.':''}`);tabset('Cotizaciones')}catch(e){alert('No se pudo crear la orden: '+e.message)}};

 // En el formulario: se ve el mensaje corto y, aparte, la versión completa en texto.
 const _form=quoteForm;quoteForm=async function(id){const r=await _form.apply(this,arguments),p=$('#qPreview');if(!p)return r;const t=p.previousElementSibling;if(t)t.textContent='Mensaje de WhatsApp';
  const corto=document.createElement('pre');corto.className='cotPreview';corto.id='qCorto';const det=document.createElement('details');det.className='cot-mas';det.innerHTML='<summary>Ver todo en texto</summary>';p.before(corto);p.after(det);det.append(p);
  const pinta=()=>{corto.textContent=mensajeEnlace({cliente_nombre:$('#qCliente')?.value,marca:$('#qMarca')?.value,modelo:$('#qModelo')?.value},'(aquí va el enlace de su cotización)')};pinta();new MutationObserver(pinta).observe(p,{childList:true,characterData:true,subtree:true});
  const b=$('#quoteWhatsAppBtn');if(b)b.textContent='📲 Guardar y enviar enlace';const c=$('#qCopy');if(c)c.textContent='Copiar todo en texto';return r};

 // Aviso en Inicio cuando un cliente ya aprobó.
 const _dia=miDia;miDia=async function(){await _dia.apply(this,arguments);const al=$('#homeAlerts');if(!al||al.dataset.cot||tab!=='Reparaciones')return;al.dataset.cot='1';let a=[];try{a=await api('/rest/v1/cotizaciones?select=id,cliente_nombre,marca,modelo,respuesta&estado=eq.aceptada&respuesta=not.is.null&order=actualizado.desc&limit=20')}catch{return}if(!a.length||!al.isConnected)return;
  al.insertAdjacentHTML('afterbegin',`<details open><summary>🎉 ${a.length===1?'1 cliente aprobó su cotización':`${a.length} clientes aprobaron su cotización`}</summary><div class="panel">${a.map(q=>`<div class="fila"><span><b>${esc(q.cliente_nombre||'Cliente')}</b><small>${cot(q.id)} · ${esc(eq(q))} · ${esc(pesos(q.respuesta?.opcion?.precio))}</small></span></div>`).join('')}<button type="button" onclick="tabset('Cotizaciones')">Ver cotizaciones</button></div></details>`)};
})();
