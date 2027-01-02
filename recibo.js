/* Recibo y garantía en PDF, hecho en el propio dispositivo (sin servicios externos). */
(()=>{
 const W=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
 const ESP={'€':128,'…':133,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151};
 const limpio=s=>[...String(s??'').normalize('NFC')].map(c=>c==='\t'?' ':c).filter(c=>c==='\n'||ESP[c]||(c>=' '&&c<='ÿ')).join('');
 const ancho=(s,t,b)=>[...s].reduce((n,c)=>{const k=c.normalize('NFD').charCodeAt(0);return n+(W[k-32]||556)*(b&&/[a-z]/i.test(c)?1.06:1)},0)*t/1000;
 const cod=s=>[...s].map(c=>{const k=ESP[c]||c.charCodeAt(0);return c==='('||c===')'||c==='\\'?'\\'+c:k<127?c:'\\'+k.toString(8).padStart(3,'0')}).join('');
 function partir(texto,max,t,b){const out=[];for(const parr of limpio(texto).split('\n')){let l='';for(let p of parr.split(' ')){while(ancho(p,t,b)>max){let i=p.length;while(i>1&&ancho(p.slice(0,i),t,b)>max)i--;if(l){out.push(l);l=''}out.push(p.slice(0,i));p=p.slice(i)}
   if(l&&ancho(l+' '+p,t,b)>max){out.push(l);l=p}else l=l?l+' '+p:p}out.push(l)}return out}
 // Documento tamaño carta con texto, líneas e imágenes JPEG.
 class PDF{
  constructor(){this.ancho=612;this.alto=792;this.m=48;this.pag=[];this.img=[];this.nueva()}
  nueva(){this.pag.push([]);this.y=this.alto-this.m}
  cabe(h){if(this.y-h<this.m+18)this.nueva()}
  op(s){this.pag.at(-1).push(s)}
  texto(s,x,y,t=10,{b=false,c='0.11 0.16 0.24',der=false}={}){s=limpio(s).replace(/\n/g,' ');if(der)x-=ancho(s,t,b);this.op(`BT ${c} rg /${b?'B':'N'} ${t} Tf ${x.toFixed(1)} ${y.toFixed(1)} Td (${cod(s)}) Tj ET`)}
  linea(y,c='0.85 0.88 0.92'){this.op(`${c} RG 0.8 w ${this.m} ${y} m ${this.ancho-this.m} ${y} l S`)}
  caja(x,y,w,h,c){this.op(`${c} rg ${x} ${y} ${w} ${h} re f`)}
  parrafo(s,t=10,op={}){for(const l of partir(s,this.ancho-2*this.m-(op.x||0),t,op.b)){this.cabe(t*1.45);this.y-=t*1.45;this.texto(l,this.m+(op.x||0),this.y,t,op)}}
  titulo(s){this.cabe(44);this.y-=24;this.texto(s,this.m,this.y,11,{b:true,c:'0.03 0.50 0.44'});this.y-=5;this.linea(this.y)}
  dato(k,v){if(v==null||v==='')return;const ls=partir(v,this.ancho-2*this.m-130,10);ls.forEach((l,i)=>{this.cabe(15);this.y-=15;if(!i)this.texto(k,this.m,this.y,10,{c:'0.40 0.45 0.53'});this.texto(l,this.m+130,this.y,10)})}
  imagen(j,x,y,w,h){this.img.push(j);this.op(`q ${w} 0 0 ${h} ${x} ${y} cm /I${this.img.length} Do Q`)}
  blob(){const n=this.pag.length,enc=new TextEncoder(),partes=[],pos=[];let largo=0;const pon=x=>{const u=typeof x==='string'?enc.encode(x):x;partes.push(u);largo+=u.length};
   const obj=(i,cuerpo)=>{pos[i]=largo;pon(`${i} 0 obj\n`);[].concat(cuerpo).forEach(pon);pon('\nendobj\n')};
   pon('%PDF-1.4\n');const i0=5,p0=i0+this.img.length;
   obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${n}/Kids[${this.pag.map((_,i)=>`${p0+i*2} 0 R`).join(' ')}]>>`);
   obj(3,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica/Encoding/WinAnsiEncoding>>');obj(4,'<</Type/Font/Subtype/Type1/BaseFont/Helvetica-Bold/Encoding/WinAnsiEncoding>>');
   this.img.forEach((j,i)=>obj(i0+i,[`<</Type/XObject/Subtype/Image/Width ${j.w}/Height ${j.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${j.d.length}>>stream\n`,j.d,'\nendstream']));
   this.pag.forEach((ops,i)=>{if(n>1)this.pag[i].push(`BT 0.5 0.55 0.62 rg /N 8 Tf ${this.ancho-this.m-40} 28 Td (${i+1} de ${n}) Tj ET`);const s=ops.join('\n');
    obj(p0+i*2,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${this.ancho} ${this.alto}]/Resources<</Font<</N 3 0 R/B 4 0 R>>/XObject<<${this.img.map((_,k)=>`/I${k+1} ${i0+k} 0 R`).join('')}>>>>/Contents ${p0+i*2+1} 0 R>>`);
    obj(p0+i*2+1,`<</Length ${enc.encode(s).length}>>stream\n${s}\nendstream`)});
   const x=largo,total=p0+n*2;pon(`xref\n0 ${total}\n0000000000 65535 f \n`);for(let i=1;i<total;i++)pon(String(pos[i]).padStart(10,'0')+' 00000 n \n');
   pon(`trailer<</Size ${total}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`);return new Blob(partes,{type:'application/pdf'})}}
 async function firmaJpg(src){const im=new Image();im.src=src;await im.decode();const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0);return{w:c.width,h:c.height,d:new Uint8Array(await (await new Promise(ok=>c.toBlob(ok,'image/jpeg',.9))).arrayBuffer())}}
 const pesos=n=>'$'+Number(n||0).toLocaleString('es-MX',{minimumFractionDigits:2,maximumFractionDigits:2});
 const json=v=>{if(typeof v!=='string')return v||{};try{return JSON.parse(v)||{}}catch{return{}}};
 // Mismas palabras que usa la página del cliente para saber que no hubo reparación.
 const sinReparar=o=>o?.estado==='cancelado'||/^\s*requiere\s+servicio\s+especializado|no\s+(se\s+pudo|se\s+puede|fue\s+posible|es\s+posible|tiene)\s*(reparar|arreglar|reparaci)|irreparable|no\s+reparable|sin\s+reparaci[oó]n|no\s+(conviene|vale\s+la\s+pena|es\s+rentable|tiene\s+caso)/i.test(o?.trabajo_realizado||'');
 // Nunca incluye contraseña, costos internos, proveedor ni notas del taller.
 async function reciboPDF(o){const d=o.detalles||{},g=garantiaInfo(o),entregada=!!o.fecha_entrega,firmas=json(d.firmas),p=new PDF(),der=p.ancho-p.m,nr=sinReparar(o),sinG=nr||/^\s*sin\s+garant/i.test(d.garantia||'');
  p.caja(0,p.alto-92,p.ancho,92,'0.05 0.10 0.17');p.texto('Francisco Tech Lab',p.m,p.alto-48,20,{b:true,c:'1 1 1'});p.texto(entregada?(sinG?'Recibo de entrega':'Recibo de entrega y garantía'):'Comprobante de orden de servicio',p.m,p.alto-68,11,{c:'0.55 0.95 0.86'});
  p.texto(`Folio #${o.id}`,der,p.alto-48,14,{b:true,c:'1 1 1',der:true});p.texto('Emitido: '+fechaLista(hoyLocal()),der,p.alto-68,10,{c:'0.80 0.86 0.93',der:true});p.y=p.alto-104;
  p.titulo('Cliente y equipo');p.dato('Cliente',o.cliente_nombre||'Sin nombre');p.dato('Equipo',[(equipoTipos[o.tipo_equipo||'celular']||'Equipo').replace(/^\S+\s/,''),o.marca,o.modelo].filter(Boolean).join(' '));p.dato('Color',o.color);
  const serie=String(o.imei_serie||'').trim();if(serie.length>4)p.dato('IMEI o serie','Termina en '+serie.slice(-4));p.dato('Ingreso',fechaLista(o.fecha_ingreso||o.creado));p.dato(entregada?'Entrega':'Entrega estimada',fechaLista(o.fecha_entrega||d.fecha_prometida||''));if(!entregada)p.dato('Estado',names[o.estado]||o.estado);
  p.titulo('Servicio');p.dato('Falla reportada',o.falla_reportada);p.dato(nr?'Resultado':'Trabajo realizado',o.trabajo_realizado);if(!nr&&d.pieza_tipo&&d.pieza_tipo!=='no_lleva')p.dato('Pieza',window.PIEZAS?.[d.pieza_tipo]||'');p.dato('Accesorios recibidos',typeof d.accesorios==='string'?d.accesorios:'');
  p.titulo('Pago');const ab=Array.isArray(d.abonos)?d.abonos:[];for(const a of ab)p.dato('Abono '+fechaLista(a.fecha),`${pesos(a.monto)}${a.forma_pago?' · '+a.forma_pago:''}`);
  const total=Number(o.costo||0),pagado=Number(o.anticipo||0),resta=Math.max(0,total-pagado);p.cabe(64);
  for(const [k,v,b] of [['Total',pesos(total),true],['Pagado antes de la entrega',pesos(pagado)],[entregada?'Pagado al entregar':'Resta por pagar',pesos(resta),true]]){p.y-=17;p.texto(k,p.m,p.y,11,{b});p.texto(v,der,p.y,11,{b,der:true})}
  p.titulo('Garantía');p.parrafo(sinG?(nr?'No aplica: el equipo se entrega sin reparar.':'Esta reparación se hizo sin garantía.'):entregada?`Duración: ${d.garantia||'30 días'}. ${g.vence?`Válida hasta el ${g.vence.toLocaleDateString('es-MX',{day:'numeric',month:'long',year:'numeric'})}. `:''}Presenta este recibo o tu folio #${o.id}.`:`${d.garantia||'30 días'} a partir de la entrega del equipo.`);
  const f=firmas[entregada&&firmas.entregar?'entregar':'recibir'];
  if(f?.texto){p.titulo('Condiciones aceptadas');p.parrafo(String(f.texto).replace(/ \(serie (?:[^()\n]|\([^()\n]*\))*\)/g,''),9)}
  if(typeof f?.img==='string'&&f.img.startsWith('data:image/'))try{const j=await firmaJpg(f.img);p.cabe(120);p.y-=84;p.imagen(j,p.m,p.y,Math.min(210,78*j.w/j.h),78);p.y-=6;p.op(`0.6 0.65 0.72 RG 0.8 w ${p.m} ${p.y} m ${p.m+220} ${p.y} l S`);p.y-=13;p.texto(`${f.nombre||o.cliente_nombre||''} · ${new Date(f.fecha).toLocaleDateString('es-MX')}`,p.m,p.y,9)}catch(e){console.warn('Firma no incluida',e)}
  return p.blob()}
 async function bajarArchivo(blob,nombre,compartir){if(window.TallerApp){const b64=await new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result.split(',')[1]);f.onerror=()=>no(f.error);f.readAsDataURL(blob)}),id=crypto.randomUUID(),n=3e5;for(let i=0;i<b64.length;i+=n)TallerApp.postMessage(JSON.stringify({t:'archivo',id,nombre,tipo:blob.type,compartir:!!compartir,parte:b64.slice(i,i+n),fin:i+n>=b64.length}));return}const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nombre;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
 async function verRecibo(id){try{const o=await api('/api/reparaciones/'+id),blob=await reciboPDF(o),nombre=`recibo-${o.id}.pdf`,file=new File([blob],nombre,{type:'application/pdf'}),app=!!window.TallerApp,puede=app||!!navigator.canShare?.({files:[file]});
   const r=await ventana({titulo:`Recibo de la orden #${o.id}`,html:'<p>Incluye equipo, servicio, pago, garantía y firma. No lleva la contraseña ni tus costos.</p>',ok:puede?'Compartir':'Descargar',extra:app?'':`<button type="button" data-ver>Abrir</button>`,alAbrir:d=>app||(d.querySelector('[data-ver]').onclick=()=>window.open(URL.createObjectURL(blob),'_blank','noopener'))});
   if(!r)return;if(app)return bajarArchivo(blob,nombre,true);if(puede)await navigator.share({files:[file],title:nombre}).catch(e=>{if(e.name!=='AbortError')bajarArchivo(blob,nombre)});else bajarArchivo(blob,nombre)}catch(e){toast('No se pudo crear el recibo: '+e.message)}}
 Object.assign(window,{sinReparar,reciboPDF,verRecibo,bajarArchivo});
})();
