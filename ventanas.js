/* Ventanas propias de la app en lugar de los avisos del navegador. Todas devuelven una promesa. */
(()=>{
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 // html ya debe venir escapado por quien llama.
 function ventana({titulo,html='',ok='Aceptar',cancelar='Cancelar',peligro=false,extra='',alAbrir,leer=()=>true}){return new Promise(res=>{
  const d=document.createElement('dialog');d.className='vent';
  d.innerHTML=`<form method="dialog" novalidate><h3>${esc(titulo)}</h3><div class="vent-cuerpo">${html}</div><p class="vent-error" role="alert" hidden></p><div class="vent-pie">${extra}${cancelar?`<button type="button" data-no>${esc(cancelar)}</button>`:''}${ok?`<button type="submit" class="${peligro?'danger vent-peligro':'primary'}">${esc(ok)}</button>`:''}</div></form>`;
  let valor=null;const f=d.querySelector('form'),err=d.querySelector('.vent-error'),cerrar=v=>{valor=v;d.close()};
  f.onsubmit=e=>{e.preventDefault();let v;try{v=leer(f)}catch(x){err.textContent=x.message;err.hidden=false;return}cerrar(v)};
  const no=d.querySelector('[data-no]');if(no)no.onclick=()=>cerrar(null);
  d.onclick=e=>{if(e.target===d)cerrar(null)};
  d.onclose=()=>{d.remove();res(valor)};
  document.body.append(d);d.showModal();alAbrir?.(d,cerrar);
  (d.querySelector('[autofocus]')||d.querySelector('input,select,textarea')||(peligro?no:null)||d.querySelector('button[type=submit]'))?.focus()})}
 const parrafos=t=>String(t||'').split('\n').map(x=>`<p>${esc(x)}</p>`).join('');
 async function preguntar(texto,op={}){const [a,...b]=String(texto).split('\n');return (await ventana({titulo:op.titulo||a,html:parrafos(op.titulo?texto:b.join('\n')),ok:op.ok||(op.peligro?'Eliminar':'Continuar'),cancelar:op.cancelar||'Cancelar',peligro:op.peligro}))===true}
 // campos: [{id,nombre,valor,tipo:'number'|'text'|'date'|'textarea'|'select',opciones,min,paso,ayuda,opcional,grupo}]
 function formulario(titulo,campos,op={}){let g='';
  const html=(op.texto?parrafos(op.texto):'')+'<div class="vent-campos">'+campos.map(c=>{const cab=c.grupo&&c.grupo!==g?`<h4>${esc(g=c.grupo)}</h4>`:'',at=`name="${esc(c.id)}" ${c.opcional?'':'required'}`;
   const ctl=c.tipo==='select'?`<select ${at}>${c.opciones.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}" ${String(v)===String(c.valor??'')?'selected':''}>${esc(t)}</option>`}).join('')}</select>`:c.tipo==='textarea'?`<textarea ${at} rows="3">${esc(c.valor??'')}</textarea>`:`<input ${at} type="${c.tipo||'text'}" value="${esc(c.valor??'')}" ${c.tipo==='number'?`min="${c.min??0}" step="${c.paso||'any'}" inputmode="decimal"`:''}>`;
   return `${cab}<label>${esc(c.nombre)}${ctl}${c.ayuda?`<small>${esc(c.ayuda)}</small>`:''}</label>`}).join('')+'</div>';
  return ventana({titulo,html,ok:op.ok||'Guardar',leer:f=>{const out={};for(const c of campos){const el=f.elements[c.id],v=el.value.trim();if(!v&&!c.opcional){el.focus();throw Error(`Falta: ${c.nombre}`)}
    if(c.tipo==='number'){if(!v){out[c.id]=null;continue}const n=Number(v);if(!Number.isFinite(n)||n<(c.min??0)){el.focus();throw Error(`Revisa: ${c.nombre}`)}out[c.id]=n}else out[c.id]=v}
   op.validar?.(out);return out}})}
 async function pedirDato(nombre,valor='',op={}){const r=await formulario(op.titulo||nombre,[{id:'v',nombre,valor,tipo:op.tipo,opcional:op.opcional,ayuda:op.ayuda}],{ok:op.ok||'Aceptar'});return r?r.v:null}
 // Devuelve el índice elegido o null.
 const elegir=(titulo,opciones)=>ventana({titulo,ok:'',html:`<div class="vent-opciones">${opciones.map((o,i)=>`<button type="button" data-i="${i}">${esc(o)}</button>`).join('')}</div>`,alAbrir:(d,cerrar)=>d.querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>cerrar(Number(b.dataset.i)))});
 Object.assign(window,{ventana,preguntar,formulario,pedirDato,elegir});
 // En la app de Android el dictado lo hace el teléfono; aquí se presenta igual que el del navegador.
 if(window.TallerApp){let activo=null;class Dictado{start(){activo=this;TallerApp.postMessage(JSON.stringify({t:'dictar'}))}stop(){const a=activo;activo=null;if(a===this)this.onend?.()}abort(){this.stop()}}
  window.SpeechRecognition=window.webkitSpeechRecognition=Dictado;
  TallerApp.addEventListener?.('message',e=>{let m;try{m=JSON.parse(e.data)}catch{return}if(m.t!=='dictado'||!activo)return;const a=activo;if(m.texto)a.onresult?.({resultIndex:0,results:[Object.assign([{transcript:m.texto,confidence:1}],{isFinal:true})]});if(typeof detenerDictado==='function')detenerDictado();if(activo===a)a.stop()})}
})();
