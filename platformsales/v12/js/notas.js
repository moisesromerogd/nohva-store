/* Notas privadas compartidas por los dos propietarios. La seguridad real la aplica RLS en Supabase. */
(function(){
 'use strict';
 const palette={
  yellow:{bg:'#fff2a8',ink:'#493b0b',line:'#e8d66e'},
  pink:{bg:'#ffd9e7',ink:'#6b2440',line:'#efabc7'},
  blue:{bg:'#d9edff',ink:'#17436b',line:'#a8d2f4'},
  green:{bg:'#ddf4d5',ink:'#28512a',line:'#b8dba9'},
  purple:{bg:'#eadfff',ink:'#49346f',line:'#cfb8f4'},
  orange:{bg:'#ffe1c2',ink:'#70401c',line:'#f3bf8a'}
 };
 const client=()=>{if(!window.nohvaSupabase)throw new Error('No hay conexión con Supabase.');return window.nohvaSupabase;};
 const status=(msg,bad=false)=>{const el=document.getElementById('private-notes-status');if(el){el.textContent=msg;el.style.color=bad?'#fca5a5':'';}};
 const escNote=s=>String(s??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
 window.insertNoteEmoji=function(targetId,emoji){
  const field=document.getElementById(targetId);
  if(!field){status('No se encontró el campo de texto de la nota.',true);return;}
  const wasFocused=document.activeElement===field;
  const start=wasFocused&&typeof field.selectionStart==='number'?field.selectionStart:field.value.length;
  const end=wasFocused&&typeof field.selectionEnd==='number'?field.selectionEnd:start;
  const before=field.value.slice(0,start),after=field.value.slice(end);
  field.value=before+emoji+after;
  const pos=start+emoji.length;
  field.focus();
  if(typeof field.setSelectionRange==='function')field.setSelectionRange(pos,pos);
  field.dispatchEvent(new Event('input',{bubbles:true}));
 };
 window.loadPrivateNotes=async function(){
  const grid=document.getElementById('private-notes-grid');if(!grid)return;
  if(!window.nohvaIsOwner||!window.nohvaIsOwner()){grid.innerHTML='';return;}
  status('Cargando notas…');
  try{
   let request=await client().from('platform_private_notes').select('id,title,body,color,reactions,created_by,created_at,updated_at').order('updated_at',{ascending:false});
   if(request.error && /reactions|column/i.test(request.error.message||'')){
    request=await client().from('platform_private_notes').select('id,title,body,color,created_by,created_at,updated_at').order('updated_at',{ascending:false});
   }
   const {data,error}=request;if(error)throw error;
   if(!data||!data.length){grid.innerHTML='<div class="card sm:col-span-2 xl:col-span-3 text-sm text-slate-400">Todavía no hay notas. Crea la primera para dejarle un mensaje a Shannon.</div>';status('Las notas se comparten entre los dos propietarios.');return;}
   grid.innerHTML=data.map(n=>{const p=palette[n.color]||palette.yellow;return '<article class="rounded-xl p-4 shadow-lg relative" style="background:'+p.bg+';color:'+p.ink+';border:1px solid '+p.line+';transform:rotate('+(Number(n.id.slice(0,2))%2?'-0.35':'0.35')+'deg)"><div class="flex items-center justify-between gap-2 mb-3"><span class="text-[10px] uppercase tracking-widest font-bold opacity-65">Nota compartida</span><span class="text-[10px] opacity-65">'+new Date(n.updated_at||n.created_at).toLocaleString('es-VE')+'</span></div><input id="note-title-'+n.id+'" maxlength="90" class="w-full bg-transparent font-bold text-lg outline-none border-b mb-3 pb-1" style="border-color:'+p.line+';color:'+p.ink+'" value="'+escNote(n.title)+'" placeholder="Sin título"><div class="flex flex-wrap gap-1.5 mb-2" aria-label="Emojis para la nota"><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'😀\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 😀">😀</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'❤️\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar ❤️">❤️</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'👍\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 👍">👍</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'🙌\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 🙌">🙌</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'🎉\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 🎉">🎉</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'📌\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 📌">📌</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'🔔\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 🔔">🔔</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'⏰\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar ⏰">⏰</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'💡\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 💡">💡</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'🛒\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 🛒">🛒</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'📦\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 📦">📦</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'💰\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 💰">💰</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'🚚\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 🚚">🚚</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'✅\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar ✅">✅</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'⚠️\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar ⚠️">⚠️</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'⭐\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar ⭐">⭐</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'📅\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 📅">📅</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'☎️\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar ☎️">☎️</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'💬\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 💬">💬</button><button type="button" onmousedown="event.preventDefault()" onclick="insertNoteEmoji(\''+n.id+'\',\'🔥\')" class="rounded-lg px-2 py-1 text-base hover:bg-black/10 transition" title="Insertar 🔥">🔥</button></div><textarea id="note-body-'+n.id+'" rows="5" maxlength="5000" class="w-full bg-transparent text-sm outline-none resize-y" style="color:'+p.ink+'" placeholder="Escribe aquí…">'+escNote(n.body)+'</textarea><div class="flex flex-wrap gap-2 mt-3 pt-3 border-t" style="border-color:'+p.line+'"><span class="w-full text-[10px] font-bold uppercase tracking-wider opacity-60">Reacciones</span>'+[['read','👀','Leído'],['love','❤️','Me encanta'],['understood','👌','Entendido']].map(([key,emoji,label])=>{const who=(n.reactions||{})[key]||[];const active=who.includes(window.nohvaGetSession().user.id);return '<button type="button" onclick="togglePrivateNoteReaction(\''+n.id+'\',\''+key+'\')" class="rounded-full px-3 py-1.5 text-xs border" style="border-color:'+p.line+';background:'+(active?'rgba(255,255,255,.55)':'transparent')+'">'+emoji+' '+label+(who.length?' · '+who.length:'')+'</button>';}).join('')+'</div><div class="flex items-center justify-between gap-2 mt-4 pt-3 border-t" style="border-color:'+p.line+'"><select id="note-color-'+n.id+'" class="text-xs rounded-lg px-2 py-1 bg-white/50" style="color:'+p.ink+'"><option value="yellow" '+(n.color==='yellow'?'selected':'')+'>Amarillo</option><option value="pink" '+(n.color==='pink'?'selected':'')+'>Rosado</option><option value="blue" '+(n.color==='blue'?'selected':'')+'>Azul</option><option value="green" '+(n.color==='green'?'selected':'')+'>Verde</option><option value="purple" '+(n.color==='purple'?'selected':'')+'>Lila</option><option value="orange" '+(n.color==='orange'?'selected':'')+'>Naranja</option></select><div class="flex gap-2"><button class="text-xs font-bold underline" onclick="savePrivateNote(\''+n.id+'\')">Guardar</button><button class="text-xs opacity-70" onclick="deletePrivateNote(\''+n.id+'\')">Eliminar</button></div></div></article>';}).join('');
   status(data.length+' nota(s) compartida(s).');
  }catch(e){grid.innerHTML='<div class="card text-sm text-rose-300">No se pudieron cargar las notas: '+escNote(e.message)+'</div>';status('Revisa que la migración de notas esté aplicada en Supabase.',true);}
 };
 window.createPrivateNote=async function(){
  if(!window.nohvaIsOwner())return alert('Solo Moisés y Shannon pueden usar las notas.');
  const title=document.getElementById('note-title').value.trim(),body=document.getElementById('note-body').value.trim(),color=document.getElementById('note-color').value;
  if(!title&&!body)return alert('Escribe un título o el contenido de la nota.');
  try{const session=window.nohvaGetSession();const {error}=await client().from('platform_private_notes').insert({title,body,color,created_by:session.user.id});if(error)throw error;
   document.getElementById('note-title').value='';document.getElementById('note-body').value='';document.getElementById('note-color').value='yellow';await loadPrivateNotes();
  }catch(e){status('No se pudo guardar: '+e.message,true);alert('No se pudo guardar la nota: '+(e.message||'Error desconocido'));}
 };
 window.togglePrivateNoteReaction=async function(id,key){
  const allowed=['read','love','understood'];if(!allowed.includes(key))return;
  try{
   const uid=window.nohvaGetSession().user.id;
   const {data,error}=await client().from('platform_private_notes').select('reactions').eq('id',id).single();if(error)throw error;
   const reactions=data.reactions||{},list=Array.isArray(reactions[key])?[...reactions[key]]:[];
   const at=list.indexOf(uid);if(at>=0)list.splice(at,1);else list.push(uid);
   reactions[key]=list;
   const {error:saveError}=await client().from('platform_private_notes').update({reactions}).eq('id',id);if(saveError)throw saveError;
   await loadPrivateNotes();
  }catch(e){status('No se pudo guardar la reacción: '+e.message,true);}
 };
 window.savePrivateNote=async function(id){
  const title=document.getElementById('note-title-'+id).value.trim(),body=document.getElementById('note-body-'+id).value,color=document.getElementById('note-color-'+id).value;
  try{const {error}=await client().from('platform_private_notes').update({title,body,color}).eq('id',id);if(error)throw error;status('Nota guardada.');await loadPrivateNotes();}
  catch(e){status('No se pudo guardar: '+e.message,true);}
 };
 window.deletePrivateNote=async function(id){
  if(!confirm('¿Eliminar esta nota compartida?'))return;
  try{const {error}=await client().from('platform_private_notes').delete().eq('id',id);if(error)throw error;await loadPrivateNotes();}
  catch(e){status('No se pudo eliminar: '+e.message,true);}
 };
})();