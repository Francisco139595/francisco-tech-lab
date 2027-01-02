/* Cliente REST mínimo para Supabase: Auth, PostgREST y Storage.
   Reglas: nunca decir "guardado" si no se guardó, no pisar cambios de otro dispositivo
   y poder consultar (no escribir) sin internet. */
(()=>{
 const cfg=window.TALLER_CONFIG||{}, KEY='taller.supabase.session', cache=new Map();
 const JSONH={'Content-Type':'application/json'};
 let session=null, reloj=null, renovando=null, sinPapelera=false, edicion=null, sinRed=false;
 const ready=()=>Boolean(cfg.supabaseUrl&&cfg.supabasePublishableKey);
 const base=()=>String(cfg.supabaseUrl||'').replace(/\/$/,'');
 const leer=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
 const save=()=>session?localStorage.setItem(KEY,JSON.stringify(session)):localStorage.removeItem(KEY);
 const fallo=(msg,extra)=>Object.assign(Error(msg),extra||{});

 // ---------- Copia para consultar sin internet (IndexedDB, solo en este dispositivo) ----------
 const DB='taller-offline';let dbp=null;
 const db=()=>dbp||=new Promise((ok,no)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore('get');r.onsuccess=()=>ok(r.result);r.onerror=()=>{dbp=null;no(r.error)}});
 async function guardarCopia(k,d,t0){try{const t=(await db()).transaction('get','readwrite');t.objectStore('get').put({d,t:t0||Date.now()},k)}catch{}}
 async function leerCopia(k){try{const o=(await db()).transaction('get').objectStore('get');return await new Promise((ok,no)=>{const r=o.get(k);r.onsuccess=()=>ok(r.result||null);r.onerror=()=>no(r.error)})}catch{return null}}
 async function borrarCopias(){try{const d=await db();await new Promise(ok=>{const t=d.transaction('get','readwrite');t.objectStore('get').clear();t.oncomplete=t.onerror=t.onabort=ok})}catch{}}
 function avisarRed(v,fecha){if(v===sinRed&&!v)return;sinRed=v;dispatchEvent(new CustomEvent('taller-red',{detail:{sinRed:v,fecha}}))}

 // ---------- Sesión ----------
 function programar(){clearTimeout(reloj);if(!session?.expires_at)return;reloj=setTimeout(()=>refresh().catch(()=>{}),Math.min(2147483000,Math.max(1000,session.expires_at*1000-Date.now()-60000)))}
 function timed(d){if(d.expires_in&&!d.expires_at)d.expires_at=Math.floor(Date.now()/1000)+d.expires_in;session=d;save();programar();return d}
 // Una sola renovación a la vez, también entre pestañas: dos renovaciones simultáneas cerraban la sesión.
 function refresh(){return renovando||=(async()=>{
  const hacer=async()=>{const otra=leer();if(otra?.access_token&&otra.access_token!==session?.access_token&&otra.expires_at*1000>Date.now()+60000){session=otra;programar();return}
   if(!session?.refresh_token)throw fallo('Tu sesión terminó. Tu formulario sigue aquí; vuelve a iniciar sesión para guardar.',{status:401});
   timed(await raw('/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:JSONH,body:JSON.stringify({refresh_token:session.refresh_token})},false))};
  return navigator.locks?navigator.locks.request('taller-sesion',hacer):hacer()})().finally(()=>{renovando=null})}
 async function entrar(email,password){return timed(await raw('/auth/v1/token?grant_type=password',{method:'POST',headers:JSONH,body:JSON.stringify({email,password})},false))}
 // Cerrar sesión también la anula en el servidor y borra la copia sin internet.
 async function cerrarSesion(){const t=session?.access_token;clearTimeout(reloj);session=null;save();
  await Promise.all([borrarCopias(),t?fetch(base()+'/auth/v1/logout?scope=local',{method:'POST',headers:{apikey:cfg.supabasePublishableKey,Authorization:'Bearer '+t},signal:AbortSignal.timeout(4000)}).catch(()=>{}):null]);location.reload()}
 session=leer();programar();
 addEventListener('storage',e=>{if(e.key===KEY){session=leer();programar()}});

 async function fresco(){if(session?.expires_at&&session.expires_at*1000-Date.now()<30000)await refresh();return session?.access_token||''}

 // ---------- Petición base ----------
 async function pedir(path,opt,h){const get=(opt.method||'GET')==='GET';
  try{return await fetch(base()+path,{...opt,headers:h,signal:opt.signal||(get?AbortSignal.timeout(25000):undefined)})}
  catch(e){throw fallo(get?'Sin internet y sin copia guardada de esta consulta.':'Sin internet: no se guardó. Intenta de nuevo cuando tengas conexión.',{red:true})}}

 // ---------- Rapidez: las listas se muestran al instante con lo guardado y se revisan por detrás ----------
 // Solo aplica a listas y solo mientras se abre una pantalla (rapido()). Abrir, editar, convertir y guardar
 // siempre leen de la nube. Después de guardar algo, lo anterior a ese momento ya no se usa.
 const mem=new Map(),vuelo=new Map(),vistas=new Map(),ESC='taller.escrito';let hasta=6000,precarga=0;
 const escritos=()=>{try{return JSON.parse(localStorage.getItem(ESC)||'{}')}catch{return{}}};
 const tablasDe=p=>[p.match(/\/rest\/v1\/(\w+)/)?.[1],...[...p.matchAll(/(clientes|fotos|pruebas)\(/g)].map(m=>m[1])];
 const ultimoCambio=p=>{const e=escritos();return Math.max(e['*']||0,...tablasDe(p).map(t=>e[t]||0))};
 const esLista=(p,m)=>m==='GET'&&p.startsWith('/rest/v1/')&&!/[?&](id|reparacion_id|token)=eq\.|ilike/.test(p);
 function anotarCambio(path){const f=path.match(/^\/rest\/v1\/rpc\/(\w+)/)?.[1];if(f&&!['crear_orden','restaurar_respaldo'].includes(f))return;const e=escritos();e[f?'*':tablasDe(path)[0]]=Date.now();try{localStorage.setItem(ESC,JSON.stringify(e))}catch{}vuelo.clear();
  if(f||/^\/rest\/v1\/(reparaciones|clientes|fotos)\b/.test(path)){clearTimeout(precarga);precarga=setTimeout(()=>{if(session)ordenes(LISTA+'&order=actualizado.desc,id.desc').catch(()=>{})},400)}}
 // Dos partes de la pantalla que piden lo mismo a la vez comparten una sola consulta.
 function traer(k,path,opt){if(vuelo.has(k))return vuelo.get(k);const t0=Date.now(),p=red(path,opt).then(d=>{const s=JSON.stringify(d);if(!sinRed&&t0>ultimoCambio(path))mem.set(k,{s,t:t0});return s}).finally(()=>{if(vuelo.get(k)===p)vuelo.delete(k)});vuelo.set(k,p);return p}
 const revisar=(k,path,opt,antes)=>traer(k,path,opt).then(s=>{const v=vistas.get(k);if(v)v.s=s;if(!sinRed&&s!==antes)dispatchEvent(new CustomEvent('taller-datos'))}).catch(()=>{});
 async function raw(path,opt={},auth=true){const m=(opt.method||'GET').toUpperCase();
  if(!auth||!path.startsWith('/rest/v1/'))return red(path,opt,auth);
  if(m!=='GET'){anotarCambio(path);try{return await red(path,opt,auth)}finally{anotarCambio(path)}}
  if(!esLista(path,m))return red(path,opt,auth);
  const k=path+'|'+(opt.headers?.Range||''),c=mem.get(k),vale=t=>t>ultimoCambio(path),ya=Date.now(),abriendo=performance.now()<hasta;
  if(c&&vale(c.t)&&ya-c.t<4000){if(abriendo)vistas.set(k,{path,opt,s:c.s});return JSON.parse(c.s)}
  if(abriendo){let g=c&&vale(c.t)?c:null;if(!g){const x=await leerCopia(k);if(x&&vale(x.t)&&ya-x.t<2592e5)g={s:JSON.stringify(x.d)}}
   if(g){vistas.set(k,{path,opt,s:g.s});revisar(k,path,opt,g.s);return JSON.parse(g.s)}}
  const s=await traer(k,path,opt);if(abriendo)vistas.set(k,{path,opt,s});return JSON.parse(s)}
 async function red(path,opt={},auth=true){const inicio=Date.now();
  if(!ready())throw Error('Configura static/config.js con supabaseUrl y supabasePublishableKey.');
  const h={apikey:cfg.supabasePublishableKey,...(opt.headers||{})},poner=()=>{if(auth&&session?.access_token)h.Authorization='Bearer '+session.access_token;else delete h.Authorization};poner();
  const lectura=auth&&path.startsWith('/rest/v1/')&&(opt.method||'GET')==='GET',k=path+'|'+(h.Range||'');
  let r;
  try{r=await pedir(path,opt,h);if(r.status===401&&auth&&session?.refresh_token){await refresh();poner();r=await pedir(path,opt,h)}}
  catch(e){if(lectura&&e.red){const c=await leerCopia(k);if(c){avisarRed(true,c.t);return c.d}avisarRed(true)}throw e}
  if(path.startsWith('/rest/v1/'))avisarRed(false);
  if(!r.ok){const d=await r.json().catch(()=>({}));throw fallo(d.msg||d.message||d.error_description||d.error||`Supabase HTTP ${r.status}`,{status:r.status,code:d.code})}
  if(r.status===204)return null;
  const d=await r.json().catch(()=>null);
  if(lectura&&d&&!/ilike/.test(path))guardarCopia(k,d,inicio);
  return d}

 // ---------- Tablas ----------
 async function rows(table,query=''){const out=[],size=1000;for(let from=0;;from+=size){const a=await raw(`/rest/v1/${table}?${query}`,{headers:{Range:`${from}-${from+size-1}`}},true);if(!Array.isArray(a))return a;out.push(...a);if(a.length<size)break}return out}
 const LISTA='select=*,clientes(nombre,telefono,email),fotos(id)';
 // Las órdenes en la papelera no aparecen en ningún lado. Si la base aún no tiene esa columna, sigue sin ella.
 async function ordenes(query){if(!sinPapelera)try{return await rows('reparaciones',query+'&borrado=is.null')}catch(e){if(e.code!=='42703')throw e;sinPapelera=true}return rows('reparaciones',query)}
 async function one(table,id,campos='*'){let a;
  try{a=await rows(table,`id=eq.${encodeURIComponent(id)}&select=${campos}`)}
  catch(e){if(!e.red||table!=='reparaciones')throw e;a=(await ordenes(LISTA+'&order=actualizado.desc,id.desc')).filter(x=>String(x.id)===String(id))}
  if(!a.length)throw Error('Registro no encontrado');return a[0]}
 async function create(table,data){const a=await raw(`/rest/v1/${table}`,{method:'POST',headers:{...JSONH,Prefer:'return=representation'},body:JSON.stringify(data)});if(!a?.[0])throw Error('No se pudo confirmar que se guardó.');return a[0]}
 const parche=(table,filtro,data)=>raw(`/rest/v1/${table}?${filtro}`,{method:'PATCH',headers:{...JSONH,Prefer:'return=representation'},body:JSON.stringify(data)});
 const NADA='No se guardó: el registro ya no existe o tu sesión venció.';
 async function update(table,id,data){const a=await parche(table,`id=eq.${encodeURIComponent(id)}`,data);if(!a?.length)throw Error(NADA);return {ok:true,...(table==='reparaciones'?{actualizado:a[0].actualizado}:{})}}
 async function del(table,id){await raw(`/rest/v1/${table}?id=eq.${encodeURIComponent(id)}`,{method:'DELETE',headers:{Prefer:'return=minimal'}});return {ok:true}}

 // ---------- Dos dispositivos con la misma orden ----------
 // "edicion" recuerda cómo estaba la orden al abrir el formulario.
 const AJENOS=new Set(['actualizado','creado','id','confirmacion_cliente','enlace_token','enlace_activo','borrado']);
 const igual=(a,b)=>{const orden=v=>v&&typeof v==='object'&&!Array.isArray(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,orden(v[k])])):Array.isArray(v)?v.map(orden):v;return JSON.stringify(orden(a??null))===JSON.stringify(orden(b??null))};
 const editar=id=>{edicion=id?{id:String(id),version:null,base:null}:null};
 function anotarVersion(r){if(edicion&&!edicion.version&&String(r?.id)===edicion.id){edicion.version=r.actualizado;edicion.base=structuredClone(r)}}
 function cambiosAjenos(actual){const b=edicion.base||{},out=[];
  for(const k of Object.keys(actual)){if(AJENOS.has(k))continue;
   if(k==='detalles'){const x=b.detalles||{},y=actual.detalles||{};for(const s of new Set([...Object.keys(x),...Object.keys(y)]))if(s!=='fecha_etapa'&&!igual(x[s],y[s]))out.push('detalles.'+s)}
   else if(!igual(b[k],actual[k]))out.push(k)}
  return out}
 // Un cambio suelto (abono, firma, prueba) solo toca las partes de "detalles" que de verdad cambió,
 // sobre lo que haya guardado en ese momento: así no borra lo que otro aparato acaba de agregar.
 const leidas=new Map(),recordar=(id,d)=>{const l=leidas.get(String(id))||[];l.unshift(structuredClone(d||{}));leidas.set(String(id),l.slice(0,6))};
 const distintas=(a,b)=>Object.keys(b).filter(k=>!igual(a[k],b[k]));
 async function guardarParcial(id,data){const filtro=`id=eq.${encodeURIComponent(id)}`,cambios=(leidas.get(String(id))||[]).map(x=>distintas(x,data.detalles)).sort((a,b)=>a.length-b.length)[0]||Object.keys(data.detalles),mia=edicion?.version&&edicion.id===String(id)?edicion:null;
  for(let n=0;n<6;n++){const act=(await raw(`/rest/v1/reparaciones?${filtro}&select=*`))?.[0];if(!act)throw Error(NADA);
   const det={...(act.detalles||{})};for(const k of cambios)det[k]=data.detalles[k];
   const a=await parche('reparaciones',`${filtro}&actualizado=eq.${encodeURIComponent(act.actualizado)}`,{...data,detalles:det});
   if(a?.length){recordar(id,a[0].detalles);if(mia&&mia.version===act.actualizado){mia.version=a[0].actualizado;mia.base=structuredClone(a[0])}return a[0]}}
  throw Error('La orden se está guardando en otro dispositivo. Intenta de nuevo.')}
 async function guardarOrden(id,data,forzar){if(!forzar&&data.detalles&&!('falla_reportada' in data&&'tipo_equipo' in data))return guardarParcial(id,data);const filtro=`id=eq.${encodeURIComponent(id)}`,mia=edicion&&edicion.version&&edicion.id===String(id)?edicion:null;
  const completo='falla_reportada' in data&&'tipo_equipo' in data;
  if(completo&&!mia&&!forzar)throw Error('No se pudo comprobar la versión de esta orden. Vuelve a abrirla; tus cambios quedan como borrador.');
  if(!mia||forzar){const a=await parche('reparaciones',filtro,data);if(!a?.length)throw Error(NADA);if(mia){mia.version=a[0].actualizado;mia.base=structuredClone(a[0])}return a[0]}
  const con=v=>parche('reparaciones',`${filtro}&actualizado=eq.${encodeURIComponent(v)}`,data);
  let a=await con(mia.version);
  if(a?.length){mia.version=a[0].actualizado;mia.base=structuredClone(a[0]);return a[0]}
  // Alguien más la movió. Un cambio suelto (etapa, abono, firma) se guarda sin dar por vista la versión ajena.
  if(!completo){a=await parche('reparaciones',filtro,data);if(!a?.length)throw Error(NADA);return a[0]}
  for(let n=0;n<3;n++){const actual=(await raw(`/rest/v1/reparaciones?${filtro}&select=*`))?.[0];if(!actual)throw Error(NADA);
   const campos=cambiosAjenos(actual);
   if(campos.length)throw fallo('Esta orden cambió en otro dispositivo.',{conflicto:{id,campos,actual}});
   a=await con(actual.actualizado);if(a?.length){mia.version=a[0].actualizado;mia.base=structuredClone(a[0]);return a[0]}}
  throw Error('La orden se está guardando en otro dispositivo. Intenta de nuevo.')}

 // Acceso directo a una ruta REST con las mismas protecciones.
 async function rest(url,opt={},todo=false){const m=(opt.method||'GET').toUpperCase(),orden=url.startsWith('/rest/v1/reparaciones?');
  if(orden&&m==='GET'&&!todo&&!/[?&]borrado=/.test(url)){if(!sinPapelera)try{return await raw(url+'&borrado=is.null',opt)}catch(e){if(e.code!=='42703')throw e;sinPapelera=true}return raw(url,opt)}
  const h={...JSONH,...(opt.headers||{})};
  if(m==='PATCH'&&/[?&]id=eq\.[^&]+/.test(url)){const id=url.match(/[?&]id=eq\.([^&]+)/)[1],soloId=/\?id=eq\.[^&]+$/.test(url);
   if(orden&&soloId){const r=await guardarOrden(id,JSON.parse(opt.body||'{}'));return /representation/.test(h.Prefer||'')?[r]:null}
   const a=await raw(url,{...opt,headers:{...h,Prefer:'return=representation'}});if(soloId&&!a?.length)throw Error(NADA);return /representation/.test(h.Prefer||'')?a:null}
  return raw(url,{...opt,headers:h})}
 const rpc=(f,args)=>raw('/rest/v1/rpc/'+f,{method:'POST',headers:JSONH,body:JSON.stringify(args||{})});

 // ---------- Fotos ----------
 async function signedMany(paths,revisar){if(revisar)paths.forEach(p=>cache.delete(p));const missing=[...new Set(paths)].filter(p=>!cache.has(p)||cache.get(p).until<Date.now());
  if(missing.length){let d;try{d=await raw('/storage/v1/object/sign/fotos',{method:'POST',headers:JSONH,body:JSON.stringify({paths:missing,expiresIn:3600})})}catch(e){if(!e.red)throw e;return paths.map(p=>cache.get(p)?.url||'')}
   for(let i=0;i<missing.length;i++){const sp=String(d?.[i]?.signedURL||d?.[i]?.signedUrl||'');if(sp)cache.set(missing[i],{url:sp.startsWith('http')?sp:base()+(sp.startsWith('/storage/v1')?'':'/storage/v1')+(sp.startsWith('/')?sp:'/'+sp),until:Date.now()+3500000})}}
  return paths.map(p=>cache.get(p)?.url||'')}
 const ruta=p=>p.split('/').map(encodeURIComponent).join('/');
 async function upload(path,blob,pisar){await raw('/storage/v1/object/fotos/'+ruta(path),{method:'POST',headers:{'Content-Type':(blob.type||'image/jpeg').split(';')[0],'x-upsert':pisar?'true':'false'},body:blob})}
 async function removeObject(path){await raw('/storage/v1/object/fotos',{method:'DELETE',headers:JSONH,body:JSON.stringify({prefixes:[].concat(path)})})}

 // ---------- Papelera ----------
 async function borrarDefinitivo(id){const f=(await rows('fotos',`reparacion_id=eq.${id}&select=archivo`)).map(x=>x.archivo).filter(Boolean);if(f.length)await removeObject(f);return del('reparaciones',id)}
 const papelera={
  lista:()=>rows('reparaciones',LISTA+'&borrado=not.is.null&order=borrado.desc'),
  restaurar:id=>update('reparaciones',id,{borrado:null}),
  borrar:borrarDefinitivo,
  async purgar(){let n=0;for(const x of await rpc('papelera_vencida')||[]){await borrarDefinitivo(typeof x==='object'?x.papelera_vencida??x.id:x);n++}return n}};

 const soloUna=new Map();let abierta=null;
 // ---------- Rutas /api de la app ----------
 const buscar=(campos,term)=>{const v=encodeURIComponent('"*'+String(term).replace(/[\\"]/g,'\\$&')+'*"');return `&or=(${campos.map(c=>`${c}.ilike.${v}`).join(',')})`};
 async function crearOrden(body){const nuevo=body.cliente_nuevo;delete body.cliente_nuevo;if(!nuevo)return create('reparaciones',body);
  try{return {...body,id:await rpc('crear_orden',{p_cliente:nuevo,p_orden:body})}}catch(e){if(e.code!=='PGRST202'&&e.status!==404)throw e}
  const c=await create('clientes',nuevo);try{return await create('reparaciones',{...body,cliente_id:c.id})}catch(e){await del('clientes',c.id).catch(()=>{});throw e}}
 async function moverPieza(id,body){const d={...body},antes=d.cantidad_anterior;delete d.cantidad_anterior;if(antes==null)return update('refacciones',id,d);
  const a=await parche('refacciones',`id=eq.${id}&cantidad=eq.${Number(antes)}`,d);if(!a?.length)throw fallo('409: la cantidad cambió en otro dispositivo',{status:409});return {ok:true}}
 async function api(url,opt={}){const u=new URL(url,location.origin),p=u.pathname,m=(opt.method||'GET').toUpperCase(),q=u.searchParams,body=opt.body?JSON.parse(opt.body):{};
  if(p.startsWith('/api/adb/')||p==='/api/estado'||p==='/api/usb/eventos'||p==='/api/respaldos'||p.startsWith('/api/respaldos/'))return fetch(url,opt).then(async r=>{if(!r.ok){const d=await r.json().catch(()=>({}));throw Error(d.error||r.statusText)}return r.headers.get('content-type')?.includes('image/')?r:r.json()});
  if(p==='/api/refacciones'){if(m==='GET')return rows('refacciones','select=*&order=nombre.asc,id.asc'+(q.get('q')?buscar(['nombre','categoria','proveedor'],q.get('q')):''));if(m==='POST')return create('refacciones',body);throw Error('Método no soportado')}
  let mt=p.match(/^\/api\/refacciones\/(\d+)$/);if(mt)return m==='DELETE'?del('refacciones',mt[1]):m==='PUT'?moverPieza(mt[1],body):one('refacciones',mt[1]);
  if(p==='/api/clientes')return m==='GET'?rows('clientes','select=*&order=nombre.asc,id.asc'+(q.get('q')?buscar(['nombre','telefono','email'],q.get('q')):'')):create('clientes',body);
  mt=p.match(/^\/api\/clientes\/(\d+)$/);if(mt)return m==='DELETE'?del('clientes',mt[1]):m==='PUT'?update('clientes',mt[1],body):one('clientes',mt[1]);
  if(p==='/api/reparaciones'){if(m!=='GET')return crearOrden(body);
   let out=(await ordenes(LISTA+(q.get('estado')?`&estado=eq.${encodeURIComponent(q.get('estado'))}`:'')+'&order=actualizado.desc,id.desc')).map(r=>({...r,cliente_nombre:r.clientes?.nombre||'',cliente_telefono:r.clientes?.telefono||'',cliente_email:r.clientes?.email||'',fotos_count:r.fotos?.length||0}));
   const term=String(q.get('q')||'').trim().toLocaleLowerCase('es-MX');if(term)out=out.filter(r=>[r.id,r.cliente_nombre,r.cliente_telefono,r.modelo,r.marca,r.imei_serie,r.falla_reportada].some(x=>String(x||'').toLocaleLowerCase('es-MX').includes(term)));return out}
  mt=p.match(/^\/api\/reparaciones\/(\d+)(?:\/(fotos))?$/);if(mt){const id=mt[1];
   if(mt[2]&&m==='POST'){const esVideo=!!body.video,blob=await (await fetch(body.video||body.imagen)).blob(),path=`${id}/${crypto.randomUUID()}.${esVideo?(/webm/.test(blob.type)?'webm':'mp4'):'jpg'}`;await upload(path,blob);
    try{return await create('fotos',{reparacion_id:Number(id),etapa:body.etapa,archivo:path,descripcion:body.descripcion||''})}catch(e){if(!e.red)await removeObject(path).catch(()=>{});throw e}}
   if(m==='DELETE'){try{await update('reparaciones',id,{borrado:new Date().toISOString()})}catch(e){if(e.code==='PGRST204'||e.code==='42703')throw Error('La papelera todavía no está activada en la base de datos. No se borró nada.');throw e}return {ok:true}}
   if(m==='PUT'){const forzar=body._forzar;delete body._forzar;delete body.cliente_nuevo;const r=await guardarOrden(id,body,forzar);return {ok:true,actualizado:r.actualizado}}
   if(q.get('solo')){const s=soloUna.get(id);if(s&&Date.now()-s.t<1500&&s.t>ultimoCambio('/rest/v1/reparaciones'))return structuredClone(s.r);const t=Date.now(),r=await one('reparaciones',id);recordar(id,r.detalles);soloUna.set(id,{r,t});return structuredClone(r)}
   // Abrir una orden pide los mismos datos dos veces seguidas (resumen y formulario): la segunda usa la primera.
   // Si otro aparato la cambió entre medio, la versión guardada aquí lo detecta al guardar.
   const a=abierta;if(a&&a.id===id&&Date.now()-a.t<3000&&a.t>ultimoCambio('/rest/v1/reparaciones?clientes(fotos(pruebas(')){anotarVersion(a.r);return structuredClone(a.d)}
   const t=Date.now(),vacio=e=>{if(e.red)return [];throw e},previo=Promise.all([rows('fotos',`reparacion_id=eq.${id}&select=*&order=creado.asc`).catch(vacio),rows('pruebas',`reparacion_id=eq.${id}&select=*&order=creado.desc`).catch(vacio)]);previo.catch(()=>{});
   const {clientes:c,...r}=await one('reparaciones',id,'*,clientes(*)');anotarVersion(r);recordar(id,r.detalles);const [fs,ps]=await previo;
   const urls=await signedMany(fs.map(f=>f.archivo));fs.forEach((f,i)=>f.url=urls[i]);
   const d={...r,cliente_nombre:c?.nombre,cliente_telefono:c?.telefono,cliente_email:c?.email,fotos:fs,pruebas:ps.map(x=>({...x,resultados_json:JSON.stringify(x.resultados),dispositivo:JSON.stringify(x.dispositivo)}))};if(!sinRed)abierta={id,t,r,d:structuredClone(d)};return d}
  mt=p.match(/^\/api\/fotos\/(\d+)$/);if(mt&&m==='DELETE'){const f=await one('fotos',mt[1]);await removeObject(f.archivo);return del('fotos',mt[1])}
  if(p==='/api/pruebas'){if(m==='POST')return create('pruebas',{...body,resultados:body.resultados||{}});let query='select=*&order=creado.desc';if(q.get('reparacion_id'))query+=`&reparacion_id=eq.${q.get('reparacion_id')}`;return (await rows('pruebas',query)).map(x=>({...x,resultados_json:JSON.stringify(x.resultados)}))}
  throw Error('Ruta de datos no soportada: '+p)
 }
 addEventListener('pointerdown',()=>{hasta=0},true);addEventListener('keydown',()=>{hasta=0},true);
 window.Nube={rapido(){hasta=performance.now()+1500;vistas.clear()},revisar(){for(const [k,v] of vistas)revisar(k,v.path,v.opt,v.s)},ready,fresco,api,rest,rpc,entrar,cerrarSesion,editar,papelera,subir:upload,firmar:signedMany,get session(){return session},get sinRed(){return sinRed},get base(){return edicion?.base||null},get version(){return edicion?.version||null}};
})();
