/* ============================================================
   INVENTARIO: tabla, mosaico, productos y stock
   ============================================================ */


let invView='list';

try{invView=localStorage.getItem('nohva_invview')||'list'}catch(e){}

const stOf=p=>p.stock<=0?['AGOTADO','bad']:p.stock<=LOWSTOCK?['POCO STOCK','warn']:['EN STOCK','ok'];

const chip=(t,k)=>`<span style="background:color-mix(in srgb,var(--${k}) 14%,transparent);color:var(--${k});padding:.15rem .55rem;border-radius:999px;font-size:.65rem;font-weight:700;white-space:nowrap">${t}</span>`;

function sold(p){let u=0,rev=0;sales.forEach(s=>itemsOf(s).forEach(i=>{if(i.product===p.name){u+=+i.qty||1;rev+=i.qty*i.price;}}));const prof=rev-u*p.costUSD;return{u,rev,prof,m:rev>0?prof/rev*100:0};}

function invFiltered(){const t=(q('iv-q').value||'').toLowerCase().trim(),c=q('iv-cat').value,s=q('iv-st').value,f=q('iv-from').value,to=q('iv-to').value;
 return products.filter(p=>(!t||[p.name,p.id,p.category].some(x=>String(x).toLowerCase().includes(t)))&&(!c||p.category===c)&&(!s||stOf(p)[0]===s)&&(!f||p.createdAt>=f)&&(!to||p.createdAt<=to));}

function filterInventoryTable(){renderInventoryTable();}

function clearInvFilters(){['iv-q','iv-cat','iv-st','iv-from','iv-to'].forEach(i=>q(i).value='');renderInventoryTable();}

function renderInventoryTable(){const body=q('inventory-table-body');if(!body)return;
 const cats=[...new Set([...categories.map(c=>c.name),...products.map(p=>p.category)])].sort(),cv=q('iv-cat').value;
 q('iv-cat').innerHTML='<option value="">Todas</option>'+cats.map(c=>`<option ${c===cv?'selected':''}>${esc(c)}</option>`).join('');
 const b=q('inv-count-badge');if(b)b.innerText=products.length;
 const inv=products.reduce((a,p)=>a+p.stock*p.costUSD,0),val=products.reduce((a,p)=>a+p.stock*p.priceUSD,0),units=products.reduce((a,p)=>a+p.stock,0);
 const sd=products.map(sold),prof=sd.reduce((a,x)=>a+x.prof,0),rev=sd.reduce((a,x)=>a+x.rev,0);
 const k=(t,v,s)=>`<div class="card"><span class="lbl">${t}</span><p class="text-xl font-bold" style="color:var(--text)">${v}</p><p class="text-[11px]" style="color:var(--muted)">${s}</p></div>`;
 q('inv-kpis').innerHTML=k('Productos',products.length,`${units} unidades en stock`)+k('Valor al costo',money(inv),'Lo que invertiste en el stock')+k('Valor a precio de venta',money(val),`≈ ${Math.round(val*bcvRate).toLocaleString('es-VE')} Bs`)+k('Ganancia potencial',money(val-inv),'Si vendes todo el stock')+k('Ganancia por ventas',money(prof),rev?`Margen aprox. ${(prof/rev*100).toFixed(0)}% sobre ${money(rev)}`:'Aún sin ventas');
 const list=invFiltered();
 body.innerHTML=list.map(p=>{const[st,kk]=stOf(p),v=sold(p),um=p.priceUSD?(p.priceUSD-p.costUSD)/p.priceUSD*100:0;
  return `<tr><td><img src="${esc(p.img)}" class="w-11 h-11 rounded-lg object-cover" style="background:var(--surface2)" onerror="this.style.visibility='hidden'"></td>
<td class="font-mono text-[11px]" style="color:var(--muted)">${esc(p.id)}</td>
<td><p class="font-semibold" style="color:var(--text)">${esc(p.name)}</p><p class="text-[11px]" style="color:var(--muted)">Ingresó ${esc(p.createdAt)}</p></td>
<td style="color:var(--text2)">${esc(p.category)}</td><td>${money(p.costUSD)}</td>
<td><b style="color:var(--text)">${money(p.priceUSD)}</b><p class="text-[11px]" style="color:var(--ok)">${Math.round(p.priceUSD*bcvRate).toLocaleString('es-VE')} Bs</p></td>
<td><b style="color:var(--text)">${p.stock}</b> uds<div class="mt-1">${chip(st,kk)}</div></td>
<td>${v.u}</td>
<td>${v.u?`<b style="color:var(${v.prof>=0?'--ok':'--bad'})">${money(v.prof)}</b><p class="text-[11px]" style="color:var(--muted)">${v.m.toFixed(0)}% de margen</p>`:`<span style="color:var(--faint)">—</span><p class="text-[11px]" style="color:var(--muted)">Margen unitario ${um.toFixed(0)}%</p>`}</td>
<td class="whitespace-nowrap"><button class="btn2" onclick="openProd('${p.id}')">Editar</button> <button class="btn2" onclick="restockProduct('${p.id}')" title="Reabastecer">+ Stock</button> <button class="btn2" onclick="sendProductToStudio('${p.id}')" title="Diseñar arte"><i class="fa-solid fa-palette"></i></button></td></tr>`;}).join('')||'<tr><td colspan="10" class="text-center" style="color:var(--muted);padding:2rem">No hay productos con esos filtros.</td></tr>';
 q('iv-count').innerText=`${list.length} de ${products.length} productos`;
 renderInvGrid(list);applyInvView();}

