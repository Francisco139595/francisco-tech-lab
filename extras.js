// Cobros y corte de caja, mensajes editables, equipos olvidados, lista de compras, tipo de pieza y copia en Google Drive.
(()=>{'use strict';
 const num=x=>Number(String(x??'').replace(/[$,\s]/g,''))||0,pesos=n=>(n<0?'−$':'$')+Math.abs(Number(n||0)).toLocaleString('es-MX',{minimumFractionDigits:Number(n)%1?2:0,maximumFractionDigits:2});
 const dia=f=>{const s=String(f||'');if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;const d=new Date(s);return isNaN(d)?'':`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
 const equipo=r=>[r.marca,r.modelo].filter(x=>String(x||'').trim()).join(' ')||'equipo',nombre1=r=>String(r.cliente_nombre||'').trim().split(/\s+/)[0]||'';
 const ajuste=async k=>{try{return(await Nube.rest(`/rest/v1/ajustes?clave=eq.${k}&select=valor`))[0]?.valor||null}catch{return null}};
 const guardaAjuste=(k,v)=>Nube.rest('/rest/v1/ajustes?on_conflict=clave',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({clave:k,valor:v})});
 const seccion=(n,f)=>{window.SECCIONES_TALLER[n]=f};

 // ---------- Cobros: qué dinero entró, cuándo y cómo ----------
 const FORMAS=['Efectivo','Transferencia','Tarjeta','Otro'],SIN='Sin anotar',abonosDe=d=>Array.isArray(d?.abonos)?d.abonos:[],base=o=>Math.round((num(o.anticipo)-abonosDe(o.detalles).reduce((n,a)=>n+num(a.monto),0))*100)/100;
 function pagos(o){const d=o.detalles||{},l=abonosDe(d).map((a,i)=>({o,que:'Abono',i,fecha:dia(a.fecha),monto:num(a.monto),forma:a.forma_pago||SIN}));
  const b=base(o);if(b>0)l.push({o,que:'Anticipo',fecha:dia(d.anticipo_fecha||o.fecha_ingreso||o.creado),monto:b,forma:d.anticipo_forma||SIN});
  const r=Math.round((num(o.costo)-num(o.anticipo))*100)/100;if(o.estado==='entregado'&&r>0)l.push({o,que:'Al entregar',fecha:dia(d.pago_final?.fecha||o.fecha_entrega||o.actualizado),monto:r,forma:d.pago_final?.forma||SIN});return l}
 const cobradoEn=(rows,f)=>rows.flatMap(pagos).filter(p=>p.fecha===f).reduce((n,p)=>n+p.monto,0);
 // Al guardar: anota la fecha del anticipo, conserva lo que la pantalla abierta no conoce y pregunta cómo pagó al entregar.
 const _api=api;api=async function(url,opt={}){const m=String(opt.method||'GET').toUpperCase(),t=String(url).match(/^\/api\/reparaciones(?:\/(\d+))?$/);if(!t||!['POST','PUT'].includes(m))return _api.apply(this,arguments);
  let p;try{p=JSON.parse(opt.body||'{}')}catch{return _api.apply(this,arguments)}let old=null;
  if(m==='PUT'){try{old=await _api(`/api/reparaciones/${t[1]}?solo=1`)}catch{}if(old&&p.detalles){for(const k of ['pago_final','recordatorios','anticipo_fecha'])if(old.detalles?.[k]!=null&&!(k in p.detalles))p.detalles[k]=old.detalles[k]}}
  if(p.detalles&&'anticipo'in p){const b=base(p);if(b>0&&(!old||b!==base(old)))p.detalles.anticipo_fecha=hoyLocal()}
  const r=await _api.call(this,url,{...opt,body:JSON.stringify(p)});
  if(old&&p.estado==='entregado'&&old.estado!=='entregado'){const o={...old,...p},resta=num(o.costo)-num(o.anticipo);if(resta>0)setTimeout(()=>preguntaPago(t[1],resta),60)}return r};
 async function preguntaPago(id,resta){const n=await elegir(`¿Cómo te pagó los ${pesos(resta)}?`,[...FORMAS,'Después lo anoto']);if(n==null||n>=FORMAS.length)return;await ponForma(id,'Al entregar',FORMAS[n])}
 async function ponForma(id,que,forma,i){try{const c=await _api('/api/reparaciones/'+id),d={...(c.detalles||{})};if(que==='Al entregar')d.pago_final={forma,fecha:d.pago_final?.fecha||dia(c.fecha_entrega)||hoyLocal()};else if(que==='Anticipo')d.anticipo_forma=forma;else d.abonos=abonosDe(d).map((a,j)=>j===i?{...a,forma_pago:forma}:a);
  await _api('/api/reparaciones/'+id,{method:'PUT',body:JSON.stringify({detalles:d})});if(detail?.id===Number(id)&&detail.detalles)Object.assign(detail.detalles,d);return true}catch(e){toast('No se anotó la forma de pago: '+e.message)}}

 let caja={modo:'dia',fecha:null};
 const masDias=(f,n)=>{const d=new Date(f+'T12:00');d.setDate(d.getDate()+n);return dia(d)};
 function rango(){const f=caja.fecha;if(caja.modo==='dia')return[f,f];if(caja.modo==='mes'){const [a,m]=f.split('-').map(Number);return[f.slice(0,8)+'01',dia(new Date(a,m,0))]}const w=(new Date(f+'T12:00').getDay()+6)%7;return[masDias(f,-w),masDias(f,6-w)]}
 async function cajaView(v){caja.fecha||=hoyLocal();v.innerHTML=`<section class="panel"><div class="row space"><h2>Corte de caja</h2><input id="cjFecha" type="date" aria-label="Fecha" value="${caja.fecha}"></div><div class="chips cj-modos" role="group" aria-label="Periodo">${[['dia','Día'],['semana','Semana'],['mes','Mes']].map(([k,t])=>`<button type="button" class="chip${caja.modo===k?' active':''}" data-m="${k}">${t}</button>`).join('')}</div><div id="cjRes">Cargando…</div></section><section class="panel"><div class="row space"><h3>Cobros</h3><button type="button" id="cjCopia">Copiar corte</button></div><div id="cjLista"></div></section>`;
  let texto='';const carga=async()=>{const [a,b]=rango();let os,gs;try{[os,gs]=await Promise.all([_api('/api/reparaciones'),Nube.rest(`/rest/v1/gastos?select=*&fecha=gte.${a}&fecha=lte.${b}&order=fecha.desc`)])}catch(e){if($('#cjRes'))$('#cjRes').textContent='No se pudo cargar: '+e.message;return}if(!$('#cjRes'))return;
   const l=os.flatMap(pagos).filter(p=>p.fecha>=a&&p.fecha<=b).sort((x,y)=>y.fecha.localeCompare(x.fecha)||y.o.id-x.o.id),por=f=>l.filter(p=>p.forma===f).reduce((n,p)=>n+p.monto,0),tot=l.reduce((n,p)=>n+p.monto,0),gas=gs.reduce((n,g)=>n+num(g.monto),0),per=a===b?fechaLista(a):`${fechaLista(a)} al ${fechaLista(b)}`,fs=[...FORMAS,SIN].filter(f=>f==='Efectivo'||f==='Transferencia'||f==='Tarjeta'||por(f)>0);
   $('#cjRes').innerHTML=`<p class="muted">${esc(per)}</p><dl class="gas-res">${fs.map(f=>`<div${f===SIN?' class="cj-sin"':''}><dt>${f}</dt><dd>${pesos(por(f))}</dd></div>`).join('')}<div class="gas-total"><dt>Total cobrado</dt><dd>${pesos(tot)}</dd></div>${gas?`<div><dt>Gastos anotados</dt><dd>−${pesos(gas)}</dd></div>`:''}</dl>${por(SIN)?'<p class="muted">Toca “Anotar” en los cobros de abajo para decir cómo te pagaron.</p>':''}`;
   $('#cjLista').innerHTML=l.map((p,i)=>`<div class="fila"><span><b>${pesos(p.monto)} · ${esc(p.forma)}</b><small>${p.que} · #${p.o.id} ${esc(equipo(p.o))} · ${esc(fechaLista(p.fecha))}</small></span><span class="fila-acc"><button type="button" data-f="${i}">${p.forma===SIN?'Anotar':'Cambiar'}</button><button type="button" data-o="${p.o.id}">Ver orden</button></span></div>`).join('')||'<p class="muted">No hay cobros en este periodo.</p>';
   texto=`Corte de caja · ${per}\n${fs.map(f=>`${f}: ${pesos(por(f))}`).join('\n')}\nTotal cobrado: ${pesos(tot)}${gas?`\nGastos anotados: ${pesos(gas)}`:''}`;
   $('#cjLista').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.o)return openDetail(Number(b.dataset.o));const p=l[b.dataset.f],n=await elegir(`¿Cómo te pagaron los ${pesos(p.monto)}?`,FORMAS);if(n!=null&&await ponForma(p.o.id,p.que,FORMAS[n],p.i))carga()}};
  $('#cjFecha').onchange=e=>{if(e.target.value){caja.fecha=e.target.value;carga()}};v.querySelector('.cj-modos').onclick=e=>{const b=e.target.closest('[data-m]');if(!b)return;caja.modo=b.dataset.m;v.querySelectorAll('.cj-modos .chip').forEach(x=>x.classList.toggle('active',x===b));carga()};
  $('#cjCopia').onclick=()=>navigator.clipboard.writeText(texto).then(()=>toast('Corte copiado')).catch(()=>toast('No se pudo copiar'));carga()}
 seccion('Caja',cajaView);

 // ---------- Mensajes de WhatsApp editables ----------
 const H='Hola {nombre} 👋 Soy Francisco, de *Francisco Tech Lab*.\n\n',SIG='\n\nSigue el avance de tu reparación aquí:\n{enlace}';
 const BASE={
  recibido:['Equipo recibido',H+'Ya recibimos tu *{equipo}* en el taller.'+SIG],
  diagnostico:['En revisión',H+'Ya estamos revisando tu *{equipo}* para encontrar la falla.'+SIG],
  diagnostico_listo:['Ya se sabe qué necesita',H+'Ya revisamos tu *{equipo}*. Lo que necesita es: *{reparacion}*.'+SIG],
  esperando_pieza:['Esperando pieza',H+'Ya pedimos la pieza de tu *{equipo}*. En cuanto llegue, empezamos con la reparación.'+SIG],
  pieza_llego:['Llegó la pieza',H+'¡Ya llegó la pieza de tu *{equipo}* y comenzamos la reparación! 🔧'+SIG],
  en_reparacion:['En reparación',H+'¡Ya comenzó la reparación de tu *{equipo}*! 🔧'+SIG],
  listo:['Listo para recoger',H+'¡Buenas noticias! Tu *{equipo}* ya está listo. Ya puedes pasar por él. 🎉\n\nQueda por pagar: *{resta}*.\n\nAquí puedes ver el estado y las fotos:\n{enlace}'],
  no_reparado:['No se pudo reparar',H+'Ya terminamos de revisar tu *{equipo}*. Puedes pasar por él y te explico lo que encontramos.\n\nAquí puedes ver los detalles:\n{enlace}'],
  entregado:['Equipo entregado',H+'Gracias por tu confianza. Ya te entregamos tu *{equipo}*.\n\nEn este enlace puedes consultar tu garantía:\n{enlace}\n\nSi te gustó el servicio, me ayudas mucho con una reseña:\n{resena}'],
  entregado_sin:['Devuelto sin reparar',H+'Ya te devolvimos tu *{equipo}*. Gracias por tu confianza; aquí estamos para lo que necesites.'],
  recordar:['Recordatorio (3 días listo)',H+'Te recuerdo que tu *{equipo}* ya está listo. ¿Qué día te queda bien pasar?\n\nQueda por pagar: *{resta}*.'],
  olvidado_15:['Recordatorio de 15 días',H+'Tu *{equipo}* lleva {dias} días listo y todavía te espera aquí. ¿Me dices qué día pasas por él?\n\nQueda por pagar: *{resta}*.'],
  olvidado_30:['Recordatorio de 30 días',H+'Tu *{equipo}* ya lleva {dias} días listo para entregarse. Por favor confírmame qué día pasas, o si alguien más lo va a recoger.\n\nQueda por pagar: *{resta}*.'],
  olvidado_60:['Recordatorio de 60 días',H+'Te escribo otra vez porque tu *{equipo}* lleva {dias} días listo y no he podido entregártelo. Respóndeme este mensaje, por favor, para ponernos de acuerdo.\n\nQueda por pagar: *{resta}*.']};
 const DATOS={nombre:'Nombre del cliente',equipo:'Marca y modelo',reparacion:'Qué se le va a hacer',resta:'Lo que falta pagar',dias:'Días que lleva listo',enlace:'Enlace de seguimiento',resena:'Tu enlace de reseñas'};
 let msj=null,pide=null;const cargaMsj=()=>pide||=ajuste('mensajes').then(v=>{msj=v&&typeof v==='object'?v:{}; return msj});
 // Un párrafo que usa un dato vacío se quita completo; el saludo se queda.
 const llenar=(t,d)=>t.split(/\n{2,}/).filter((p,i)=>!i||![...p.matchAll(/\{(\w+)\}/g)].some(m=>m[1]in DATOS&&!String(d[m[1]]??'').trim())).join('\n\n').replace(/\{(\w+)\}/g,(x,k)=>k in DATOS?String(d[k]??'').replace(/\*/g,''):x).replace(/ {2,}/g,' ').trim();
 const clave=(o,estado,antes)=>{const nr=window.sinReparar?.({...o,estado});return estado==='entregado'?(nr?'entregado_sin':'entregado'):nr&&['diagnostico','listo'].includes(estado)?'no_reparado':estado==='diagnostico'&&String(o.trabajo_realizado||'').trim()?'diagnostico_listo':estado==='en_reparacion'&&antes==='esperando_pieza'?'pieza_llego':estado};
 const corta=(t,n)=>{t=String(t||'').split(/[.\n]/)[0].replace(/\*/g,'').trim();return t.length>n?t.slice(0,n-1).replace(/\s+\S*$/,'')+'…':t};
 window.mensajeOrden=async(o,k,mas={})=>{const m=await cargaMsj(),r=restaOrden(o);return llenar(m.plantillas?.[k]||BASE[k][1],{nombre:nombre1(o),equipo:equipo(o),reparacion:corta(o.trabajo_realizado,90),resta:r>0?pesos(r):'',resena:m.resena||'',...mas})};
 window.claveMensaje=clave;window.hayMensaje=k=>k in BASE;
 async function mensajesView(v){v.innerHTML='<section class="panel"><p class="muted">Cargando…</p></section>';pide=null;const m=await cargaMsj(),pl={...(m.plantillas||{})};if(tab!=='Mensajes')return;const EJ={nombre:'Ana',equipo:'Samsung A54',reparacion:'cambio de batería',resta:'$450',dias:'15',enlace:'(enlace de su orden)'};
  v.innerHTML=`<section class="panel"><h2>Mensajes de WhatsApp</h2><p class="muted">Lo que está entre llaves se llena solo, como {nombre} o {equipo}. Si un dato no existe, ese párrafo no se manda.</p><form id="mjRes" class="mj-res"><label>Tu enlace de reseñas de Google (opcional)<input name="r" type="url" inputmode="url" value="${esc(m.resena||'')}" placeholder="https://g.page/r/…"></label><button class="primary">Guardar</button></form><p class="muted">Con el enlace, el mensaje de entrega le pide una reseña. Sin él, ese párrafo no sale.</p></section>${Object.entries(BASE).map(([k,[t,b]])=>`<details class="panel mj" data-k="${k}"><summary><b>${t}</b><small>${pl[k]?'Cambiado por ti':'Original'}</small></summary><textarea rows="8" data-voice-ready="1" aria-label="Mensaje: ${t}">${esc(pl[k]||b)}</textarea><div class="mj-datos" role="group" aria-label="Agregar dato">${Object.entries(DATOS).map(([d,n])=>`<button type="button" data-d="${d}" title="${n}">{${d}}</button>`).join('')}</div><p class="muted">Así lo verá tu cliente:</p><pre class="cotPreview"></pre><div class="row"><button type="button" class="primary" data-g>Guardar</button><button type="button" data-b>Volver al original</button></div></details>`).join('')}`;
  const ver=d=>d.querySelector('pre').textContent=llenar(d.querySelector('textarea').value,{...EJ,resena:msj.resena||''}),guarda=async()=>{await guardaAjuste('mensajes',{plantillas:pl,resena:msj.resena||''});msj={plantillas:{...pl},resena:msj.resena||''};pide=Promise.resolve(msj)};
  v.querySelectorAll('.mj').forEach(d=>{const t=d.querySelector('textarea'),k=d.dataset.k,s=d.querySelector('summary small');d.ontoggle=()=>ver(d);t.oninput=()=>ver(d);d.onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.d){t.setRangeText(`{${b.dataset.d}}`,t.selectionStart,t.selectionEnd,'end');t.focus();return ver(d)}
    const quitar='b'in b.dataset,x=t.value.trim();if(!quitar&&!x)return toast('Escribe el mensaje');const ant=pl[k];if(quitar||x===BASE[k][1])delete pl[k];else pl[k]=x;if(quitar)t.value=BASE[k][1];try{await guarda();s.textContent=pl[k]?'Cambiado por ti':'Original';ver(d);toast(quitar?'Mensaje original recuperado':'Mensaje guardado')}catch(z){ant?pl[k]=ant:delete pl[k];toast('No se guardó: '+z.message)}}});
  $('#mjRes').onsubmit=async e=>{e.preventDefault();let u=e.target.r.value.trim();if(u&&!/^https:\/\//.test(u))return toast('El enlace debe empezar con https://');const a=msj.resena;msj.resena=u;try{await guarda();toast('Guardado')}catch(z){msj.resena=a;toast('No se guardó: '+z.message)}}}
 seccion('Mensajes',mensajesView);

 // ---------- Equipos que nadie ha recogido ----------
 const listoDesde=r=>diasDesde(r.detalles?.fecha_etapa||r.fecha_ingreso||r.creado)||0,nivel=d=>d>=60?'olvidado_60':d>=30?'olvidado_30':d>=15?'olvidado_15':'recordar';
 window.olvidadosHtml=l=>{l=[...l].sort((a,b)=>listoDesde(b)-listoDesde(a));const falta=l.filter(r=>!r.detalles?.recordatorios?.[nivel(listoDesde(r))]).length;
  return `<details><summary>📦 ${l.length===1?'1 equipo sin recoger':`${l.length} equipos sin recoger`}${falta?` · ${falta} por avisar`:''}</summary><div class="panel">${l.map(r=>{const d=listoDesde(r),n=nivel(d),ya=r.detalles?.recordatorios?.[n];return `<div class="fila" data-olv="${r.id}" data-n="${n}"><span><b>${esc(r.cliente_nombre||'Cliente')}</b><small>#${r.id} · ${esc(equipo(r))} · listo hace ${d} días</small><small>${ya?`Avisado el ${esc(fechaLista(ya))}`:'Toca avisarle'}</small></span><span class="fila-acc">${waLink(r.cliente_telefono)?`<button type="button" data-avisa>WhatsApp</button>`:'<small class="muted">Sin teléfono</small>'}</span></div>`}).join('')}</div></details>`};
 document.addEventListener('click',async e=>{const b=e.target.closest('[data-avisa]');if(!b)return;const f=b.closest('[data-olv]'),id=f.dataset.olv,n=f.dataset.n;b.disabled=true;try{const o=await _api('/api/reparaciones/'+id),t=await mensajeOrden(o,n,{dias:String(listoDesde(o))});window.open(waLink(o.cliente_telefono)+'?text='+encodeURIComponent(t),'_blank','noopener');
   await _api('/api/reparaciones/'+id,{method:'PUT',body:JSON.stringify({detalles:{...(o.detalles||{}),recordatorios:{...(o.detalles?.recordatorios||{}),[n]:hoyLocal()}}})});const s=f.querySelectorAll('small')[1];if(s)s.textContent='Avisado hoy'}catch(x){toast('No se pudo: '+x.message)}finally{b.disabled=false}});

 // ---------- Lista de compras ----------
 async function comprasView(v){v.innerHTML='<section class="panel"><div class="row space"><h2>Lista de compras</h2><button type="button" id="cmCopia">Copiar lista</button></div><p class="muted">Se arma sola con las órdenes que esperan pieza y con lo que se está acabando en tu inventario.</p><div id="cmLista">Cargando…</div><form id="cmForm" class="pen-form"><label class="pen-txt">Agregar algo más<input name="t" maxlength="160" required autocomplete="off" placeholder="Ej.: alcohol isopropílico"></label><button class="primary">Agregar</button></form></section>';
  let c,l=[];const carga=async()=>{let os,rs;try{[os,rs,c]=await Promise.all([_api('/api/reparaciones'),_api('/api/refacciones'),ajuste('compras')])}catch(e){if($('#cmLista'))$('#cmLista').textContent='No se pudo cargar: '+e.message;return}if(!$('#cmLista'))return;c={manual:Array.isArray(c?.manual)?c.manual:[],listas:c?.listas||{}};
   l=[...os.filter(o=>o.estado==='esperando_pieza').map(o=>({k:'o'+o.id,t:corta(o.trabajo_realizado||o.falla_reportada,80)||'Pieza',s:`Orden #${o.id} · ${equipo(o)}`,busca:[corta(o.trabajo_realizado||o.falla_reportada,60).replace(/^(cambio|reemplazo|instalaci[oó]n) de(l)? /i,''),equipo(o)],orden:o.id})),
    ...rs.filter(r=>num(r.cantidad)<=num(r.minimo)).map(r=>({k:`r${r.id}:${r.cantidad}`,t:r.nombre,s:`Inventario: quedan ${num(r.cantidad)}, mínimo ${num(r.minimo)}${r.proveedor?' · '+r.proveedor:''}`,busca:[r.nombre,'']})),...c.manual.map(m=>({k:'m'+m.id,t:m.texto,s:'Agregado por ti',manual:m.id}))];
   const falta=l.filter(x=>!c.listas[x.k]).length;$('#cmLista').innerHTML=(l.length?`<p><b>${falta?falta===1?'Falta 1 cosa':`Faltan ${falta} cosas`:'Ya compraste todo'}</b></p>`:'')+([...l].sort((a,b)=>!!c.listas[a.k]-!!c.listas[b.k]).map(x=>`<div class="fila ${c.listas[x.k]?'hecho':''}"><label class="pen-check"><input type="checkbox" data-k="${esc(x.k)}" ${c.listas[x.k]?'checked':''}><span>${esc(x.t)}<small>${esc(x.s)}</small></span></label><span class="fila-acc">${x.busca?`<button type="button" data-busca="${esc(x.k)}">Buscar</button>`:''}${x.orden?`<button type="button" data-orden="${x.orden}">Ver orden</button>`:''}${x.manual?`<button type="button" class="danger" data-q="${esc(x.manual)}" aria-label="Quitar">Quitar</button>`:''}</span></div>`).join('')||'<p class="muted">No hace falta comprar nada.</p>')};
  const guarda=async()=>{const vivas=new Set(l.map(x=>x.k));c.listas=Object.fromEntries(Object.entries(c.listas).filter(([k])=>vivas.has(k)));await guardaAjuste('compras',c)};
  $('#cmLista').onchange=async e=>{const i=e.target;if(!i.dataset.k)return;if(i.checked)c.listas[i.dataset.k]=hoyLocal();else delete c.listas[i.dataset.k];try{await guarda();carga()}catch(x){toast('No se guardó: '+x.message);carga()}};
  $('#cmLista').onclick=async e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.orden)return openDetail(Number(b.dataset.orden));if(b.dataset.busca){const x=l.find(y=>y.k===b.dataset.busca);tabset('Buscar refacción');const f=$('#buscadorRef form');if(f){f.elements.pieza.value=x.busca[0];f.elements.equipo.value=x.busca[1];f.elements.pieza.dataset.t=f.elements.equipo.dataset.t='1'}return}
   if(b.dataset.q){c.manual=c.manual.filter(m=>String(m.id)!==b.dataset.q);try{await guarda();carga()}catch(x){toast('No se guardó: '+x.message)}}};
  $('#cmForm').onsubmit=async e=>{e.preventDefault();const t=e.target.t.value.trim();if(!t||!c)return;c.manual.push({id:Date.now().toString(36),texto:t});try{await guarda();e.target.reset();carga()}catch(x){c.manual.pop();toast('No se guardó: '+x.message)}};
  $('#cmCopia').onclick=()=>{const t=l.filter(x=>!c.listas[x.k]).map(x=>`• ${x.t}${x.orden?` (${x.s})`:''}`).join('\n');if(!t)return toast('No hay nada pendiente por comprar');navigator.clipboard.writeText('Lista de compras\n'+t).then(()=>toast('Lista copiada')).catch(()=>toast('No se pudo copiar'))};carga()}
 seccion('Compras',comprasView);

 // ---------- Tipo de pieza ----------
 const PIEZAS={original:'Original nueva',generica:'Genérica nueva',reacondicionada:'Reacondicionada',usada:'Usada',no_lleva:'No lleva pieza'};
 window.PIEZAS=PIEZAS;window.adivinaPieza=t=>/usad|segunda mano|seminuev/i.test(t||'')?'usada':/reacond|refurb/i.test(t||'')?'reacondicionada':/gen[eé]ric|compatible|incell|premium/i.test(t||'')?'generica':/original|service ?pack|oem/i.test(t||'')?'original':'';
 window.piezaOpciones=s=>['<option value="">— Elegir —</option>',...Object.entries(PIEZAS).map(([k,t])=>`<option value="${k}" ${s===k?'selected':''}>${t}</option>`)].join('');
 const _fr=formRep;formRep=async function(){const r=await _fr.apply(this,arguments),f=$('#repForm');if(!f)return r;const d=(editing?detail?.detalles:null)||{};let b={};try{b=JSON.parse(localStorage.getItem(_draftKey())||'null')||{}}catch{}
  const pon=(despues,n,titulo,ops,val)=>{if(f.elements[n])return;const c=f.elements[despues]?.closest('label');if(!c)return;const l=document.createElement('label');l.innerHTML=`${titulo}<select name="${n}">${ops}</select>`;c.after(l);const x=b[n]!=null&&(!editing||b._v===Nube.version)?b[n]:val||'';l.lastChild.value=x};
  pon('trabajo_realizado','detail_pieza_tipo','Tipo de pieza (tu cliente la ve)',piezaOpciones(''),d.pieza_tipo);
  pon('anticipo','detail_anticipo_forma','¿Cómo pagó el anticipo?',`<option value="">— Sin anotar —</option>${FORMAS.map(x=>`<option>${x}</option>`).join('')}`,d.anticipo_forma);return r};
 const _ft=firmaTexto;firmaTexto=function(fase){const t=_ft.apply(this,arguments),p=$('#repForm')?.elements.detail_pieza_tipo?.value;if(!p||p==='no_lleva'||!PIEZAS[p])return t;return t+`\n\n${fase==='recibir'?'Acepto que se instale una pieza':'Se instaló una pieza'} ${PIEZAS[p].toLowerCase()}.`};

 // ---------- Ingresos y gastos en tu Google Drive ----------
 const guion=k=>`// Recibe los ingresos y gastos de tu taller y los escribe en una hoja de tu Drive.
const CLAVE = '${k}';
function doPost(e) {
  const turno = LockService.getScriptLock(); turno.waitLock(25000);
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.clave !== CLAVE) return responde({ error: 'La clave no coincide' });
    const p = PropertiesService.getScriptProperties(), id = p.getProperty('HOJA'); let h = null;
    if (id) try { h = SpreadsheetApp.openById(id); } catch (x) { h = null; }
    if (!h) { h = SpreadsheetApp.create('Taller - Ingresos y gastos'); p.setProperty('HOJA', h.getId()); }
    d.hojas.forEach(function (x) {
      const s = h.getSheetByName(x.nombre) || h.insertSheet(x.nombre);
      s.clearContents(); s.getRange(1, 1, x.filas.length, x.filas[0].length).setValues(x.filas);
      s.getRange(1, 1, 1, x.filas[0].length).setFontWeight('bold'); s.setFrozenRows(1);
    });
    const sobra = h.getSheetByName('Hoja 1') || h.getSheetByName('Sheet1');
    if (sobra && h.getSheets().length > d.hojas.length && sobra.getLastRow() === 0) h.deleteSheet(sobra);
    return responde({ ok: true, url: h.getUrl() });
  } catch (x) { return responde({ error: String(x) }); } finally { turno.releaseLock(); }
}
function responde(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
`;
 const celda=x=>typeof x==='number'?x:/^[=+\-@]/.test(x=String(x??''))?"'"+x:x;
 // Sin nombres, teléfonos, contraseñas ni series: solo el folio y el equipo.
 async function hojasDrive(){const [os,gs]=await Promise.all([_api('/api/reparaciones'),Nube.rest('/rest/v1/gastos?select=*&order=fecha.desc,id.desc&limit=5000')]),pg=os.flatMap(pagos).sort((a,b)=>b.fecha.localeCompare(a.fecha)),en=os.filter(o=>o.estado==='entregado'),mes=f=>String(f||'').slice(0,7),ms=[...new Set([...pg.map(p=>mes(p.fecha)),...gs.map(g=>mes(g.fecha)),...en.map(o=>mes(dia(o.fecha_entrega||o.actualizado)))].filter(Boolean))].sort().reverse(),s=(l,f)=>Math.round(l.reduce((n,x)=>n+f(x),0)*100)/100;
  const T=(nombre,cab,filas)=>({nombre,filas:[cab,...filas].map(f=>f.map(celda))});
  return[T('Resumen',['Mes','Cobrado','Piezas de equipos entregados','Gastos','Queda'],ms.map(m=>{const a=s(pg.filter(p=>mes(p.fecha)===m),p=>p.monto),b=s(en.filter(o=>mes(dia(o.fecha_entrega||o.actualizado))===m),costoOrden),c=s(gs.filter(g=>mes(g.fecha)===m),g=>num(g.monto));return[m,a,b,c,Math.round((a-b-c)*100)/100]})),
   T('Ingresos',['Fecha','Orden','Equipo','Tipo','Forma de pago','Monto'],pg.map(p=>[p.fecha,p.o.id,equipo(p.o),p.que,p.forma,p.monto])),T('Gastos',['Fecha','Concepto','Categoría','Monto','Notas'],gs.map(g=>[dia(g.fecha),g.concepto,g.categoria,num(g.monto),g.notas||'']))]}
 async function mandaDrive(cfg){const hojas=await hojasDrive(),r=await fetch(cfg.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({clave:cfg.clave,hojas}),redirect:'follow'}),j=await r.json().catch(()=>({error:'Google no respondió como se esperaba. Revisa que el acceso sea “Cualquier usuario”.'}));if(!j.ok)throw Error(j.error||'No se pudo guardar');const n={...cfg,ultimo:new Date().toISOString(),hoja:/^https:\/\/docs\.google\.com\//.test(j.url)?j.url:cfg.hoja||''};await guardaAjuste('drive',n);return n}
 const claveNueva=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'[x&63]).join('');
 async function panelDrive(v){const s=document.createElement('section');s.className='panel';s.id='panelDrive';v.append(s);let c=await ajuste('drive')||{};
  const pinta=()=>{s.innerHTML=c.url?`<h3>Ingresos y gastos en tu Drive</h3><p>${c.ultimo?`Última copia: <b>${esc(new Date(c.ultimo).toLocaleString('es-MX',{day:'numeric',month:'long',hour:'numeric',minute:'2-digit'}))}</b>`:'Conectado. Todavía no hay copias.'}</p><p class="muted">Se actualiza sola una vez al día, cuando abres la app.</p><div class="row"><button type="button" class="primary" data-ya>Actualizar ahora</button>${c.hoja?`<a class="button" target="_blank" rel="noopener noreferrer" href="${esc(c.hoja)}">Abrir la hoja</a>`:''}<button type="button" class="danger" data-off>Desconectar</button></div>`
   :`<h3>Ingresos y gastos en tu Drive</h3><p>Se conecta una sola vez y después se actualiza solo. No manda nombres, teléfonos ni contraseñas de clientes.</p><ol class="dr-pasos"><li>Copia el programa.<br><button type="button" data-copia>Copiar programa</button></li><li>Abre <a target="_blank" rel="noopener noreferrer" href="https://script.google.com/home/projects/create">script.google.com</a> con tu cuenta, borra lo que aparezca y pega.</li><li>Toca <b>Implementar → Nueva implementación</b> y elige <b>Aplicación web</b>.</li><li>En “Ejecutar como” deja <b>Yo</b>. En “Quién tiene acceso” elige <b>Cualquier usuario</b>. La clave del programa evita que otros escriban en tu hoja.</li><li>Autoriza con tu cuenta y copia la <b>URL de la aplicación web</b>.</li></ol><form class="mj-res"><label>Pega aquí la URL<input name="u" type="url" required placeholder="https://script.google.com/macros/s/…/exec"></label><button class="primary">Conectar</button></form>`};pinta();
  s.onclick=async e=>{const b=e.target.closest('button');if(!b)return;try{if('copia'in b.dataset){if(!c.clave){c={clave:claveNueva()};await guardaAjuste('drive',c)}await navigator.clipboard.writeText(guion(c.clave));toast('Programa copiado. Pégalo en script.google.com')}
    if('ya'in b.dataset){b.disabled=true;b.textContent='Guardando…';try{c=await mandaDrive(c);toast('Tu hoja de Drive está al día')}finally{pinta()}}
    if('off'in b.dataset&&await preguntar('¿Desconectar tu Drive?\nLa hoja que ya tienes no se borra, pero dejará de actualizarse.',{ok:'Desconectar'})){c={};await guardaAjuste('drive',c);pinta()}}catch(x){toast('No se pudo: '+x.message,'error')}};
  s.onsubmit=async e=>{e.preventDefault();const u=e.target.u.value.trim(),b=e.target.querySelector('button');if(!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u))return toast('Revisa la URL: debe empezar con https://script.google.com/macros/s/ y terminar en /exec','error');if(!c.clave)return toast('Primero copia el programa','error');b.disabled=true;b.textContent='Conectando…';try{c=await mandaDrive({...c,url:u});pinta();toast('Listo: tu hoja ya está en Drive')}catch(x){b.disabled=false;b.textContent='Conectar';toast('No se conectó: '+x.message,'error')}}}
 const _rv=window.SECCIONES_TALLER.Respaldos;seccion('Respaldos',async v=>{await _rv(v);if(tab==='Respaldos'&&!$('#panelDrive'))panelDrive(v)});
 setTimeout(async()=>{if(!Nube.session||!navigator.onLine)return;const c=await ajuste('drive');if(c?.url&&dia(c.ultimo)!==hoyLocal())mandaDrive(c).catch(e=>console.warn('Drive:',e.message))},25000);

 Object.assign(window,{pagosDe:pagos,cobradoEn,llenarMensaje:llenar,hojasDrive});
})();
