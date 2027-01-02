// Al cambiar la etapa de una orden ofrece avisarle al cliente por WhatsApp, con su enlace de seguimiento.
// WhatsApp no permite que una página envíe sola: se abre el chat con el mensaje escrito y solo falta tocar Enviar.
(()=>{'use strict';
 const pesos=n=>'$'+Number(n||0).toLocaleString('es-MX',{maximumFractionDigits:2});
 const DICE={
  recibido:e=>`Ya recibimos tu *${e}* en el taller.`,
  diagnostico:(e,_,r,t)=>t?`Ya revisamos tu *${e}*. Lo que necesita es: *${t}*.`:`Ya estamos revisando tu *${e}* para encontrar la falla.`,
  esperando_pieza:e=>`Ya pedimos la pieza de tu *${e}*. En cuanto llegue, empezamos con la reparación.`,
  en_reparacion:(e,antes)=>antes==='esperando_pieza'?`¡Ya llegó la pieza de tu *${e}* y comenzamos la reparación! 🔧`:`¡Ya comenzó la reparación de tu *${e}*! 🔧`,
  listo:(e,_,r)=>`¡Buenas noticias! Tu reparación de *${e}* ya está lista. Ya puedes pasar a recogerla. 🎉${r>0?`\nQueda por pagar: *${pesos(r)}*.`:''}`,
  entregado:e=>`Gracias por tu confianza. Ya te entregamos tu *${e}*.`};
 const VER={listo:'Aquí puedes ver los detalles',entregado:'En este enlace puedes consultar tu garantía'};
 const mensaje=(o,estado,antes,link)=>{const n=String(o.cliente_nombre||'').trim().split(/\s+/)[0]||'',e=[o.marca,o.modelo].filter(x=>String(x||'').trim()).join(' ')||'equipo';
  return `Hola${n?' '+n:''} 👋 Soy Francisco, de *Francisco Tech Lab*.\n\n${estado==='listo'&&/^\s*(no conviene|no se pudo|requiere servicio)/i.test(o.trabajo_realizado||'')?`Ya terminamos de revisar tu *${e}*. Puedes pasar a recogerlo y te explico lo que encontramos.`:DICE[estado](e,antes,restaOrden({...o,estado}),String(o.trabajo_realizado||'').split(/[.\n]/)[0].trim().slice(0,90))}\n\n${VER[estado]||'Sigue el avance de tu reparación aquí'}:\n${link}`};
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32)),x=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'[x&63]).join('');
 let abierto=false;const hechos=new Map();
 async function ofrecer(id,estado,antes){if(!DICE[estado]||abierto)return;const k=id+estado;if(Date.now()-(hechos.get(k)||0)<15000)return;hechos.set(k,Date.now());
  let o;try{o=await api('/api/reparaciones/'+id)}catch{return}if(o.estado!==estado)return;
  const tel=String(o.cliente_telefono||'').replace(/\D/g,''),num=tel.length===10?'52'+tel:tel;if(num.length<11){toast('Etapa guardada. Este cliente no tiene teléfono para avisarle.');return}
  for(let i=0;i<40&&document.querySelector('dialog[open]');i++)await new Promise(r=>setTimeout(r,250));if(document.querySelector('dialog[open]'))return;
  const t=o.enlace_token||token(),link=`${(window.TALLER_CONFIG||{}).publicUrl||'https://francisco139595.github.io/francisco-tech-lab/orden.html'}?c=${encodeURIComponent(t)}`,n=String(o.cliente_nombre||'').trim().split(/\s+/)[0]||'tu cliente';
  abierto=true;let v;try{v=await ventana({titulo:`¿Le avisas a ${n}?`,cancelar:'Ahora no',ok:'Abrir WhatsApp',html:`<p class="muted">La orden #${id} pasó a <b>${esc(names[estado]||estado)}</b>. El mensaje lleva su enlace; puedes cambiarlo antes de enviarlo.</p><label>Mensaje<textarea name="m" rows="9" data-voice-ready="1">${esc(mensaje(o,estado,antes,link))}</textarea></label>`,alAbrir:d=>d.querySelector('button[type=submit]').setAttribute('autofocus',''),leer:f=>{const m=f.elements.m.value.trim();if(!m)throw Error('Escribe el mensaje');return m}})}finally{abierto=false}
  if(!v)return;window.open(`https://wa.me/${num}?text=${encodeURIComponent(v)}`,'_blank','noopener');
  // El enlace tiene que estar activo para que el cliente lo pueda abrir.
  if(!o.enlace_activo||!o.enlace_token)try{await api('/rest/v1/reparaciones?id=eq.'+id,{method:'PATCH',headers:{Prefer:'return=minimal'},body:JSON.stringify({enlace_activo:true,enlace_token:t})});if(detail?.id===id)Object.assign(detail,{enlace_activo:true,enlace_token:t});const c=$('#shareActive');if(c)c.checked=true}catch(e){alert('El enlace no se activó y tu cliente no podrá abrirlo: '+e.message)}}
 const _api=api;api=async function(url,opt={}){const m=String(opt.method||'GET').toUpperCase(),id=m==='PUT'&&Number(String(url).match(/^\/api\/reparaciones\/(\d+)$/)?.[1]);if(!id)return _api.apply(this,arguments);
  let nuevo;try{nuevo=JSON.parse(opt.body||'{}').estado}catch{}if(!nuevo)return _api.apply(this,arguments);
  let antes=null;try{antes=(await _api('/api/reparaciones/'+id+'?solo=1')).estado}catch{}
  const r=await _api.apply(this,arguments);if(antes&&antes!==nuevo)setTimeout(()=>ofrecer(id,nuevo,antes),350);return r};
})();