/* ---- Vista lista / mosaico ---- */

function setInvView(v){invView=v;try{localStorage.setItem('nohva_invview',v)}catch(e){}applyInvView();}

function applyInvView(){const g=q('inv-grid'),l=q('inv-list-wrap');if(!g||!l)return;const grid=invView==='grid';g.style.display=grid?'':'none';l.style.display=grid?'none':'';
 const bl=q('iv-v-list'),bg=q('iv-v-grid');if(bl)bl.className=grid?'btn2':'btn';if(bg)bg.className=grid?'btn':'btn2';}

function renderInvGrid(list){const g=q('inv-grid');if(!g)return;
 g.innerHTML=list.map(p=>{const[st,kk]=stOf(p),v=sold(p),um=p.priceUSD?(p.priceUSD-p.costUSD)/p.priceUSD*100:0;
  return `<div class="card p-0 overflow-hidden flex flex-col">
<div class="relative" style="aspect-ratio:1/1;background:var(--surface2)"><img src="${esc(p.img)}" alt="" class="w-full h-full object-cover" onerror="this.style.visibility='hidden'"><div class="absolute top-2 left-2">${chip(st,kk)}</div></div>
<div class="p-3 flex-1 flex flex-col gap-1">
<p class="font-semibold text-sm leading-tight" style="color:var(--text)">${esc(p.name)}</p>
<p class="text-[11px]" style="color:var(--muted)"><span class="font-mono">${esc(p.id)}</span> · ${esc(p.category)}</p>
<div class="flex items-baseline justify-between mt-1"><b style="color:var(--text)">${money(p.priceUSD)}</b><span class="text-[11px]" style="color:var(--ok)">${Math.round(p.priceUSD*bcvRate).toLocaleString('es-VE')} Bs</span></div>
<div class="flex justify-between text-[11px]" style="color:var(--muted)"><span>Stock: <b style="color:var(--text)">${p.stock}</b></span><span>Vendidas: ${v.u}</span></div>
<p class="text-[11px]" style="color:var(--muted)">Costo ${money(p.costUSD)} · ${v.u?`Ganancia <b style="color:var(${v.prof>=0?'--ok':'--bad'})">${money(v.prof)}</b>`:`Margen ${um.toFixed(0)}%`}</p>
<div class="flex gap-1 mt-auto pt-2" style="border-top:1px solid var(--line)"><button class="btn2 flex-1" style="padding:.35rem .4rem" onclick="openProd('${p.id}')">Editar</button><button class="btn2" style="padding:.35rem .6rem" onclick="restockProduct('${p.id}')" title="Reabastecer">+ Stock</button><button class="btn2" style="padding:.35rem .6rem" onclick="sendProductToStudio('${p.id}')" title="Diseñar arte"><i class="fa-solid fa-palette"></i></button></div>
</div></div>`;}).join('')||'<p class="col-span-full text-center" style="color:var(--muted);padding:2rem">No hay productos con esos filtros.</p>';}

/* ---- Reabastecer, agregar, editar y eliminar productos ---- */

async function restockProduct(id){
 const p=products.find(x=>x.id===id);if(!p)return;
 const n=parseInt(await uiPrompt(`¿Cuántas unidades ingresaron de "${p.name}"?`,'5',{title:'Reabastecer',inputmode:'numeric',ok:'Agregar'}),10);
 if(!Number.isInteger(n)||n<=0)return;
 try{
  await window.NohvaData.restockInventory(id,n,'Reabastecimiento desde inventario');
  const fresh=await window.NohvaData.loadPlatformData();
  products=fresh.products;sales=fresh.sales;refreshAll();renderInventoryTable();populateProductSelects();
 }catch(error){uiAlert('No se pudo reabastecer: '+error.message,'warning');}
}

let EDIT=null,PF_IMG='',PF_GALLERY=[];

