/* Respaldo completo, copia automática en la computadora, restauración y copia en Excel. */
(()=>{
 const TABLAS=['clientes','reparaciones','fotos','pruebas','ingresos_equipos','cotizaciones','proyectos','proyecto_entradas','refacciones','uso_ia','recargas_ia','gastos','pendientes','cambios_orden','ajustes'];
 const OPCIONALES=new Set(['refacciones','gastos','pendientes','cambios_orden','ajustes']);
 const local=()=>['localhost','127.0.0.1','::1','[::1]'].includes(location.hostname);
 const noExiste=e=>['42P01','PGRST205'].includes(e.code);
 async function leerDatos(){const datos={generado:new Date().toISOString(),app:'Francisco Tech Lab',version:2},errores=[];
  await Promise.all(TABLAS.map(async t=>{try{datos[t]=await supaTodos(`/rest/v1/${t}?select=*&order=${t==='ajustes'?'clave':'id'}`,true)}catch(e){if(!(OPCIONALES.has(t)&&noExiste(e)))errores.push(`${t}: ${e.message}`)}}));
  if(Nube.sinRed)throw Error('Sin internet: no se puede respaldar una copia vieja.');
  if(errores.length)throw Error('No se pudo leer '+errores.join(', '));return datos}
 const bajar=async url=>{const r=await fetch(url);if(!r.ok)throw Error('HTTP '+r.status);return r.blob()};
 const aTexto=b=>new Promise((ok,no)=>{const f=new FileReader();f.onload=()=>ok(f.result);f.onerror=()=>no(Error('No se leyó el archivo'));f.readAsDataURL(b)});
 // De 4 en 4, para no tardar una eternidad ni saturar el celular.
 async function porTandas(lista,fn,n=4){const cola=[...lista.entries()];await Promise.all(Array.from({length:n},async()=>{for(let x;(x=cola.shift());)await fn(x[1],x[0])}))}
 let ocupado=false;
 async function descargarRespaldoCompleto(){if(!Nube.session)return toast('Inicia sesión para descargar el respaldo.');if(ocupado)return toast('Ya se está preparando un respaldo.');ocupado=true;
  try{toast('Preparando respaldo…');const datos=await leerDatos(),fs=datos.fotos.filter(f=>f.archivo),urls=await Nube.firmar(fs.map(f=>f.archivo)),malas=[];let n=0;
   await porTandas(fs,async(f,i)=>{try{f.contenido=await aTexto(await bajar(urls[i]));if(++n%10===0)toast(`Respaldo: ${n} de ${fs.length} archivos…`)}catch(e){malas.push(f.id)}});
   if(malas.length)throw Error(`no se pudieron bajar ${malas.length} fotos. Intenta otra vez.`);
   bajarArchivo(new Blob([JSON.stringify(datos)],{type:'application/json'}),`respaldo-tech-lab-${hoyLocal()}.json`);localStorage.setItem('ultimoRespaldo',Date.now());toast(`Respaldo descargado con ${fs.length} fotos y videos. Guárdalo en un lugar privado.`)}
  catch(e){toast('No se pudo hacer el respaldo: '+e.message)}finally{ocupado=false}}

 // En la computadora del taller se guarda una copia diaria sin preguntar.
 async function estadoLocal(){if(!local())return null;try{return await api('/api/respaldos/nube')}catch{return null}}
 async function respaldoAutomatico(forzar){if(!local()||!Nube.session||ocupado)return null;const est=await estadoLocal();if(!est||(!forzar&&est.ultimo===hoyLocal()))return est;ocupado=true;
  try{const datos=await leerDatos(),tengo=new Set(est.fotos),faltan=datos.fotos.filter(f=>f.archivo&&!tengo.has(f.archivo)),malas=[];
   const r=await fetch('/api/respaldos/nube',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(datos)});if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'HTTP '+r.status);
   const urls=await Nube.firmar(faltan.map(f=>f.archivo));
   await porTandas(faltan,async(f,i)=>{try{const s=await fetch('/api/respaldos/nube/foto?ruta='+encodeURIComponent(f.archivo),{method:'POST',body:await bajar(urls[i])});if(!s.ok)throw 0}catch{malas.push(f.id)}},3);
   if(!malas.length)localStorage.setItem('ultimoRespaldo',Date.now());else toast(`La copia automática quedó sin ${malas.length} fotos; se reintenta la próxima vez.`);
   return await estadoLocal()}catch(e){console.warn('Copia automática',e.message);if(forzar)throw e;return est}finally{ocupado=false}}

 async function restaurarArchivo(file){let d;try{d=JSON.parse(await file.text())}catch{throw Error('Ese archivo no es un respaldo de la app.')}
  if(!Array.isArray(d.clientes)||!Array.isArray(d.reparaciones))throw Error('Ese archivo no es un respaldo de la app.');
  const fecha=d.generado?new Date(d.generado).toLocaleString('es-MX'):'fecha desconocida',fotos=(d.fotos||[]).filter(f=>f.archivo);
  if(!await preguntar(`¿Restaurar este respaldo?\nEs del ${fecha}: ${d.reparaciones.length} órdenes, ${d.clientes.length} clientes y ${fotos.length} fotos.\nSolo se agrega lo que falta. Lo que ya tienes no se cambia ni se borra.`,{ok:'Restaurar lo que falta'}))return;
  const solo={};for(const t of TABLAS)if(t!=='ajustes'&&Array.isArray(d[t]))solo[t]=t==='fotos'?d[t].map(({contenido,...f})=>f):d[t];
  const res=await Nube.rpc('restaurar_respaldo',{p:solo});
  const urls=await Nube.firmar(fotos.map(f=>f.archivo),true),sin=[];let subidas=0;
  await porTandas(fotos,async(f,i)=>{if(urls[i])return;try{let b=f.contenido?await (await fetch(f.contenido)).blob():local()?await bajar('/api/respaldos/nube/foto?ruta='+encodeURIComponent(f.archivo)):null;if(!b)throw 0;await Nube.subir(f.archivo,b);subidas++}catch{sin.push(f.archivo)}},3);
  const nombres={clientes:['cliente','clientes'],reparaciones:['orden','órdenes'],cotizaciones:['cotización','cotizaciones'],refacciones:['refacción','refacciones'],gastos:['gasto','gastos'],pendientes:['pendiente','pendientes']},lista=Object.entries(nombres).filter(([k])=>res?.[k]).map(([k,n])=>`${res[k]} ${n[res[k]===1?0:1]}`);
  await ventana({titulo:'Restauración terminada',cancelar:'',html:`<p>${lista.length?'Se agregaron: '+esc(lista.join(', '))+'.':'No faltaba ningún registro.'}</p>${subidas?`<p>Archivos recuperados: ${subidas}.</p>`:''}${sin.length?`<p>No se pudieron recuperar ${sin.length} fotos porque no vienen en el archivo.</p>`:''}`});draw()}

 // ---------- Excel (.xlsx) ----------
 const crcT=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0});
 const crc=u=>{let c=0xffffffff;for(const b of u)c=crcT[(c^b)&255]^(c>>>8);return(c^0xffffffff)>>>0};
 function zip(files){const e=new TextEncoder(),out=[],dir=[];let off=0;for(const [nombre,txt] of files){const n=e.encode(nombre),d=e.encode(txt),k=crc(d);
   const cab=(firma,extra)=>{const b=new DataView(new ArrayBuffer(extra?46:30));let p=0;const u2=v=>{b.setUint16(p,v,true);p+=2},u4=v=>{b.setUint32(p,v,true);p+=4};u4(firma);if(extra)u2(20);u2(20);u2(0x800);u2(0);u2(0);u2(33);u4(k);u4(d.length);u4(d.length);u2(n.length);u2(0);if(extra){u2(0);u2(0);u2(0);u4(0);u4(off)}return new Uint8Array(b.buffer)};
   dir.push(cab(0x02014b50,true),n);out.push(cab(0x04034b50),n,d);off+=30+n.length+d.length}
  const tam=dir.reduce((s,x)=>s+x.length,0),f=new DataView(new ArrayBuffer(22));f.setUint32(0,0x06054b50,true);f.setUint16(8,files.length,true);f.setUint16(10,files.length,true);f.setUint32(12,tam,true);f.setUint32(16,off,true);return [...out,...dir,new Uint8Array(f.buffer)]}
 const xe=s=>String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).slice(0,32000);
 const col=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
 function libro(hojas){const hoja=h=>{const filas=[h.columnas.map(c=>c[0]),...h.filas.map(r=>h.columnas.map(c=>c[1](r)))];return `<?xml version="1.0" encoding="UTF-8"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${h.columnas.map((c,i)=>`<col min="${i+1}" max="${i+1}" width="${c[2]||16}" customWidth="1"/>`).join('')}</cols><sheetData>${filas.map((f,y)=>`<row r="${y+1}">${f.map((v,x)=>v===''||v==null?'':typeof v==='number'&&Number.isFinite(v)?`<c r="${col(x)}${y+1}"><v>${v}</v></c>`:`<c r="${col(x)}${y+1}" t="inlineStr"${y?'':' s="1"'}><is><t xml:space="preserve">${xe(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`};
  const T='http://schemas.openxmlformats.org/',R=T+'officeDocument/2006/relationships';
  return new Blob(zip([['[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="${T}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_,i)=>`<Override PartName="/xl/worksheets/s${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
   ['_rels/.rels',`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${T}package/2006/relationships"><Relationship Id="r1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
   ['xl/workbook.xml',`<?xml version="1.0" encoding="UTF-8"?><workbook xmlns="${T}spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${hojas.map((h,i)=>`<sheet name="${xe(h.nombre)}" sheetId="${i+1}" r:id="r${i+1}"/>`).join('')}</sheets></workbook>`],
   ['xl/_rels/workbook.xml.rels',`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${T}package/2006/relationships">${hojas.map((_,i)=>`<Relationship Id="r${i+1}" Type="${R}/worksheet" Target="worksheets/s${i+1}.xml"/>`).join('')}<Relationship Id="rs" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
   ['xl/styles.xml',`<?xml version="1.0" encoding="UTF-8"?><styleSheet xmlns="${T}spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="2"><xf xfId="0"/><xf fontId="1" applyFont="1" xfId="0"/></cellXfs></styleSheet>`],
   ...hojas.map((h,i)=>[`xl/worksheets/s${i+1}.xml`,hoja(h)])]),{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
 const num=x=>Number(String(x??'').replace(/[$,\s]/g,''))||0,costoOrden=r=>{const t=r.detalles?.tecnico||{};return num(t.costo_pieza)+num(t.costo_insumos)+num(t.costo_otros)};
 async function descargarExcel(){try{const d=await leerDatos(),cli=Object.fromEntries(d.clientes.map(c=>[c.id,c])),f=k=>r=>r[k],n=k=>r=>num(r[k]),fe=k=>r=>fechaLista(r[k]||'');
   const ordenes=d.reparaciones.filter(r=>!r.borrado);
   bajarArchivo(libro([
    {nombre:'Órdenes',filas:ordenes,columnas:[['Folio',n('id'),8],['Ingreso',r=>fechaLista(r.fecha_ingreso||r.creado)],['Entrega',fe('fecha_entrega')],['Estado',r=>names[r.estado]||r.estado],['Cliente',r=>cli[r.cliente_id]?.nombre,24],['Teléfono',r=>cli[r.cliente_id]?.telefono],['Equipo',f('tipo_equipo')],['Marca',f('marca')],['Modelo',f('modelo'),20],['Falla',f('falla_reportada'),40],['Trabajo',f('trabajo_realizado'),40],['Precio',n('costo')],['Anticipo',n('anticipo')],['Resta',r=>r.estado==='entregado'?0:Math.max(0,num(r.costo)-num(r.anticipo))],['Mi costo',costoOrden],['Ganancia',r=>num(r.costo)-costoOrden(r)]]},
    {nombre:'Clientes',filas:d.clientes,columnas:[['Nombre',f('nombre'),26],['Teléfono',f('telefono')],['Correo',f('email'),26],['Notas',f('notas'),40],['Alta',fe('creado')]]},
    {nombre:'Cotizaciones',filas:d.cotizaciones,columnas:[['Folio',n('id'),8],['Fecha',fe('creado')],['Cliente',f('cliente_nombre'),24],['Marca',f('marca')],['Modelo',f('modelo'),20],['Descripción',f('descripcion'),40],['Total',n('total')],['Estado',f('estado')]]},
    {nombre:'Inventario',filas:d.refacciones||[],columnas:[['Refacción',f('nombre'),30],['Categoría',f('categoria')],['Cantidad',n('cantidad')],['Mínimo',n('minimo')],['Costo',n('costo')],['Proveedor',f('proveedor'),22]]},
    {nombre:'Gastos',filas:d.gastos||[],columnas:[['Fecha',fe('fecha')],['Concepto',f('concepto'),34],['Categoría',f('categoria')],['Monto',n('monto')],['Notas',f('notas'),30]]}
   ]),`taller-${hoyLocal()}.xlsx`);toast('Copia en Excel descargada. No incluye las contraseñas de los equipos.')}catch(e){toast('No se pudo crear el Excel: '+e.message)}}

 async function respaldosView(v){v.innerHTML=`<section class="panel"><h2>Respaldos</h2><p class="muted">Tus datos viven en la nube. Aquí guardas copias por si algo falla.</p><div class="sec-acciones"><button class="primary" id="rTodo">Descargar respaldo completo</button><button id="rExcel">Descargar en Excel</button><button id="rRest">Restaurar un respaldo</button><input id="rFile" type="file" accept="application/json,.json" hidden></div><p class="muted" id="rUlt"></p></section><section class="panel" id="rLocal"><h3>Copia automática</h3><p class="muted">Revisando…</p></section>`;
  const u=Number(localStorage.getItem('ultimoRespaldo')||0);$('#rUlt').textContent=(u?`Último respaldo desde este dispositivo: ${new Date(u).toLocaleString('es-MX')}. `:'')+'El respaldo completo incluye contraseñas de equipos y datos de clientes: no lo compartas.';
  $('#rTodo').onclick=descargarRespaldoCompleto;$('#rExcel').onclick=descargarExcel;$('#rRest').onclick=()=>$('#rFile').click();
  $('#rFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;try{await restaurarArchivo(f)}catch(x){toast('No se restauró: '+(x.code==='PGRST202'?'falta activar la función en la base de datos.':x.message))}};
  const pinta=est=>{const b=$('#rLocal');if(!b)return;b.innerHTML='<h3>Copia automática</h3>'+(!est?'<p>Se hace sola cada día cuando abres la app en la computadora del taller. Desde el celular o la página web no se puede.</p>':`<p>${est.ultimo?`Última copia: <b>${esc(fechaLista(est.ultimo))}</b>. Copias guardadas: ${est.copias}. Fotos y videos: ${est.fotos.length}.`:'Todavía no hay copias en esta computadora.'}</p><p class="muted">Carpeta: ${esc(est.carpeta)}</p><button id="rAhora">Hacer copia ahora</button>`);
   const a=$('#rAhora');if(a)a.onclick=async()=>{a.disabled=true;a.textContent='Copiando…';try{pinta(await respaldoAutomatico(true));toast('Copia guardada en esta computadora.')}catch(e){toast('No se pudo copiar: '+e.message);pinta(await estadoLocal())}}};
  pinta(await estadoLocal())}
 setTimeout(()=>respaldoAutomatico().catch(()=>{}),20000);
 setTimeout(()=>{if(!Nube.session||local())return;const u=Number(localStorage.getItem('ultimoRespaldo')||0);if(!u)localStorage.setItem('ultimoRespaldo',Date.now());else if(Date.now()-u>30*864e5)toast('Hace más de un mes que no descargas un respaldo. Está en Más → Respaldos.')},6000);
 Object.assign(window,{descargarRespaldoCompleto,descargarExcel,respaldosView,respaldoAutomatico,costoOrden,libroExcel:libro});
})();
