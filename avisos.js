// Al cambiar la etapa de una orden ofrece avisarle al cliente por WhatsApp, con su enlace de seguimiento.
// WhatsApp no permite que una página envíe sola: se abre el chat con el mensaje escrito y solo falta tocar Enviar.
(()=>{'use strict';
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'[x&63]).join('');
 let abierto=false;const hechos=new Map();
 async function ofrecer(id,estado,antes){if(!hayMensaje(estado)||abierto)return;const k=id+estado;if(Date.now()-(hechos.get(k)||0)<15000)return;hechos.set(k,Date.now());
  let o;try{o=await api('/api/reparaciones/'+id)}catch{return}if(o.estado!==estado)return;
  const tel=String(o.cliente_telefono||'').replace(/\D/g,''),num=tel.length===10?'52'+tel:tel;if(num.length<11){toast('Etapa guardada. Este cliente no tiene un teléfono de 10 números para avisarle.');return}
  for(let i=0;i<1200&&document.querySelector('dialog[open]');i++)await new Promise(r=>setTimeout(r,250));if(document.querySelector('dialog[open]'))return;
  const t=o.enlace_token||token(),link=`${(window.TALLER_CONFIG||{}).publicUrl||'https://francisco139595.github.io/francisco-tech-lab/orden.html'}?c=${encodeURIComponent(t)}`,n=String(o.cliente_nombre||'').trim().split(/\s+/)[0]||'tu cliente';
  const texto=await mensajeOrden({...o,estado},claveMensaje(o,estado,antes),{enlace:link});abierto=true;let v;try{v=await ventana({titulo:`¿Le avisas a ${n}?`,cancelar:'Ahora no',ok:'Abrir WhatsApp',html:`<p class="muted">La orden #${id} pasó a <b>${esc(names[estado]||estado)}</b>. El mensaje lleva su enlace; puedes cambiarlo antes de enviarlo.</p><label>Mensaje<textarea name="m" rows="9" data-voice-ready="1">${esc(texto)}</textarea></label>`,alAbrir:d=>d.querySelector('button[type=submit]').setAttribute('autofocus',''),leer:f=>{const m=f.elements.m.value.trim();if(!m)throw Error('Escribe el mensaje');return m}})}finally{abierto=false}
  if(!v)return;const chat=`https://wa.me/${num}?text=${encodeURIComponent(v)}`;
  // Primero se activa el enlace: al pasar a WhatsApp el teléfono puede pausar la app y tu cliente no podría abrirlo.
  if(!o.enlace_activo||!o.enlace_token){let fallo=null;const p=api('/rest/v1/reparaciones?id=eq.'+id,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({enlace_activo:true,enlace_token:t})}).catch(e=>{fallo=e}),aTiempo=await Promise.race([p.then(()=>true),new Promise(r=>setTimeout(()=>r(false),3500))]);if(!aTiempo)await p;
   if(fallo)return toast('No se abrió WhatsApp porque el enlace de tu cliente no se pudo activar: '+fallo.message,'error');
   if(detail?.id===id)Object.assign(detail,{enlace_activo:true,enlace_token:t});const c=$('#shareActive');if(c)c.checked=true;
   if(!aTiempo){await ventana({titulo:'El enlace ya está activo',ok:'',cancelar:'Cerrar',html:`<p><a class="button" target="_blank" rel="noopener" href="${esc(chat)}">Abrir WhatsApp</a></p>`});return}}
  window.open(chat,'_blank','noopener')}
 const _api=api;api=async function(url,opt={}){const m=String(opt.method||'GET').toUpperCase(),id=m==='PUT'&&Number(String(url).match(/^\/api\/reparaciones\/(\d+)$/)?.[1]);if(!id)return _api.apply(this,arguments);
  let nuevo;try{nuevo=JSON.parse(opt.body||'{}').estado}catch{}if(!nuevo)return _api.apply(this,arguments);
  let antes=null;try{antes=(await _api('/api/reparaciones/'+id+'?solo=1')).estado}catch{}
  const r=await _api.apply(this,arguments);if(antes&&antes!==nuevo)setTimeout(()=>ofrecer(id,nuevo,antes),350);return r};
})();