/* ---- Optimización central de imágenes: WebP + Storage ---- */
async function nohvaImageToWebp(source,{maxSide=1200,quality=.82}={}){
 const blob=source instanceof Blob?source:await (await fetch(source)).blob();
 let bitmap;
 try{bitmap=await createImageBitmap(blob);}catch(error){
  bitmap=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=reject;img.src=URL.createObjectURL(blob);});
 }
 const width=bitmap.width||bitmap.naturalWidth,height=bitmap.height||bitmap.naturalHeight;
 if(!width||!height)throw new Error('No se pudo leer la imagen seleccionada.');
 const scale=Math.min(1,maxSide/Math.max(width,height));
 const canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(width*scale));canvas.height=Math.max(1,Math.round(height*scale));
 const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Tu navegador no pudo procesar la imagen.');
 ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);if(bitmap.close)bitmap.close();
 const webp=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('No se pudo convertir la imagen a WebP.')),'image/webp',quality));
 if(webp.type!=='image/webp')throw new Error('Este navegador no pudo generar WebP. Actualiza el navegador e inténtalo de nuevo.');
 return webp;
}
async function nohvaBackupLegacyImage(db,row,userId){
 if(!row||typeof row.image_url!=='string'||!row.image_url.startsWith('data:image/'))throw new Error('La imagen original no es Base64 válida.');
 const {data:existing,error:readError}=await db.from('platform_inventory_image_backups').select('product_id,original_image_data').eq('product_id',String(row.id)).maybeSingle();
 if(readError)throw new Error('No se pudo verificar el respaldo original: '+readError.message);
 if(existing){
  if(existing.original_image_data!==row.image_url)throw new Error('Ya existe un respaldo diferente para este producto. Se detuvo para evitar perder la imagen actual.');
  return {alreadyBackedUp:true};
 }
 const payload={product_id:String(row.id),product_name:row.name||'',original_image_data:row.image_url};
 if(userId)payload.backed_up_by=userId;
 const {error:insertError}=await db.from('platform_inventory_image_backups').insert(payload);
 if(insertError){
  const {data:check}=await db.from('platform_inventory_image_backups').select('original_image_data').eq('product_id',String(row.id)).maybeSingle();
  if(!check||check.original_image_data!==row.image_url)throw new Error('No se pudo guardar y verificar el respaldo original: '+insertError.message);
 }
 return {alreadyBackedUp:false};
}
async function nohvaUploadWebp(source,productId,kind='main'){
 const db=window.nohvaSupabase;if(!db)throw new Error('No hay conexión con Supabase.');
 const blob=await nohvaImageToWebp(source,{maxSide:kind==='gallery'?1200:1000,quality:.82});
 const safeId=String(productId).replace(/[^a-zA-Z0-9_-]/g,'_');
 const path=safeId+'/'+kind+'-'+Date.now()+'-'+Math.random().toString(36).slice(2,8)+'.webp';
 const {error}=await db.storage.from('nohva-product-images').upload(path,blob,{contentType:'image/webp',cacheControl:'31536000',upsert:false});
 if(error)throw new Error(error.message||'No se pudo subir la imagen WebP.');
 return {path,url:db.storage.from('nohva-product-images').getPublicUrl(path).data.publicUrl};
}
async function nohvaSetPrimaryImageReference(productId,path,userId){
 const db=window.nohvaSupabase;
 const {data:rows,error:readError}=await db.from('platform_product_images').select('id').eq('product_id',productId).eq('is_primary',true).limit(1);
 if(readError)throw new Error('La foto se subió, pero no se pudo consultar su referencia: '+readError.message);
 if(rows&&rows.length){
  const {error}=await db.from('platform_product_images').update({storage_path:path,source_url:null,is_primary:true,sort_order:0,uploaded_by:userId}).eq('id',rows[0].id);
  if(error)throw new Error('La foto se subió, pero no se pudo actualizar su referencia: '+error.message);
 }else{
  const {error}=await db.from('platform_product_images').insert({product_id:productId,storage_path:path,is_primary:true,sort_order:0,uploaded_by:userId});
  if(error)throw new Error('La foto se subió, pero no se pudo registrar su referencia: '+error.message);
 }
}

/* Migración controlada: respalda cada Base64 en tabla protegida antes de reemplazar image_url. */
window.nohvaMigrateLegacyImagesToWebp=async function(){
 const db=window.nohvaSupabase;
 if(!db)throw new Error('No hay conexión con Supabase.');
 const confirmed=window.confirm('Primero se guardará cada imagen Base64 original en una tabla privada de respaldos. Solo después se subirá la versión WebP y se actualizará image_url. ¿Continuar?');
 if(!confirmed)return {cancelled:true};
 const {data:rows,error}=await db.from('platform_inventory').select('id,name,image_url').like('image_url','data:image/%').order('id');
 if(error)throw new Error('No se pudieron consultar las imágenes: '+error.message);
 const session=window.nohvaGetSession?.();
 const result={total:rows.length,converted:0,backedUp:0,skipped:0,failed:[]};
 for(const row of rows){
  let uploaded=null;
  try{
   await nohvaBackupLegacyImage(db,row,session?.user?.id);
   result.backedUp++;
   const uploadedResult=await nohvaUploadWebp(row.image_url,row.id,'legacy-main');
   uploaded=uploadedResult;
   const {data:updated,error:updateError}=await db.rpc('platform_replace_legacy_inventory_image',{p_product_id:String(row.id),p_expected_image:row.image_url,p_new_image_url:uploaded.url});
   if(updateError)throw new Error('No se pudo actualizar la referencia: '+updateError.message);
   if(updated!==true)throw new Error('El producto cambió durante la migración; no se sobrescribió.');
   result.converted++;
  }catch(err){
   result.failed.push({id:row.id,name:row.name,error:err.message||String(err)});
   if(uploaded){try{await db.storage.from('nohva-product-images').remove([uploaded.path]);}catch(cleanupError){}}
  }
 }
 result.skipped=result.total-result.converted-result.failed.length;
 console.table(result.failed);
 console.info('Migración WebP finalizada:',result);
 window.alert('Migración WebP finalizada. Respaldos verificados: '+result.backedUp+'. Convertidas: '+result.converted+' de '+result.total+'. Errores: '+result.failed.length+'. Revisa la consola para ver detalles.');
 return result;
};



