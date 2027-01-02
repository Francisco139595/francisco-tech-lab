'use strict';
const cfg=window.TALLER_CONFIG||{},inp=document.getElementById('c'),msg=document.getElementById('msg'),btn=document.getElementById('b');
const limpio=v=>v.toUpperCase().replace(/[^A-Z0-9]/g,'').replace(/O/g,'0').slice(0,8);
inp.oninput=()=>{const v=limpio(inp.value);inp.value=v.length>4?v.slice(0,4)+'-'+v.slice(4):v;msg.textContent=''};
document.getElementById('f').onsubmit=async e=>{e.preventDefault();const code=limpio(inp.value);if(code.length!==8){msg.textContent='El código tiene 8 letras y números.';return}
 btn.disabled=true;btn.textContent='Buscando…';
 try{const r=await fetch(String(cfg.supabaseUrl||'').replace(/\/$/,'')+'/rest/v1/pruebas?token=eq.'+code+'&select=dispositivo',{headers:{apikey:cfg.supabasePublishableKey,'x-prueba-token':code}});
  const a=r.ok?await r.json():[];if(!a.length)throw Error('no');const d=a[0].dispositivo||{};
  location.href='pruebas.html?p='+code+(d.tipo?'&t='+encodeURIComponent(d.tipo):'')+(d.fase?'&f='+encodeURIComponent(d.fase):'')}
 catch{msg.textContent='Código no válido o caducado. Genera otro desde la orden.';btn.disabled=false;btn.textContent='Empezar prueba'}};