function categoryPrefix(name){const c=categories.find(x=>x.name===name);return c?c.code:'PROD';}
function nextId(category){const prefix=categoryPrefix(category);const nums=products.filter(p=>String(p.id).startsWith(prefix+'-')).map(p=>+(String(p.id).match(/(\\d+)$/)||[0,0])[1]);return prefix+'-'+String(Math.max(0,...nums)+1).padStart(3,'0');}
function renderCategoryOptions(selected=''){const s=q('pf-cat');if(!s)return;s.innerHTML='<option value="">Selecciona una categoría</option>'+categories.map(c=>'<option value="'+esc(c.name)+'">'+esc(c.name)+' ('+esc(c.code)+')</option>').join('');s.value=selected||'';}
function updateNewProductCode(){if(!EDIT){q('pf-id').value=nextId(q('pf-cat').value);}}
function openCategories(){renderCategories();const m=q('modal-categories');m.classList.remove('hidden');m.classList.add('flex');}
function closeCategories(){const m=q('modal-categories');m.classList.add('hidden');m.classList.remove('flex');}
function renderCategories(){const box=q('category-list');if(!box)return;box.innerHTML=categories.map((c,i)=>'<div class="flex items-center justify-between gap-2 border-b pb-2" style="border-color:var(--line)"><div><b style="color:var(--text)">'+esc(c.name)+'</b><p class="text-xs" style="color:var(--muted)">Prefijo '+esc(c.code)+'</p></div><div class="flex gap-1"><button class="btn2" onclick="editCategory('+i+')">Editar</button><button class="btn2" onclick="deleteCategory('+i+')" style="color:var(--bad)">Eliminar</button></div></div>').join('')||'<p class="text-xs" style="color:var(--muted)">Aún no hay categorías.</p>';}
function saveCategory(){const name=q('cat-name').value.trim(),code=q('cat-code').value.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(!name||!code)return uiAlert('Escribe el nombre y el prefijo de la categoría.','warning');if(categories.some(c=>c.name.toLowerCase()===name.toLowerCase()))return uiAlert('Ya existe una categoría con ese nombre.','warning');if(categories.some(c=>c.code===code))return uiAlert('Ese prefijo ya está en uso.','warning');categories.push({name,code});localStorage.setItem('nohva_categories',JSON.stringify(categories));q('cat-name').value=q('cat-code').value='';renderCategories();renderInventoryTable();renderCategoryOptions(name);}
function editCategory(i){const c=categories[i],name=prompt('Nombre de la categoría:',c.name);if(name===null)return;const code=prompt('Prefijo del código:',c.code);if(code===null)return;const n=name.trim(),k=code.trim().toUpperCase().replace(/[^A-Z0-9]/g,'');if(!n||!k)return alert('Nombre y prefijo son obligatorios.');if(categories.some((x,j)=>j!==i&&(x.name.toLowerCase()===n.toLowerCase()||x.code===k)))return alert('El nombre o prefijo ya está en uso.');const old=c.name;categories[i]={name:n,code:k};products.forEach(p=>{if(p.category===old)p.category=n;});localStorage.setItem('nohva_categories',JSON.stringify(categories));renderCategories();renderInventoryTable();renderCategoryOptions(n);}
async function deleteCategory(i){const c=categories[i],used=products.some(p=>p.category===c.name);if(used)return uiAlert('Esta categoría tiene productos asociados. Reasigna esos productos antes de eliminarla.','warning');if(!(await uiConfirm('¿Eliminar la categoría '+c.name+'?',{title:'Eliminar categoría',ok:'Eliminar',danger:true})))return;categories.splice(i,1);localStorage.setItem('nohva_categories',JSON.stringify(categories));renderCategories();renderInventoryTable();renderCategoryOptions();}




/* ---- Migración segura de fotos Base64 existentes a WebP/Storage ---- */
async function migrateLegacyProductImages(){
 if(!window.nohvaIsOwner?.())return uiAlert('Solo un propietario puede ejecutar esta migración.','warning');
 const db=window.nohvaSupabase,session=window.nohvaGetSession?.();
 if(!db||!session?.user)return uiAlert('No se pudo validar la sesión de Supabase.','error');
 const candidates=products.filter(p=>typeof p.img==='string'&&p.img.startsWith('data:image/'));
 if(!candidates.length)return uiAlert('No hay fotografías Base64 pendientes de migrar.','success');
 if(!(await uiConfirm('Se convertirán '+candidates.length+' fotografías a WebP y se guardarán en Supabase Storage. Las imágenes Base64 originales no se borrarán de forma manual durante este proceso. ¿Continuar?',{title:'Optimizar fotografías existentes',ok:'Iniciar migración'})))return;
 const status=q('image-migration-status');const trigger=q('image-migration-btn');
 if(trigger)trigger.disabled=true;
 let done=0,failed=0;
 try{
  for(let index=0;index<candidates.length;index++){
   const product=candidates[index];let uploaded=null;
   if(status)status.textContent='Optimizando '+(index+1)+'/'+candidates.length+': '+product.name;
   try{
    await nohvaBackupLegacyImage(db,{id:product.id,name:product.name,image_url:product.img},session.user.id);
    uploaded=await nohvaUploadWebp(product.img,product.id,'main');
    const {data:rows,error:readError}=await db.from('platform_product_images').select('id').eq('product_id',product.id).eq('is_primary',true).limit(1);
    if(readError)throw readError;
    if(rows&&rows.length){
     const {error}=await db.from('platform_product_images').update({storage_path:uploaded.path,source_url:null,is_primary:true,sort_order:0,uploaded_by:session.user.id}).eq('id',rows[0].id);
     if(error)throw error;
    }else{
     const {error}=await db.from('platform_product_images').insert({product_id:product.id,storage_path:uploaded.path,is_primary:true,sort_order:0,uploaded_by:session.user.id});
     if(error)throw error;
    }
    const {data:updated,error:updateError}=await db.rpc('platform_replace_legacy_inventory_image',{p_product_id:String(product.id),p_expected_image:product.img,p_new_image_url:uploaded.url});
    if(updateError)throw updateError;
    if(updated!==true)throw new Error('El producto cambió durante la migración; no se sobrescribió.');
    product.img=uploaded.url;done++;
   }catch(error){
    if(uploaded)await db.storage.from('nohva-product-images').remove([uploaded.path]);
    failed++;console.error('Migración de imagen fallida para '+product.id,error);
   }
   if(status)status.textContent='Migración: '+done+' correctas · '+failed+' con error · '+(index+1)+'/'+candidates.length+' procesadas.';
  }
  save();renderInventoryTable();
  if(status)status.textContent='Proceso finalizado: '+done+' fotografías migradas y '+failed+' con error. Las imágenes originales siguen intactas en los datos hasta una limpieza posterior.';
  uiAlert('Migración finalizada: '+done+' correctas y '+failed+' con error. Revisa las fotografías antes de retirar datos antiguos.','success');
 }finally{if(trigger)trigger.disabled=false;}
}

async function syncPrimaryProductImages(){
 const db=window.nohvaSupabase;if(!db)return;
 const {data,error}=await db.from('platform_product_images').select('product_id,storage_path,source_url').eq('is_primary',true);
 if(error){console.warn('No se pudieron sincronizar las fotos principales:',error.message);return;}
 let changed=false;
 (data||[]).forEach(row=>{const p=products.find(x=>x.id===row.product_id);if(!p)return;const url=row.source_url||db.storage.from('nohva-product-images').getPublicUrl(row.storage_path).data.publicUrl;if(url&&p.img!==url){p.img=url;changed=true;}});
 if(changed){save();renderInventoryTable();}
}
async function loadProductGallery(productId){
 const box=q('pf-gallery'),status=q('pf-gallery-status');PF_GALLERY=[];
 if(!box)return;
 if(!productId){box.innerHTML='<p class="col-span-full text-xs text-slate-500">Guarda primero el producto para habilitar su galería.</p>';return;}
 box.innerHTML='<p class="col-span-full text-xs text-slate-400">Cargando fotografías…</p>';
 const db=window.nohvaSupabase;if(!db){box.innerHTML='<p class="col-span-full text-xs text-rose-300">No hay conexión con Supabase.</p>';return;}
 const {data,error}=await db.from('platform_product_images').select('*').eq('product_id',productId).order('sort_order').order('created_at');
 if(error){box.innerHTML='<p class="col-span-full text-xs text-rose-300">No se pudo cargar la galería. Comprueba la migración de fotografías en Supabase.</p>';if(status)status.textContent=error.message;return;}
 PF_GALLERY=(data||[]).map(row=>({...row,url:row.source_url||db.storage.from('nohva-product-images').getPublicUrl(row.storage_path).data.publicUrl}));
 let primary=PF_GALLERY.find(x=>x.is_primary);
 const p=products.find(x=>x.id===productId);
 if(!primary&&p?.img){
  const {data:legacy,error:legacyError}=await db.from('platform_product_images').insert({product_id:productId,source_url:p.img,is_primary:true,sort_order:0,uploaded_by:window.nohvaGetSession?.()?.user?.id}).select().single();
  if(!legacyError){primary={...legacy,url:p.img};PF_GALLERY.unshift(primary);}
 }
 if(primary&&p&&p.img!==primary.url){p.img=primary.url;PF_IMG=primary.url;q('pf-url').value='';pfPrev();save();}
 renderProductGallery();
}
(function(){
 const css='.gallery-remove-btn{display:flex;align-items:center;justify-content:center;box-shadow:0 3px 8px rgba(0,0,0,.28),0 1px 2px rgba(0,0,0,.18);transform:translateZ(0);transition:transform .16s ease,background-color .16s ease,box-shadow .16s ease;cursor:pointer}.gallery-remove-btn:hover{background:#dc2626;transform:scale(1.08);box-shadow:0 5px 12px rgba(0,0,0,.32)}.gallery-remove-btn:active{transform:scale(.88);background:#b91c1c;box-shadow:0 1px 3px rgba(0,0,0,.22)}.gallery-remove-btn:focus-visible{outline:3px solid rgba(248,113,113,.45);outline-offset:2px}@media(prefers-reduced-motion:reduce){.gallery-remove-btn{transition:none}}';
 if(!document.getElementById('nohva-gallery-remove-style')){const el=document.createElement('style');el.id='nohva-gallery-remove-style';el.textContent=css;document.head.appendChild(el);}
})();
function renderProductGallery(){
 const box=q('pf-gallery');if(!box)return;
 box.className='grid grid-cols-3 gap-3';
 box.innerHTML=PF_GALLERY.length?PF_GALLERY.map((im,i)=>`<div class="relative min-w-0"><button type="button" class="block w-full aspect-square rounded-xl overflow-hidden border-2 ${im.is_primary?'border-sky-400':'border-slate-700'} bg-slate-800" onclick="openProductGalleryLightbox('${im.id}')"><img src="${esc(im.url)}" alt="Foto ${i+1}" class="w-full h-full object-cover"></button><button type="button" aria-label="Eliminar fotografía" title="Eliminar fotografía" class="gallery-remove-btn absolute -top-2 -right-2 w-8 h-8 rounded-full bg-red-600 text-white border-2 border-white/90 font-bold text-xl leading-none shadow-lg" onclick="event.stopPropagation();deleteProductGalleryImage('${im.id}')">−</button></div>`).join(''):'<p class="col-span-full text-xs text-slate-500 py-2">Todavía no hay fotos. Agrega imágenes para crear la galería.</p>';
}
function openProductGalleryLightbox(imageId){
 const im=PF_GALLERY.find(x=>x.id===imageId);if(!im)return;
 const modal=q('pf-gallery-lightbox');if(!modal)return;
 modal.dataset.imageId=imageId;q('pf-gallery-large').src=im.url;
 q('pf-gallery-primary').textContent=im.is_primary?'Principal':'Poner como principal';
 q('pf-gallery-primary').disabled=!!im.is_primary;
 modal.classList.remove('hidden');modal.classList.add('flex');
}
function closeProductGalleryLightbox(){
 const modal=q('pf-gallery-lightbox');if(!modal)return;
 modal.classList.add('hidden');modal.classList.remove('flex');modal.dataset.imageId='';
}
function galleryLightboxAction(action){
 const modal=q('pf-gallery-lightbox'),id=modal?.dataset.imageId;if(!id)return;
 if(action==='primary'){closeProductGalleryLightbox();setProductGalleryPrimary(id);return;}
 if(action==='use'){closeProductGalleryLightbox();useProductGalleryImageInStudio(id);return;}
 if(action==='delete'){closeProductGalleryLightbox();deleteProductGalleryImage(id);}
}
async function uploadProductGalleryFiles(e){
 const files=[...(e.target.files||[])];e.target.value='';if(!files.length)return;
 const productId=EDIT||q('pf-id').value.trim(),p=products.find(x=>x.id===productId);
 if(!EDIT||!p){uiAlert('Guarda primero el producto. Después podrás agregar sus fotografías.','warning');return;}
 if(!window.nohvaIsOwner?.())return uiAlert('Solo los propietarios pueden administrar fotografías.','warning');
 const db=window.nohvaSupabase,session=window.nohvaGetSession?.();if(!db||!session?.user)return uiAlert('No se pudo validar tu sesión.','error');
 const status=q('pf-gallery-status');
 for(const file of files){
  if(!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)){uiAlert('Formato no admitido: '+file.name,'warning');continue;}
  if(file.size>8*1024*1024){uiAlert('La imagen '+file.name+' supera el límite de 8 MB.','warning');continue;}
  if(status)status.textContent='Optimizando y subiendo '+file.name+'…';
  let uploaded;
  try{uploaded=await nohvaUploadWebp(file,productId,'gallery');}
  catch(upErr){if(status)status.textContent='Error al procesar '+file.name+': '+upErr.message;continue;}
  const path=uploaded.path;
  const isPrimary=PF_GALLERY.length===0&&!PF_GALLERY.some(x=>x.is_primary);
  const {data:row,error:dbErr}=await db.from('platform_product_images').insert({product_id:productId,storage_path:path,is_primary:isPrimary,sort_order:PF_GALLERY.length,uploaded_by:session.user.id}).select().single();
  if(dbErr){await db.storage.from('nohva-product-images').remove([path]);if(status)status.textContent='No se pudo guardar la referencia: '+dbErr.message;continue;}
  const url=uploaded.url;
  PF_GALLERY.push({...row,url});
  if(isPrimary){p.img=url;PF_IMG=url;q('pf-url').value='';pfPrev();save();}
 }
 renderProductGallery();if(status)status.textContent='Galería actualizada.';
 renderInventoryTable();
}
async function setProductGalleryPrimary(imageId){
 const image=PF_GALLERY.find(x=>x.id===imageId);if(!image)return;
 const db=window.nohvaSupabase;
 const {error:clearErr}=await db.from('platform_product_images').update({is_primary:false}).eq('product_id',EDIT);
 if(clearErr)return uiAlert('No se pudo actualizar la foto principal: '+clearErr.message,'error');
 const {error}=await db.from('platform_product_images').update({is_primary:true}).eq('id',imageId);
 if(error)return uiAlert('No se pudo seleccionar la foto: '+error.message,'error');
 const p=products.find(x=>x.id===EDIT);if(p){p.img=image.url;PF_IMG=image.url;q('pf-url').value='';pfPrev();save();}
 await loadProductGallery(EDIT);renderInventoryTable();uiAlert('Fotografía principal actualizada.','success');
}
async function deleteProductGalleryImage(imageId){
 const image=PF_GALLERY.find(x=>x.id===imageId);if(!image)return;
 if(!(await uiConfirm('¿Eliminar esta fotografía del producto?',{title:'Eliminar fotografía',ok:'Eliminar',danger:true})))return;
 const db=window.nohvaSupabase;
 const {error}=await db.from('platform_product_images').delete().eq('id',imageId);
 if(error)return uiAlert('No se pudo eliminar la fotografía: '+error.message,'error');
 if(image.storage_path){const {error:storageError}=await db.storage.from('nohva-product-images').remove([image.storage_path]);if(storageError)uiAlert('La referencia se eliminó, pero el archivo quedó en Storage: '+storageError.message,'warning');}
 if(image.is_primary){const current=products.find(x=>x.id===EDIT);if(current){current.img='';PF_IMG='';q('pf-url').value='';pfPrev();save();}}
 await loadProductGallery(EDIT);
 let primary=PF_GALLERY.find(x=>x.is_primary),p=products.find(x=>x.id===EDIT);
 if(image.is_primary&&PF_GALLERY.length&&!primary){const next=PF_GALLERY[0];const {error:promoteError}=await db.from('platform_product_images').update({is_primary:true}).eq('id',next.id);if(!promoteError){next.is_primary=true;primary=next;}}
 if(p&&image.is_primary){p.img=primary?.url||'';PF_IMG=p.img;q('pf-url').value='';pfPrev();save();renderInventoryTable();}
 uiAlert('Fotografía eliminada.','success');
}
function useProductGalleryImageInStudio(imageId){
 const image=PF_GALLERY.find(x=>x.id===imageId);if(!image)return;
 const p=products.find(x=>x.id===EDIT);if(typeof setStudioProductImage==='function'){closeProd();switchTab('design');if(p){q('design-prod-select').value=p.id;S.title=p.name;S.priceVal=p.priceUSD;syncS();}setStudioProductImage(image.url,p?.name||'Producto');}
 else uiAlert('El Estudio de diseño no está disponible en este momento.','warning');
}

function openProd(id){EDIT=id||null;const p=id?products.find(x=>x.id===id):null;
 q('pf-title').innerText=p?'Editar producto':'Agregar producto';
 renderCategoryOptions(p?p.category:'');
 q('pf-id').value=p?p.id:nextId(categories[0]?.name);q('pf-id').disabled=!!p;q('pf-name').value=p?p.name:'';
 q('pf-cost').value=p?p.costUSD:'';q('pf-price').value=p?p.priceUSD:'';q('pf-stock').value=p?p.stock:'';q('pf-date').value=p?p.createdAt:todayS();
 PF_IMG=p?p.img:'';q('pf-url').value=PF_IMG.startsWith('data:')?'':PF_IMG;q('pf-del').classList.toggle('hidden',!p);pfPrev();loadProductGallery(id||null);
 const m=q('modal-prod');m.classList.remove('hidden');m.classList.add('flex');}

function closeProd(){const m=q('modal-prod');m.classList.add('hidden');m.classList.remove('flex');}

function pfUrl(){PF_IMG=q('pf-url').value.trim();pfPrev();}

function pfPrev(){const i=q('pf-img');i.src=PF_IMG||'data:,';const c=+q('pf-cost').value,p=+q('pf-price').value,e=q('pf-calc');
 if(p>0){const u=p-c;e.innerText=`Ganancia por unidad: ${money(u)} (${(u/p*100).toFixed(0)}%) · Precio en Bs: ${Math.round(p*bcvRate).toLocaleString('es-VE')}`;e.style.color=u<0?'var(--bad)':'var(--muted)';}else e.innerText='';}

async function pfFile(e){const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;if(!f.type.startsWith('image/'))return uiAlert('Selecciona un archivo de imagen.','warning');try{const blob=await nohvaImageToWebp(f,{maxSide:1000,quality:.82});PF_IMG=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob);});q('pf-url').value='';pfPrev();}catch(error){uiAlert('No se pudo optimizar la imagen: '+error.message,'warning');}}

async function saveProd(e){
 e.preventDefault();
 const id=q('pf-id').value.trim(),name=q('pf-name').value.trim();
 if(!name)return uiAlert('Escribe el nombre del producto.','warning');
 if(!EDIT&&products.some(p=>p.id===id))return alert('Ya existe un producto con ese ID.');
 if(!q('pf-cat').value)return uiAlert('Selecciona una categoría.','warning');
 const old=EDIT?products.find(p=>p.id===EDIT):null;
 const o={id,name,category:q('pf-cat').value.trim(),costUSD:+q('pf-cost').value,priceUSD:+q('pf-price').value,stock:parseInt(q('pf-stock').value,10)||0,img:PF_IMG,createdAt:q('pf-date').value||todayS()};
 if(o.stock<0||o.costUSD<0||o.priceUSD<0)return uiAlert('Stock, costo y precio deben ser valores válidos.','warning');
 if(o.priceUSD<o.costUSD&&!(await uiConfirm('El precio de venta es menor que el costo.\n¿Guardar de todas formas?',{title:'Precio menor al costo',ok:'Guardar igual'})))return;
 let uploadedMain=null,mainSaved=false;
 try{
  if(o.img.startsWith('data:image/')){
   uploadedMain=await nohvaUploadWebp(o.img,id,'main');
   o.img=uploadedMain.url;
  }
  await window.NohvaData.upsertInventoryProduct(o);
  mainSaved=!!uploadedMain;
  if(uploadedMain){
   const session=window.nohvaGetSession?.();
   await nohvaSetPrimaryImageReference(id,uploadedMain.path,session?.user?.id||null);
  }
  if(old&&old.stock!==o.stock)await window.NohvaData.adjustInventoryStock(id,o.stock,'Ajuste desde edición de producto');
  const fresh=await window.NohvaData.loadPlatformData();
  products=fresh.products;sales=fresh.sales;
  closeProd();populateProductSelects();refreshAll();renderInventoryTable();
 }catch(error){
  if(uploadedMain&&!mainSaved)await window.nohvaSupabase?.storage.from('nohva-product-images').remove([uploadedMain.path]);
  uiAlert('No se pudo guardar el producto: '+error.message,'warning');
 }
}

async function delProd(){
 const p=products.find(x=>x.id===EDIT);if(!p)return;
 const v=sold(p).u;
 if(!(await uiConfirm(`Se archivará "${p.name}".`+(v?'\nSus '+v+' ventas se conservan en el historial.':''),{title:'¿Archivar producto?',ok:'Sí, archivar',danger:true})))return;
 try{
  await window.NohvaData.archiveInventoryProduct(p.id);
  const fresh=await window.NohvaData.loadPlatformData();
  products=fresh.products;sales=fresh.sales;
  closeProd();populateProductSelects();refreshAll();renderInventoryTable();
 }catch(error){uiAlert('No se pudo archivar el producto: '+error.message,'warning');}
}

function populateProductSelects() {
  const designSelect = document.getElementById('design-prod-select');
  designSelect.innerHTML = '<option value="">-- Seleccionar Producto --</option>' +
    products.map(p => `<option value="${p.id}">${p.name} ($${p.priceUSD})</option>`).join('');
  if (saleLines.length) renderSaleLines();
  fillSelects();
}

function fillSelects(){['ad-prod','sch-prod','in-prod','pub-prod','ad2-prod'].forEach(id=>{const s=q(id);if(!s)return;const v=s.value;s.innerHTML=products.map(p=>`<option>${p.name}</option>`).join('');if(v)s.value=v;});}
