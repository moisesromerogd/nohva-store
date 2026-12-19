/* ============================================================
   DISEÑO Y PUBLICACIONES: estudio de diseño, galería y textos de publicación
   ============================================================ */


const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));

const lum=h=>{const[r,g,b]=rgb(h);return(.299*r+.587*g+.114*b)/255};

const ink=h=>lum(h)>.55?'#111827':'#ffffff';

const hex=a=>'#'+a.map(v=>Math.min(255,v).toString(16).padStart(2,'0')).join('');

const shade=(h,p)=>hex(rgb(h).map(v=>Math.max(0,Math.min(255,Math.round(v+2.55*p)))));

const NAMES={full:'Foto completa',white:'Fondo blanco',promo:'Promocional'};

const FONTS=['Outfit','Inter','Georgia','Impact','Courier New'];

let S={mode:'promo',fmt:'1080x1350',title:'',sub:'',info:'',priceVal:0,badge:'¡OFERTA ESPECIAL!',cta:'Escríbenos por DM',price:true,bs:false,font:'Outfit',tsize:84,align:'left',pos:'bottom',bg:'#1e1b4b',acc:'#f59e0b',txt:'#ffffff',titleColor:'#ffffff',subColor:'#e2e8f0',badgeColor:'#f59e0b',badgeTextColor:'#111827',subSize:42,badgeSize:105,textOffsetX:0,textOffsetY:0,badgeOffsetX:0,badgeOffsetY:0,subOffsetX:0,subOffsetY:0,infoOffsetX:0,infoOffsetY:0,priceOffsetX:0,priceOffsetY:0,ctaOffsetX:0,ctaOffsetY:0,shapes:[],dark:45,zoom:100,ox:0,oy:0,footOn:true,foot:cfg.footer,footBg:'#0f172a',footTx:'#ffffff',logoSize:90,logoPos:'tl',logoOn:true};

try{Object.assign(S,JSON.parse(localStorage.getItem('nohva_dfoot')||'{}'))}catch(e){}

let PH=null,LOGO=null,REFC={},GAL=[];

try{GAL=JSON.parse(localStorage.getItem('nohva_designs')||'[]')}catch(e){}

function fld(O,at,k,l,t,o,a,b){const v=O[k];
 if(t==='check')return `<label class="flex items-center gap-2 text-xs text-slate-300"><input type="checkbox" ${at}="${k}" ${v?'checked':''}>${l}</label>`;
 let c;
 if(t==='sel')c=`<select class="inp" ${at}="${k}">${o.map(x=>{const[u,w]=Array.isArray(x)?x:[x,x];return `<option value="${u}" ${u==v?'selected':''}>${w}</option>`}).join('')}</select>`;
 else if(t==='area')c=`<textarea rows="4" class="inp" ${at}="${k}">${esc(v)}</textarea>`;
 else if(t==='range')c=`<input type="range" class="w-full" min="${a}" max="${b}" value="${v}" ${at}="${k}">`;
 else c=`<input type="${t}" class="${t==='color'?'h-9 w-full rounded':'inp'}" value="${esc(v)}" ${at}="${k}">`;
 return `<div><span class="lbl">${l}</span>${c}</div>`;}

const grp=(t,h,open)=>`<details class="card" ${open?'open':''}><summary class="text-sm font-bold text-white cursor-pointer">${t}</summary><div class="grid grid-cols-2 gap-3 mt-3">${h}</div></details>`;

const FMT=[['1080x1080','Cuadrado 1:1'],['1080x1350','Vertical 4:5'],['1080x1920','Historia 9:16']];

const POS=[['top','Arriba'],['center','Centro'],['bottom','Abajo']],COR=[['tl','Arriba izq.'],['tr','Arriba der.'],['bl','Abajo izq.'],['br','Abajo der.']];

function buildStudio(){
 renderNohvaTemplateLibrary();

 const f=(...a)=>fld(S,'data-k',...a);
 q('d-groups').innerHTML=
  grp('Formato y foto',f('fmt','Formato','sel',FMT)+f('zoom','Zoom de la foto','range',null,40,250)+f('ox','Mover horizontal','range',null,-500,500)+f('oy','Mover vertical','range',null,-500,500),true)+
  grp('Textos',`<div class="col-span-2">${f('title','Título','text')}</div><div class="col-span-2">${f('sub','Subtítulo','text')}</div><div class="col-span-2">${f('info','Información (una línea por punto)','area')}</div>`+f('badge','Etiqueta o descuento','text')+f('cta','Botón o llamada','text')+f('priceVal','Precio USD','number')+f('font','Tipografía','sel',FONTS)+f('price','Mostrar precio','check')+f('bs','Mostrar en Bs','check')+f('tsize','Tamaño del título','range',null,40,140)+f('subSize','Tamaño del subtítulo','range',null,24,72)+f('textOffsetX','Mover textos horizontal','range',null,-250,250)+f('textOffsetY','Mover textos vertical','range',null,-250,250)+f('align','Alineación','sel',[['left','Izquierda'],['center','Centro']])+f('pos','Posición del texto','sel',POS),true)+
  grp('Colores y detalles',f('bg','Fondo','color')+f('acc','Color de acento','color')+f('titleColor','Color del título','color')+f('subColor','Color del subtítulo','color')+f('badgeColor','Fondo de etiqueta','color')+f('badgeTextColor','Texto de etiqueta','color')+f('txt','Color de llamada','color')+f('badgeSize','Tamaño de etiqueta','range',null,55,150)+f('dark','Oscurecer foto','range',null,0,90))+
  grp('Footer fijo',`<div class="col-span-2">${f('footOn','Mostrar footer','check')}</div><div class="col-span-2">${f('foot','Texto del footer','text')}</div>`+f('footBg','Fondo','color')+f('footTx','Texto','color')+`<button class="btn2 col-span-2" onclick="saveFoot()">Guardar como predeterminado</button>`)+
  grp('Edición por capas',`<p class="col-span-2 text-xs text-slate-400">Haz clic sobre la foto, el título, subtítulo, precio, etiqueta o logo y arrástralo por separado.</p><div class="col-span-2"><span class="lbl">Elemento seleccionado</span><div id="d-selected-label" class="text-sm font-semibold text-cyan-300">Ninguno</div></div>`)+grp('Logo',`<div class="col-span-2">${f('logoOn','Mostrar logo','check')}</div><label class="btn2 col-span-2 text-center cursor-pointer">Subir logo<input type="file" accept="image/*" class="hidden" onchange="loadLogo(event)"></label>`+f('logoSize','Tamaño','range',null,40,300)+f('logoPos','Posición','sel',COR));
 q('d-modes').innerHTML=Object.keys(NAMES).map(m=>`<button class="btn2" data-m="${m}" onclick="S.mode='${m}';drawMain()">${NAMES[m]}</button>`).join('');
 document.querySelectorAll('#tab-design [data-k]').forEach(el=>el.addEventListener('input',()=>{const k=el.dataset.k;S[k]=el.type==='checkbox'?el.checked:el.type==='range'?+el.value:el.value;drawMain();}));
 setupStudioCanvas();
}

function syncS(){document.querySelectorAll('#tab-design [data-k]').forEach(el=>{const v=S[el.dataset.k];if(el.type==='checkbox')el.checked=!!v;else el.value=v;});}

function saveFoot(){localStorage.setItem('nohva_dfoot',JSON.stringify({foot:S.foot,footOn:S.footOn,footBg:S.footBg,footTx:S.footTx}));alert('Footer guardado como predeterminado');}

function ln(c,t,mw){const out=[];String(t||'').split('\n').forEach(p=>{let l='';p.split(' ').forEach(w=>{const n=l?l+' '+w:w;if(c.measureText(n).width>mw&&l){out.push(l);l=w}else l=n});out.push(l)});return out.filter(x=>x!=='');}

function drawArt(cv,W,mode){
 const[bw,H]=S.fmt.split('x').map(Number),k=W/bw;cv.width=W;cv.height=Math.round(H*k);
 const c=cv.getContext('2d');c.setTransform(k,0,0,k,0,0);
 const isEditor=cv===q('d-canvas');if(isEditor)STUDIO_HITS=[];
 let pad=70,mw=bw-pad*2,white=mode==='white',tx=white?'#111827':S.txt;
 const layout=S.layout||'classic';
 const tp=layout==='split'?'top':layout==='minimal'?'bottom':mode==='full'?S.pos:(S.pos==='top'?'top':'bottom');
 const ts=layout==='minimal'?Math.min(+S.tsize,68):+S.tsize;
 let al=(layout==='split'||layout==='editorial'||layout==='bold')?'left':S.align;
 if(layout==='split')mw=bw*.40; else if(layout==='editorial')mw=bw*.78;
 let ax=(al==='center'?bw/2:pad)+(+S.textOffsetX||0);
 if(layout==='split')ax=pad+(+S.textOffsetX||0);
 c.fillStyle=white?'#ffffff':S.bg;c.fillRect(0,0,bw,H);

 if(S.layout==='editorial'){c.fillStyle=S.acc;c.globalAlpha=.12;c.fillRect(0,0,bw*.34,H);c.globalAlpha=1;c.fillStyle=S.acc;c.fillRect(pad,H*.12,8,H*.18);}
 if(S.layout==='split'){c.fillStyle=S.acc;c.globalAlpha=.18;c.fillRect(bw*.56,0,bw*.44,H);c.globalAlpha=1;}
 if(S.layout==='diagonal'){c.fillStyle=S.acc;c.globalAlpha=.18;c.beginPath();c.moveTo(bw*.58,0);c.lineTo(bw,0);c.lineTo(bw,H);c.lineTo(bw*.22,H);c.closePath();c.fill();c.globalAlpha=1;}
 if(S.layout==='frame'){c.strokeStyle=S.acc;c.lineWidth=10;c.strokeRect(28,28,bw-56,H-56);c.strokeStyle=shade(S.acc,25);c.lineWidth=2;c.strokeRect(48,48,bw-96,H-96);}
 if(S.layout==='minimal'){c.fillStyle=S.acc;c.fillRect(pad,pad,Math.min(180,bw*.18),12);}
 if(S.layout==='bold'){c.fillStyle=S.acc;c.globalAlpha=.2;c.beginPath();c.moveTo(0,H*.68);c.lineTo(bw,H*.34);c.lineTo(bw,H);c.lineTo(0,H);c.closePath();c.fill();c.globalAlpha=1;}
 if(S.layout==='center'){c.strokeStyle=S.acc;c.globalAlpha=.25;c.lineWidth=18;c.beginPath();c.arc(bw*.5,H*.36,bw*.3,0,Math.PI*2);c.stroke();c.globalAlpha=1;}
 if(S.layout==='grid'){c.strokeStyle=S.acc;c.globalAlpha=.18;c.lineWidth=3;for(let xx=pad;xx<bw-pad;xx+=120){c.beginPath();c.moveTo(xx,0);c.lineTo(xx,H);c.stroke();}for(let yy=pad;yy<H-pad;yy+=120){c.beginPath();c.moveTo(0,yy);c.lineTo(bw,yy);c.stroke();}c.globalAlpha=1;}

 if(mode==='promo'){const g=c.createLinearGradient(0,0,bw,H);g.addColorStop(0,S.bg);g.addColorStop(1,shade(S.bg,-35));c.fillStyle=g;c.fillRect(0,0,bw,H);c.globalAlpha=.18;c.fillStyle=S.acc;c.beginPath();c.arc(bw*.8,H*.3,bw*.45,0,7);c.fill();c.globalAlpha=1;}
 c.textAlign=al;c.textBaseline='top';
 c.font=`800 ${ts}px ${S.font}`;const tl=ln(c,S.title,mw),th=tl.length*ts*1.1;
 c.font=`500 ${ts*.42}px ${S.font}`;const sl=ln(c,S.sub,mw),sh=sl.length*ts*.5;
 c.font=`500 40px ${S.font}`;const il=String(S.info||'').split('\n').filter(Boolean).flatMap(l=>ln(c,'• '+l,mw)),ih=il.length*52;
 const pr=S.price&&+S.priceVal?`$${(+S.priceVal).toFixed(2)}`+(S.bs?`  ·  ${Math.round(S.priceVal*bcvRate)} Bs`:''):'';
 const g=20,total=th+(sh?sh+g:0)+(ih?ih+g:0)+(pr?96+g:0)+(S.cta?80+g:0),fh=S.footOn&&S.foot?90:0;
 const LG=LOGO&&S.logoOn,lg=LG?S.logoSize+20:0;
 let y=(layout==='split'?H*.19:layout==='editorial'?H*.12:layout==='grid'?H*.10:layout==='bold'?H*.13:(tp==='top'?pad+(S.logoPos[0]==='t'?lg:0):tp==='center'?(H-total)/2:H-fh-pad-total))+(+S.textOffsetY||0);
 if(PH&&PH.complete&&PH.naturalWidth){
  let bx=0,by=0,bW=bw,bH=H,cover=true;
  if(layout==='split'){bx=bw*.53;by=H*.12;bW=bw*.40;bH=H*.76;cover=true;}
  else if(layout==='minimal'){bx=pad;by=H*.27;bW=bw-2*pad;bH=H*.52;cover=false;}
  else if(layout==='grid'){bx=bw*.12;by=H*.38;bW=bw*.76;bH=H*.42;cover=false;}
  else if(layout==='editorial'){bx=bw*.10;by=H*.48;bW=bw*.80;bH=H*.34;cover=false;}
  else if(layout==='frame'){bx=bw*.13;by=H*.25;bW=bw*.74;bH=H*.48;cover=false;}
  else if(layout==='bold'){bx=bw*.08;by=H*.30;bW=bw*.84;bH=H*.55;cover=true;}
  else if(white||mode==='promo'){bx=white?pad:bw*.1;bW=bw-2*bx;if(tp==='top'){by=y+total+30;bH=H-fh-pad-by}else{by=pad;bH=y-30-by}bH=Math.max(bH,150);cover=false}
  const r=PH.naturalWidth/PH.naturalHeight,br=bW/bH;let dw,dh;
  if(cover===(r>br)){dh=bH;dw=bH*r}else{dw=bW;dh=bW/r}
  dw*=S.zoom/100;dh*=S.zoom/100;
  c.save();c.beginPath();c.rect(bx,by,bW,bH);c.clip();
  if(!cover){c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=40;c.shadowOffsetY=20}
  c.drawImage(PH,bx+(bW-dw)/2+ +S.ox,by+(bH-dh)/2+ +S.oy,dw,dh);c.restore();
  if(isEditor)STUDIO_HITS.push({id:'photo',x1:bx,y1:by,x2:bx+bW,y2:by+bH});
  if(mode==='full'||layout==='bold'){const g=c.createLinearGradient(0,tp==='top'?0:H,0,tp==='center'?H/2:(tp==='top'?H*.7:H*.3));g.addColorStop(0,`rgba(0,0,0,${S.dark/100})`);g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,bw,H);}
 }else{c.save();c.fillStyle='#94a3b8';c.font='40px Inter';c.textAlign='center';c.textBaseline='middle';c.fillText('Sube la foto del producto',bw/2,H*.3);c.restore();}
 (S.shapes||[]).forEach(o=>{c.save();c.strokeStyle=o.color||S.acc;c.fillStyle=o.color||S.acc;c.lineWidth=o.width||8;c.globalAlpha=o.opacity??.85;const x=o.x*bw,y=o.y*H,w=o.w*bw,h=o.h*H;if(isEditor)STUDIO_HITS.push({id:'shape:'+S.shapes.indexOf(o),x1:x-w/2-20,y1:y-h/2-20,x2:x+w/2+20,y2:y+h/2+20});if(o.type==='circle'){c.beginPath();c.arc(x,y,Math.max(12,w),0,Math.PI*2);o.fill?c.fill():c.stroke()}else if(o.type==='rect'){o.fill?c.fillRect(x-w/2,y-h/2,w,h):c.strokeRect(x-w/2,y-h/2,w,h)}else{c.beginPath();c.moveTo(x-w/2,y);c.lineTo(x+w/2,y+h);c.stroke()}c.restore();});
 const hit=(id,x1,y1,x2,y2)=>{if(isEditor)STUDIO_HITS.push({id,x1,y1,x2,y2});};
 const ox=(key)=>+S[key+'OffsetX']||0,oy=(key)=>+S[key+'OffsetY']||0;
 c.fillStyle=S.titleColor||tx;c.font=`800 ${ts}px ${S.font}`;const titleY=y+oy('title');tl.forEach((l,i)=>c.fillText(l,ax+ox('title'),titleY+i*ts*1.1));hit('title',ax+ox('title')-(al==='center'?mw/2:0),titleY-8,ax+ox('title')+(al==='center'?mw/2:mw),titleY+Math.max(ts,th)+8);y+=th+g;
 if(sh){const sy=y+oy('sub'),ss=+S.subSize||ts*.42;c.font=`500 ${ss}px ${S.font}`;c.fillStyle=S.subColor||tx;c.globalAlpha=.95;sl.forEach((l,i)=>c.fillText(l,ax+ox('sub'),sy+i*ts*.5));c.globalAlpha=1;hit('sub',ax+ox('sub')-(al==='center'?mw/2:0),sy-6,ax+ox('sub')+(al==='center'?mw/2:mw),sy+Math.max(ss,sh)+8);y+=sh+g;}
 if(ih){const iy=y+oy('info');c.font=`500 40px ${S.font}`;il.forEach((l,i)=>c.fillText(l,ax+ox('info'),iy+i*52));hit('info',ax+ox('info')-(al==='center'?mw/2:0),iy-6,ax+ox('info')+(al==='center'?mw/2:mw),iy+ih+8);y+=ih+g;}
 const px=(w)=>al==='center'?ax-w/2:ax;
 if(pr){const py=y+oy('price');c.font=`800 58px ${S.font}`;const w=c.measureText(pr).width+60,xp=px(w)+ox('price');c.fillStyle=S.acc;c.beginPath();c.roundRect(xp,py,w,96,48);c.fill();c.fillStyle=ink(S.acc);c.textAlign='left';c.fillText(pr,xp+30,py+18);c.textAlign=al;hit('price',xp-8,py-8,xp+w+8,py+104);y+=96+g;}
 if(S.cta){const cy=y+oy('cta');c.font=`700 38px ${S.font}`;const w=c.measureText(S.cta).width+70,xp=px(w)+ox('cta');c.strokeStyle=tx;c.lineWidth=4;c.beginPath();c.roundRect(xp,cy,w,80,40);c.stroke();c.fillStyle=tx;c.textAlign='left';c.fillText(S.cta,xp+35,cy+20);c.textAlign=al;hit('cta',xp-8,cy-8,xp+w+8,cy+88);}
 if(S.badge){const R=+S.badgeSize||105,bx=(layout==='split'?bw*.48:layout==='editorial'?bw*.82:bw-pad-R)+(+S.badgeOffsetX||0),by=(layout==='split'?H*.79:(tp==='top'?H*.6:pad+R+(LOGO&&S.logoPos==='tr'?lg:0)))+(+S.badgeOffsetY||0);c.fillStyle=S.badgeColor||S.acc;c.beginPath();c.arc(bx,by,R,0,7);c.fill();c.fillStyle=S.badgeTextColor||ink(S.badgeColor||S.acc);c.textAlign='center';c.font=`800 ${Math.max(18,R*.3)}px ${S.font}`;const bl=ln(c,S.badge,R*1.5);bl.forEach((l,i)=>c.fillText(l,bx,by-bl.length*19+i*38));if(isEditor)STUDIO_HITS.push({id:'badge',x1:bx-R-10,y1:by-R-10,x2:bx+R+10,y2:by+R+10});}
 if(LG){const r=LOGO.naturalWidth/LOGO.naturalHeight,h=+S.logoSize,w=h*r,x=S.logoPos[1]==='l'?pad:bw-pad-w,yy=S.logoPos[0]==='t'?pad:H-fh-pad-h;c.drawImage(LOGO._mono?tint(LOGO,white?'#111827':S.txt):LOGO,x+(+S.logoOffsetX||0),yy+(+S.logoOffsetY||0),w,h);if(isEditor)STUDIO_HITS.push({id:'logo',x1:x+(+S.logoOffsetX||0)-8,y1:yy+(+S.logoOffsetY||0)-8,x2:x+(+S.logoOffsetX||0)+w+8,y2:yy+(+S.logoOffsetY||0)+h+8});}
 if(fh){c.fillStyle=S.footBg;c.fillRect(0,H-fh,bw,fh);c.fillStyle=S.footTx;c.font='500 30px Inter';c.textAlign='center';c.textBaseline='middle';c.fillText(S.foot,bw/2,H-fh/2,bw-pad);}
}

function drawMain(){
 const cv=q('d-canvas');drawArt(cv,1080,S.mode);
 const selected=STUDIO_HITS.find(h=>h.id===S.selectedElement);
 if(selected){const ctx=cv.getContext('2d'),scale=1080/(+S.fmt.split('x')[0]);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.strokeStyle='#38bdf8';ctx.lineWidth=3;ctx.setLineDash([9,6]);ctx.strokeRect(selected.x1*scale,selected.y1*scale,(selected.x2-selected.x1)*scale,(selected.y2-selected.y1)*scale);ctx.setLineDash([]);[[selected.x1,selected.y1],[selected.x2,selected.y1],[selected.x1,selected.y2],[selected.x2,selected.y2]].forEach(([x,y])=>{ctx.fillStyle='#fff';ctx.strokeStyle='#0284c7';ctx.beginPath();ctx.arc(x*scale,y*scale,7,0,Math.PI*2);ctx.fill();ctx.stroke();});ctx.restore();}
 updateStudioSelection();
 document.querySelectorAll('#d-modes button').forEach(b=>b.className=b.dataset.m===S.mode?'btn':'btn2');
}

function genOptions(){const o=q('d-options');o.classList.remove('hidden');o.innerHTML=Object.keys(NAMES).map(m=>`<div class="card p-2 cursor-pointer" onclick="S.mode='${m}';drawMain()"><canvas id="o-${m}" class="w-full rounded"></canvas><p class="text-xs text-center mt-1 text-slate-300">${NAMES[m]}</p></div>`).join('');Object.keys(NAMES).forEach(m=>drawArt(q('o-'+m),360,m));}

function loadImg(file,cb){const r=new FileReader();r.onload=()=>{const im=new Image();im.onload=()=>cb(im);im.src=r.result;};r.readAsDataURL(file);}

function setStudioPhoto(im,source){PH=im;const thumb=q('d-photo-thumb'),label=q('d-photo-source');if(thumb){thumb.src=im.src||'';thumb.classList.remove('hidden');}if(label)label.textContent=source||'Foto cargada';drawMain();}
function clearStudioPhoto(){PH=null;const thumb=q('d-photo-thumb');if(thumb){thumb.removeAttribute('src');thumb.classList.add('hidden');}const label=q('d-photo-source');if(label)label.textContent='Sin foto. Selecciona una del inventario o sube una propia.';drawMain();}
function loadPhoto(e){const file=e.target.files&&e.target.files[0];if(file)loadImg(file,im=>setStudioPhoto(im,'Foto subida desde tu equipo'));e.target.value='';}

function loadLogo(e){if(e.target.files[0])loadImg(e.target.files[0],im=>{LOGO=im;drawMain();});}

function setStudioProductImage(url,name='Producto'){if(!url)return;PH=new Image();PH.crossOrigin='anonymous';PH.onload=()=>setStudioPhoto(PH,'Foto seleccionada: '+name);PH.onerror=()=>{PH=null;clearStudioPhoto();};PH.src=url;}
function sendProductToStudio(id){const p=products.find(x=>x.id===id);if(!p)return;switchTab('design');q('design-prod-select').value=id;S.title=p.name;S.priceVal=p.priceUSD;if(!S.info)S.info='Calidad garantizada\nEntrega inmediata';setStudioProductImage(p.img,p.name);syncS();drawMain();}

function autoFillDesignFromInventory(){const v=q('design-prod-select').value;if(v)sendProductToStudio(v);}

function updateDesignPreview(){if(q('d-groups')&&q('d-groups').innerHTML)drawMain();}

function dlArt(){try{const a=document.createElement('a');a.href=q('d-canvas').toDataURL('image/png');a.download='arte-nohva.png';a.click();}catch(e){alert('Esta foto no permite exportar. Súbela desde tu equipo con el botón "Subir foto del producto".');}}

function useInPub(){try{P.img=q('d-canvas').toDataURL('image/jpeg',.92);}catch(e){return alert('Sube la foto desde tu equipo para poder usar el arte.');}P.ratio=S.fmt==='1080x1080'?'1/1':'4/5';syncP();switchTab('copies');}

function saveGal(){try{const t=document.createElement('canvas');drawArt(t,720,S.mode);GAL.unshift({img:t.toDataURL('image/jpeg',.8),s:{...S}});GAL=GAL.slice(0,12);localStorage.setItem('nohva_designs',JSON.stringify(GAL));renderGal();drawMain();}catch(e){alert('No se pudo guardar. Sube la foto desde tu equipo o borra diseños de la galería.');}}

function renderGal(){q('d-gallery').innerHTML=GAL.map((g,i)=>`<div><img src="${g.img}" class="rounded cursor-pointer w-full" onclick="Object.assign(S,GAL[${i}].s);syncS();drawMain()"><button class="text-[10px] text-rose-400" onclick="GAL.splice(${i},1);localStorage.setItem('nohva_designs',JSON.stringify(GAL));renderGal()">Borrar</button></div>`).join('')||'<p class="text-xs text-slate-500 col-span-full">Aún no guardas diseños.</p>';}

function loadRefs(e){[...e.target.files].forEach(f=>loadImg(f,im=>{const t=document.createElement('canvas');t.width=t.height=40;const c=t.getContext('2d');c.drawImage(im,0,0,40,40);const d=c.getImageData(0,0,40,40).data;
 for(let i=0;i<d.length;i+=4){const h=hex([0,1,2].map(j=>Math.round(d[i+j]/51)*51));REFC[h]=(REFC[h]||0)+1;}
 q('d-refs').insertAdjacentHTML('beforeend',`<img src="${im.src}" class="h-14 rounded">`);showPal();}));}

const topPal=()=>Object.entries(REFC).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x[0]);

function showPal(){q('d-pal').innerHTML=topPal().map(h=>`<span title="Clic: acento. Doble clic: fondo" style="background:${h}" class="w-8 h-8 rounded-full border border-slate-600 cursor-pointer" onclick="S.acc='${h}';syncS();drawMain()" ondblclick="S.bg='${h}';S.txt='${ink(h)}';syncS();drawMain()"></span>`).join('');}

function applyStyle(){const p=topPal();if(!p.length)return alert('Sube primero una o más referencias.');
 const mean=p.reduce((a,h)=>a+lum(h),0)/p.length,sat=h=>{const v=rgb(h);return Math.max(...v)-Math.min(...v)};
 const s=[...p].sort((a,b)=>lum(a)-lum(b));S.bg=mean>.6?s[s.length-1]:s[0];S.acc=[...p].sort((a,b)=>sat(b)-sat(a))[0];S.txt=ink(S.bg);syncS();drawMain();}

function applyInstr(){const t=q('d-instr').value.toLowerCase(),L=[];const m=(re,fn,msg)=>{const r=t.match(re);if(r){fn(r);L.push(msg)}};
 m(/env[ií]o gratis/,()=>S.badge='ENVÍO GRATIS','etiqueta ENVÍO GRATIS');
 m(/(\d{1,2})\s*%/,r=>S.badge='-'+r[1]+'%','descuento en etiqueta');
 m(/fondo (oscuro|negro)/,()=>{S.bg='#0f172a';S.txt='#ffffff'},'fondo oscuro');
 m(/fondo (claro|blanco)/,()=>{S.bg='#f8fafc';S.txt='#111827'},'fondo claro');
 m(/t[ií]tulo (m[aá]s )?grande/,()=>S.tsize=Math.min(140,+S.tsize+16),'título más grande');
 m(/t[ií]tulo (m[aá]s )?peque/,()=>S.tsize=Math.max(40,+S.tsize-16),'título más pequeño');
 m(/sin footer/,()=>S.footOn=false,'sin footer');m(/con footer/,()=>S.footOn=true,'con footer');
 m(/sin precio/,()=>S.price=false,'sin precio');m(/(muestra|con|agrega) (el )?precio/,()=>S.price=true,'con precio');
 m(/bol[ií]vares|\bbs\b/,()=>S.bs=true,'precio en Bs');
 m(/centrad/,()=>S.align='center','texto centrado');
 m(/texto arriba/,()=>S.pos='top','texto arriba');m(/texto abajo/,()=>S.pos='bottom','texto abajo');
 m(/#[0-9a-f]{6}/,r=>S.acc=r[0],'color de acento');
 m(/"([^"]+)"|“([^”]+)”/,r=>{if(!/env[ií]o gratis/.test(r[0]))S.info=(S.info?S.info+'\n':'')+(r[1]||r[2])},'texto agregado a la información');
 q('d-log').innerText=L.length?'Aplicado: '+L.join(', ')+'.':'No entendí esa instrucción con reglas simples. Con una IA conectada podrá interpretar pedidos más libres.';syncS();drawMain();}

let P={net:'ig',ratio:'1/1',img:'',acct:'nohvastore',loc:'El Tigre, Anzoátegui',tone:'cercano',emoji:true,price:true,bs:true,urg:true,foot:true,tags:'#nohvastore #eltigre #venezuela',extra:'',cta:'Enviar mensaje',full:false,ig:'',fb:'',mkT:'',mkP:'',mkCat:'Electrónica',mkCond:'Nuevo',mkD:''};

const NETS={ig:'Instagram',fb:'Facebook',mk:'Marketplace'};

function buildPub(){const f=(...a)=>fld(P,'data-p',...a);
 q('p-groups').innerHTML=
  grp('Opciones del texto',f('tone','Tono','sel',['cercano','profesional','urgente','divertido'])+f('ratio','Formato en Instagram','sel',[['1/1','Cuadrado 1:1'],['4/5','Vertical 4:5']])+f('emoji','Usar emojis','check')+f('price','Incluir precio','check')+f('bs','Precio también en Bs','check')+f('urg','Aviso de pocas unidades','check')+f('foot','Incluir footer fijo','check')+`<div class="col-span-2">${f('extra','Línea extra (garantía, envío, promo)','text')}</div><div class="col-span-2">${f('tags','Hashtags','text')}</div>`,true)+
  grp('Instagram',`<div class="col-span-2">${f('acct','Cuenta','text')}</div><div class="col-span-2">${f('loc','Ubicación','text')}</div><div class="col-span-2">${f('ig','Descripción (editable)','area')}</div><p id="p-cnt" class="col-span-2 text-[11px] text-slate-400"></p>`,true)+
  grp('Facebook',`<div class="col-span-2">${f('cta','Botón de llamada','sel',['Enviar mensaje','Comprar ahora','Más información','Llamar'])}</div><div class="col-span-2">${f('fb','Texto de la publicación (editable)','area')}</div>`)+
  grp('Marketplace',`<div class="col-span-2">${f('mkT','Título','text')}</div>`+f('mkP','Precio USD','number')+f('mkCond','Estado','sel',['Nuevo','Usado - como nuevo','Usado'])+`<div class="col-span-2">${f('mkCat','Categoría','sel',['Electrónica','Ropa y calzado','Accesorios','Hogar','Otros'])}</div><div class="col-span-2">${f('mkD','Descripción (editable)','area')}</div>`);
 q('p-tabs').innerHTML=Object.entries(NETS).map(([k,v])=>`<button class="btn2" data-n="${k}" onclick="P.net='${k}';renderPub()">${v}</button>`).join('');
 document.querySelectorAll('#tab-copies [data-p]').forEach(el=>el.addEventListener('input',()=>{const k=el.dataset.p;P[k]=el.type==='checkbox'?el.checked:el.value;renderPub();}));}

function syncP(){document.querySelectorAll('#tab-copies [data-p]').forEach(el=>{const v=P[el.dataset.p];if(el.type==='checkbox')el.checked=!!v;else el.value=v;});renderPub();}

function pubFromProduct(){const p=prod(q('pub-prod').value);if(!p.name)return;P.img=p.img;P.mkT=p.name;P.mkP=p.priceUSD;genText();}

function pubInv(){const p=prod(q('pub-prod').value);if(p.img){P.img=p.img;renderPub();}}

function pubArt(){if(q('d-canvas').width&&PH)useInPub();else alert('Primero diseña un arte en el Estudio de diseño.');}

function pubPhoto(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{P.img=r.result;renderPub();};r.readAsDataURL(f);}

function genText(){const p=prod(q('pub-prod').value);if(!p.name)return;const n=p.name;
 const E=s=>P.emoji?s:s.replace(/[\u{1F300}-\u{1FAFF}\u2600-\u27BF\u2B50\uFE0F]/gu,'').replace(/ +\n/g,'\n').trim();
 const intro={cercano:`✨ ${n} ✨\nLo que estabas buscando ya está aquí.`,profesional:`${n}\nCalidad garantizada y atención personalizada.`,urgente:`🔥 ¡${n}! Corre que vuelan 🔥`,divertido:`Tu ${n} te está esperando 😎`}[P.tone];
 const pr=P.price?`💵 ${money(p.priceUSD)}`+(P.bs?` (≈ ${Math.round(p.priceUSD*bcvRate)} Bs a tasa BCV)`:''):'';
 const urg=P.urg&&p.stock<=3?`⚠️ Quedan solo ${p.stock} unidades`:'';
 const core=[intro,pr,urg,P.extra].filter(Boolean).join('\n\n'),ft=P.foot?'\n\n'+cfg.footer:'';
 P.ig=E(core+'\n\n📩 Escríbenos por DM y te lo apartamos.'+ft)+(P.tags?'\n\n'+P.tags:'');
 P.fb=E(core+'\n\n📩 Escríbenos por mensaje privado.'+ft);
 P.mkT=n;P.mkP=p.priceUSD;P.mkD=E(`${n} ${P.mkCond.toLowerCase()}.\n${pr}\n${urg}\n${P.extra}\nAceptamos Pago Móvil, divisas y USDT. Entrega personal o envío.`).replace(/\n{2,}/g,'\n');
 syncP();}

function renderPub(){document.querySelectorAll('#p-tabs button').forEach(b=>b.className=b.dataset.n===P.net?'btn':'btn2');
 const im=(ar)=>P.img?`<img src="${P.img}" style="width:100%;aspect-ratio:${ar};object-fit:cover;display:block">`:`<div style="aspect-ratio:${ar};background:#e5e7eb;color:#6b7280;display:flex;align-items:center;justify-content:center;font-size:14px">Adjunta una foto</div>`;
 const av=`<div style="width:36px;height:36px;border-radius:50%;background:linear-gradient(45deg,#f59e0b,#d946ef,#6366f1);color:#fff;display:flex;align-items:center;justify-content:center;font-weight:700">${esc((P.acct||'N')[0].toUpperCase())}</div>`;
 const W='background:#fff;color:#262626;border:1px solid #dbdbdb;border-radius:12px;max-width:420px;margin:auto;font-family:Inter,sans-serif;overflow:hidden;font-size:14px;white-space:pre-wrap;line-height:1.35';
 let h='';
 if(P.net==='ig'){const long=P.ig.length>125&&!P.full;h=`<div style="${W}"><div style="display:flex;gap:10px;align-items:center;padding:10px;white-space:normal">${av}<div><b>${esc(P.acct)}</b><div style="font-size:12px;color:#737373">${esc(P.loc)}</div></div></div>${im(P.ratio)}<div style="padding:10px 12px;font-size:20px;white-space:normal"><i class="fa-regular fa-heart"></i> &nbsp;<i class="fa-regular fa-comment"></i> &nbsp;<i class="fa-regular fa-paper-plane"></i><i class="fa-regular fa-bookmark" style="float:right"></i></div><div style="padding:0 12px 14px"><b>${esc(P.acct)}</b> ${esc(long?P.ig.slice(0,125):P.ig)}${long?'… <span style="color:#8e8e8e">más</span>':''}</div></div>`;}
 if(P.net==='fb'){const long=P.fb.length>300&&!P.full;h=`<div style="${W}"><div style="display:flex;gap:10px;align-items:center;padding:10px 12px;white-space:normal">${av}<div><b>${esc(P.acct)}</b><div style="font-size:12px;color:#65676b">Justo ahora · <i class="fa-solid fa-earth-americas"></i></div></div></div><div style="padding:0 12px 10px">${esc(long?P.fb.slice(0,300):P.fb)}${long?'… <span style="color:#65676b">Ver más</span>':''}</div>${im('1/1')}<div style="display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#f0f2f5;white-space:normal"><b>${esc(P.acct)}</b><span style="background:#e4e6eb;padding:6px 12px;border-radius:6px;font-weight:600">${esc(P.cta)}</span></div><div style="display:flex;justify-content:space-around;padding:10px;color:#65676b;font-weight:600;white-space:normal"><span>Me gusta</span><span>Comentar</span><span>Compartir</span></div></div>`;}
 if(P.net==='mk')h=`<div style="${W}">${im('1/1')}<div style="padding:12px;white-space:normal"><div style="font-size:22px;font-weight:700">$${(+P.mkP||0).toFixed(2)}</div><div style="font-size:16px">${esc(P.mkT)}</div><div style="font-size:12px;color:#65676b">Publicado justo ahora en ${esc(P.loc)}</div><div style="margin:10px 0;padding:8px;background:#f0f2f5;border-radius:8px;font-size:13px">Estado: ${esc(P.mkCond)} · Categoría: ${esc(P.mkCat)}</div><div style="white-space:pre-wrap">${esc(P.mkD)}</div><div style="margin-top:12px;background:#0866ff;color:#fff;text-align:center;padding:9px;border-radius:8px;font-weight:600">Enviar mensaje</div></div></div>`;
 q('p-prev').innerHTML=h+`<label class="flex items-center gap-2 text-xs text-slate-300 mt-3"><input type="checkbox" ${P.full?'checked':''} onchange="P.full=this.checked;renderPub()">Ver texto completo</label>`;
 const c=q('p-cnt');if(c)c.innerText=`${P.ig.length}/2200 caracteres · ${(P.ig.match(/#/g)||[]).length}/30 hashtags`;}

const pubText=()=>P.net==='ig'?P.ig:P.net==='fb'?P.fb:`${P.mkT}\n$${P.mkP}\n${P.mkD}`;

function copyPub(){navigator.clipboard.writeText(pubText());}

function dlPub(){if(!P.img)return;const a=document.createElement('a');a.href=P.img;a.download='publicacion-nohva';a.target='_blank';a.click();}

function schedPub(){if(!q('p-date').value)return alert('Elige fecha y hora');posts.push({prod:q('pub-prod').value,net:NETS[P.net],date:q('p-date').value,text:pubText().replace(/\n+/g,' ').slice(0,160),done:false});alert('Agregada al calendario de programación');}

const _tc={};

function tint(im,col){if(_tc[col]&&_tc[col].s===im)return _tc[col].c;const t=document.createElement('canvas');t.width=im.naturalWidth;t.height=im.naturalHeight;const x=t.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-in';x.fillStyle=col;x.fillRect(0,0,t.width,t.height);_tc[col]={s:im,c:t};return t;}


/* Biblioteca inicial de plantillas Nohva Store */
const NOHVA_TEMPLATE_GROUPS = [
 {id:'product',name:'Promocionales de productos',desc:'Destaca un producto y motiva la compra.',icon:'fa-box-open',items:[
  {name:'Producto destacado',tag:'MÁS VENDIDO',mode:'promo',bg:'#071b35',acc:'#16b9ed',title:'PRODUCTO\nDESTACADO',sub:'Calidad que te acompaña',badge:'DISPONIBLE',cta:'Pídelo hoy'},
  {name:'Ficha de producto',tag:'CARACTERÍSTICAS',mode:'white',bg:'#f8fafc',acc:'#0ea5e9',title:'CONOCE SUS\nCARACTERÍSTICAS',sub:'Todo lo que necesitas saber',badge:'NUEVO',cta:'Consulta aquí'},
  {name:'Producto premium',tag:'ESTILO ELEGANTE',mode:'full',bg:'#101827',acc:'#38bdf8',title:'DISEÑO Y\nTECNOLOGÍA',sub:'Descubre tu próximo favorito',badge:'EXCLUSIVO',cta:'Escríbenos'}
 ]},
 {id:'offers',name:'Ofertas y descuentos',desc:'Genera urgencia y capta la atención.',icon:'fa-tags',items:[
  {name:'Oferta especial',tag:'PRECIO ANTES / AHORA',mode:'promo',bg:'#071b35',acc:'#ef4444',title:'OFERTA\nESPECIAL',sub:'Aprovecha esta oportunidad',badge:'¡AHORA!',cta:'Comprar ahora'},
  {name:'Flash sale',tag:'TIEMPO LIMITADO',mode:'promo',bg:'#020817',acc:'#facc15',title:'FLASH\nSALE',sub:'Solo por tiempo limitado',badge:'-30%',cta:'Aprovecha ya'},
  {name:'Descuento',tag:'PORCENTAJE',mode:'white',bg:'#ffffff',acc:'#dc2626',title:'DESCUENTOS\nESPECIALES',sub:'En productos seleccionados',badge:'HASTA 40%',cta:'Ver ofertas'},
  {name:'Combo especial',tag:'PAQUETE',mode:'promo',bg:'#082747',acc:'#22d3ee',title:'COMBO\nESPECIAL',sub:'Llévalos juntos y ahorra más',badge:'COMBO',cta:'Pide el tuyo'},
  {name:'Liquidación',tag:'ÚLTIMAS UNIDADES',mode:'promo',bg:'#111827',acc:'#facc15',title:'LIQUIDACIÓN\nDE STOCK',sub:'Últimas unidades disponibles',badge:'¡ÚLTIMAS!',cta:'No te quedes sin él'}
 ]},
 {id:'info',name:'Informativas',desc:'Explica beneficios, características y novedades.',icon:'fa-circle-info',items:[
  {name:'Beneficios',tag:'VENTAJAS',mode:'white',bg:'#f8fafc',acc:'#0284c7',title:'BENEFICIOS\nPARA TI',sub:'Conoce todo lo que ofrece',badge:'CALIDAD',cta:'Más información'},
  {name:'¿Por qué elegirlo?',tag:'ARGUMENTOS',mode:'promo',bg:'#0b1c34',acc:'#22d3ee',title:'¿POR QUÉ\nELEGIRLO?',sub:'Una excelente opción para ti',badge:'RECOMENDADO',cta:'Descúbrelo'},
  {name:'Tips y cuidados',tag:'CONSEJOS',mode:'white',bg:'#f8fafc',acc:'#0ea5e9',title:'TIPS DE\nCUIDADO',sub:'Pequeños consejos para ti',badge:'GUÍA',cta:'Guarda este post'},
  {name:'Novedad',tag:'EN TIENDA',mode:'promo',bg:'#06152b',acc:'#38bdf8',title:'NOVEDAD\nEN TIENDA',sub:'Descubre lo nuevo de Nohva',badge:'NUEVO',cta:'Conócelo'}
 ]},
 {id:'season',name:'Fechas especiales',desc:'Conecta con tus clientes en cada temporada.',icon:'fa-calendar-heart',items:[
  {name:'Navidad',tag:'TEMPORADA',mode:'promo',bg:'#123b2b',acc:'#e8c77b',title:'FELIZ\nNAVIDAD',sub:'Gracias por ser parte de nuestra comunidad',badge:'',cta:'Con cariño, Nohva'},
  {name:'Año nuevo',tag:'CELEBRACIÓN',mode:'promo',bg:'#071b35',acc:'#38bdf8',title:'¡BIENVENIDO\nNUEVO AÑO!',sub:'Nuevos sueños y proyectos',badge:'2027',cta:'Celebremos juntos'},
  {name:'San Valentín',tag:'AMOR',mode:'white',bg:'#fff1f2',acc:'#e11d48',title:'SAN\nVALENTÍN',sub:'Regalos especiales para esa persona única',badge:'',cta:'Encuentra su regalo'},
  {name:'Black Friday',tag:'PROMOCIÓN',mode:'promo',bg:'#080d18',acc:'#22d3ee',title:'BLACK\nFRIDAY',sub:'Descuentos increíbles',badge:'%',cta:'Ver seleccionados'},
  {name:'Día de las Madres',tag:'TEMPORADA',mode:'white',bg:'#fff1f2',acc:'#ec4899',title:'DÍA DE LAS\nMADRES',sub:'El regalo ideal para quien siempre está contigo',badge:'',cta:'Sorpréndela'}
 ]},
 {id:'launch',name:'Presentación de productos',desc:'Presenta nuevos ingresos, colecciones y líneas.',icon:'fa-sparkles',items:[
  {name:'Nuevo ingreso',tag:'LANZAMIENTO',mode:'promo',bg:'#06172d',acc:'#22d3ee',title:'NUEVO\nINGRESO',sub:'Descubre lo último en tienda',badge:'NUEVO',cta:'Disponible ahora'},
  {name:'Colección skincare',tag:'BELLEZA',mode:'white',bg:'#faf5ff',acc:'#a855f7',title:'NUEVA\nCOLECCIÓN',sub:'Cuidado y belleza para tu piel',badge:'BIOAQUA',cta:'Descúbrela'},
  {name:'Línea tecnología',tag:'TECNOLOGÍA',mode:'promo',bg:'#071b35',acc:'#38bdf8',title:'LÍNEA\nTECNOLOGÍA',sub:'Todo conectado contigo',badge:'TECH',cta:'Ver productos'},
  {name:'Línea belleza',tag:'SKINCARE',mode:'white',bg:'#fff1f2',acc:'#ec4899',title:'LÍNEA\nBELLEZA',sub:'Cuida de ti todos los días',badge:'BEAUTY',cta:'Conócela'},
  {name:'Accesorios',tag:'ESENCIALES',mode:'promo',bg:'#0b1b31',acc:'#22d3ee',title:'ACCESORIOS\nESENCIALES',sub:'Todo lo que necesitas para tu día',badge:'IMPRESCINDIBLES',cta:'Ver colección'}
 ]}
];

/* Segunda colección: composiciones con jerarquías y estilos visuales distintos. */
NOHVA_TEMPLATE_GROUPS[0].items.push(
 {name:'Editorial lateral',tag:'COMPOSICIÓN EDITORIAL',layout:'editorial',mode:'white',bg:'#f4f1ea',acc:'#b45309',title:'MENOS ES\nMÁS',sub:'Detalles que hacen la diferencia',badge:'SELECCIÓN',cta:'Descubre más'},
 {name:'Tech futurista',tag:'TECNOLOGÍA',layout:'diagonal',mode:'promo',bg:'#071426',acc:'#00e5ff',title:'EL FUTURO\nEN TUS MANOS',sub:'Tecnología para tu ritmo',badge:'TECH',cta:'Consíguelo'},
 {name:'Premium oscuro',tag:'PREMIUM',layout:'frame',mode:'full',bg:'#111111',acc:'#d6b36a',title:'ELEGANCIA\nEN CADA DETALLE',sub:'Una experiencia superior',badge:'PREMIUM',cta:'Ver colección'},
 {name:'Minimal limpio',tag:'MINIMAL',layout:'minimal',mode:'white',bg:'#f8fafc',acc:'#0f766e',title:'LO ESENCIAL\nPARA TI',sub:'Simple. Útil. Perfecto.',badge:'',cta:'Conoce más'}
);
NOHVA_TEMPLATE_GROUPS[1].items.push(
 {name:'Oferta explosiva',tag:'ALTO IMPACTO',layout:'bold',mode:'promo',bg:'#7f1d1d',acc:'#facc15',title:'¡PRECIO\nESPECIAL!',sub:'No dejes pasar esta oportunidad',badge:'- OFERTA -',cta:'Comprar ya'},
 {name:'Oferta elegante',tag:'PROMO PREMIUM',layout:'editorial',mode:'white',bg:'#f5eee6',acc:'#9f1239',title:'UN DETALLE\nPARA TI',sub:'Precios especiales por tiempo limitado',badge:'EDICIÓN',cta:'Aprovecha'}
);
NOHVA_TEMPLATE_GROUPS[2].items.push(
 {name:'Guía en bloques',tag:'INFORMATIVA',layout:'grid',mode:'white',bg:'#eef2ff',acc:'#4f46e5',title:'TODO LO QUE\nDEBES SABER',sub:'Información clara y sencilla',badge:'GUÍA',cta:'Guárdalo'},
 {name:'Dato destacado',tag:'DATO CLAVE',layout:'center',mode:'promo',bg:'#082f49',acc:'#67e8f9',title:'¿SABÍAS\nQUE…?',sub:'Un dato que te puede interesar',badge:'TIP',cta:'Descubre más'}
);
NOHVA_TEMPLATE_GROUPS[3].items.push(
 {name:'Celebración floral',tag:'TEMPORADA',layout:'center',mode:'white',bg:'#fff1f2',acc:'#be185d',title:'CELEBREMOS\nJUNTOS',sub:'Un momento especial merece algo único',badge:'',cta:'Ver regalos'},
 {name:'Cyber days',tag:'CAMPAÑA DIGITAL',layout:'diagonal',mode:'promo',bg:'#18104a',acc:'#c4b5fd',title:'CYBER\nDAYS',sub:'Tus favoritos a otro nivel',badge:'ONLINE',cta:'Compra aquí'}
);
NOHVA_TEMPLATE_GROUPS[4].items.push(
 {name:'Unboxing / novedad',tag:'RECIÉN LLEGADO',layout:'split',mode:'full',bg:'#172554',acc:'#f0abfc',title:'ACABA DE\nLLEGAR',sub:'Conoce tu nuevo favorito',badge:'NEW',cta:'Ver detalles'},
 {name:'Colección natural',tag:'BELLEZA & CUIDADO',layout:'minimal',mode:'white',bg:'#f0fdf4',acc:'#15803d',title:'RITUAL DE\nBIENESTAR',sub:'Cuida de ti, todos los días',badge:'CARE',cta:'Descubre la línea'}
);


/* Cada tarjeta muestra una miniatura distinta según su composición. */
function nohvaTemplatePreview(t){
 const bg=t.bg,acc=t.acc,ink=t.mode==='white'?'#172033':'#fff',layout=t.layout||'classic';
 const photo=(style)=>'<div style="'+style+';background:linear-gradient(135deg,#dbeafe,#94a3b8 48%,#e2e8f0);border:1px solid rgba(255,255,255,.55);box-shadow:0 5px 14px rgba(0,0,0,.18)"></div>';
 let deco='';
 if(layout==='split')deco=photo('position:absolute;right:8%;top:23%;width:36%;height:48%;border-radius:10px');
 else if(layout==='editorial')deco=photo('position:absolute;left:10%;right:10%;bottom:12%;height:28%;border-radius:8px');
 else if(layout==='frame')deco='<i style="position:absolute;inset:7%;border:2px solid '+acc+';pointer-events:none"></i>'+photo('position:absolute;left:20%;right:20%;top:36%;height:34%;border-radius:50%');
 else if(layout==='minimal')deco=photo('position:absolute;left:17%;right:17%;top:33%;height:39%;border-radius:50% 50% 12px 12px');
 else if(layout==='grid')deco='<div style="position:absolute;left:10%;right:10%;bottom:12%;height:27%;display:grid;grid-template-columns:repeat(3,1fr);gap:4px">'+[1,2,3].map(()=>'<i style="background:rgba(255,255,255,.28);border:1px solid '+acc+'"></i>').join('')+'</div>';
 else if(layout==='bold')deco='<i style="position:absolute;left:-15%;top:52%;width:130%;height:24%;transform:rotate(-18deg);background:'+acc+';opacity:.65"></i>'+photo('position:absolute;left:24%;right:24%;top:28%;height:35%;border-radius:8px');
 else if(layout==='center')deco='<i style="position:absolute;left:20%;right:20%;top:23%;height:48%;border:5px solid '+acc+';border-radius:50%;opacity:.55"></i>';
 else if(layout==='diagonal')deco='<i style="position:absolute;right:-10%;top:0;width:65%;height:100%;background:'+acc+';opacity:.22;clip-path:polygon(50% 0,100% 0,100% 100%,0 100%)"></i>'+photo('position:absolute;right:9%;bottom:12%;width:42%;height:29%;transform:rotate(5deg);border-radius:8px');
 else deco=photo('position:absolute;left:25%;right:25%;bottom:12%;height:24%;border-radius:9px');
 const titleWidth=layout==='split'?'52%':'84%';
 return '<div class="relative overflow-hidden p-3 flex flex-col" style="aspect-ratio:4/5;background:'+bg+';isolation:isolate"><div style="position:absolute;inset:0;background:linear-gradient(145deg,transparent 35%,'+acc+'55);z-index:-1"></div>'+deco+'<span class="text-[8px] tracking-widest font-bold relative" style="color:'+acc+'">NOHVA STORE</span><div class="relative mt-auto mb-auto" style="width:'+titleWidth+';z-index:2"><div class="font-black leading-tight text-sm whitespace-pre-line" style="color:'+ink+'">'+t.title+'</div><div class="text-[8px] mt-2" style="color:'+ink+';opacity:.8">'+t.sub+'</div></div>'+(t.badge?'<span class="self-start rounded-full px-2 py-1 text-[8px] font-black relative" style="background:'+acc+';color:#07111f;z-index:2">'+t.badge+'</span>':'')+'</div>';
}

let NOHVA_TEMPLATE_FILTER='all';
function renderNohvaTemplateLibrary(){
 const root=q('tab-design'); if(!root||q('nohva-template-library'))return;
 const shell=document.createElement('div');shell.id='nohva-template-library';shell.className='mb-5 space-y-4';
 shell.innerHTML='<div class="card space-y-3"><div class="flex flex-wrap items-center justify-between gap-3"><div><h3 class="text-base font-bold text-white"><i class="fa-solid fa-layer-group text-cyan-400 mr-2"></i>Biblioteca de plantillas Nohva</h3><p class="text-xs mt-1" style="color:var(--muted)">Elige una composición para cargarla en el editor y personalizarla.</p></div><span class="text-xs text-slate-400">32 diseños base · 5 categorías</span></div><div id="nohva-template-filters" class="flex flex-wrap gap-2"></div></div><div id="nohva-template-groups" class="space-y-4"></div>';
 root.insertBefore(shell,root.firstElementChild);
 const filters=[{id:'all',name:'Todas'}].concat(NOHVA_TEMPLATE_GROUPS.map(g=>({id:g.id,name:g.name})));
 q('nohva-template-filters').innerHTML=filters.map(f=>'<button class="'+(f.id===NOHVA_TEMPLATE_FILTER?'btn':'btn2')+'" onclick="setNohvaTemplateFilter(\''+f.id+'\')">'+f.name+'</button>').join('');
 const groups=NOHVA_TEMPLATE_GROUPS.filter(g=>NOHVA_TEMPLATE_FILTER==='all'||g.id===NOHVA_TEMPLATE_FILTER);
 q('nohva-template-groups').innerHTML=groups.map(g=>'<section class="card space-y-3"><div class="flex items-center gap-2"><i class="fa-solid '+g.icon+' text-cyan-400"></i><div><h4 class="text-sm font-bold text-white">'+g.name+'</h4><p class="text-[11px]" style="color:var(--muted)">'+g.desc+'</p></div></div><div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">'+g.items.map((t,i)=>'<button class="nohva-template-card text-left rounded-xl overflow-hidden border border-slate-700 hover:border-cyan-400 transition" onclick="useNohvaTemplate(&quot;'+g.id+'&quot;,'+i+')">'+nohvaTemplatePreview(t)+'<div class="p-2 bg-slate-950"><div class="text-xs font-semibold text-white">'+t.name+'</div><div class="text-[10px] text-slate-400">'+t.tag+'</div><div class="text-[10px] text-cyan-300 mt-1">Usar plantilla →</div></div></button>').join('')+'</div></section>').join('');
}
function setNohvaTemplateFilter(id){NOHVA_TEMPLATE_FILTER=id;const root=q('nohva-template-library');if(root)root.remove();renderNohvaTemplateLibrary();}
function useNohvaTemplate(groupId,index){
 const group=NOHVA_TEMPLATE_GROUPS.find(g=>g.id===groupId),t=group&&group.items[index];if(!t)return;
 const keepPhoto=PH;S.layout=t.layout||'classic';S.mode=t.mode;S.bg=t.bg;S.acc=t.acc;S.txt=t.mode==='white'?'#172033':'#ffffff';S.titleColor=S.txt;S.subColor=t.mode==='white'?'#475569':'#e2e8f0';S.badgeColor=t.acc;S.badgeTextColor='#07111f';S.badgeSize=105;S.subSize=42;S.textOffsetX=0;S.textOffsetY=0;S.title=t.title;S.sub=t.sub;S.badge=t.badge;S.cta=t.cta;S.info='';S.priceVal=0;S.price=false;S.bs=false;S.align='center';S.pos='top';S.dark=48;S.footOn=true;
 PH=keepPhoto;syncS();drawMain();
 const editor=q('d-canvas');if(editor)editor.scrollIntoView({behavior:'smooth',block:'center'});
 const log=q('d-log');if(log)log.innerText='Plantilla «'+t.name+'» cargada. '+(PH?'Se conservó la foto seleccionada.':'Selecciona una foto del inventario o sube una desde tu equipo.');
}


// Edición directa sobre el lienzo: arrastra el bloque de textos, la etiqueta o los elementos gráficos.
let studioDrag=null,STUDIO_HITS=[];
function setupStudioCanvas(){
 const cv=q('d-canvas');if(!cv||cv.dataset.dragReady)return;cv.dataset.dragReady='1';
 cv.style.touchAction='none';cv.style.cursor='default';
 cv.addEventListener('pointerdown',e=>{
  const r=cv.getBoundingClientRect(),scale=1080/r.width,x=(e.clientX-r.left)*scale,y=(e.clientY-r.top)*scale;
  const hit=[...STUDIO_HITS].reverse().find(h=>x>=h.x1&&x<=h.x2&&y>=h.y1&&y<=h.y2);
  if(!hit){S.selectedElement=null;updateStudioSelection();drawMain();return;}
  S.selectedElement=hit.id;studioDrag={kind:hit.id,x:e.clientX,y:e.clientY,ox:+S[hit.id+'OffsetX']||0,oy:+S[hit.id+'OffsetY']||0};
  cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing';updateStudioSelection();drawMain();
 });
 cv.addEventListener('pointermove',e=>{if(!studioDrag)return;const r=cv.getBoundingClientRect(),scale=1080/r.width,dx=(e.clientX-studioDrag.x)*scale,dy=(e.clientY-studioDrag.y)*scale,key=studioDrag.kind;if(key==='photo'){S.ox=studioDrag.ox+dx;S.oy=studioDrag.oy+dy;}else{S[key+'OffsetX']=studioDrag.ox+dx;S[key+'OffsetY']=studioDrag.oy+dy;}drawMain();});
 const end=()=>{studioDrag=null;cv.style.cursor='default';};cv.addEventListener('pointerup',end);cv.addEventListener('pointercancel',end);
}
function updateStudioSelection(){const el=q('d-selected-label');if(!el)return;const names={title:'Título',sub:'Subtítulo',info:'Información',price:'Precio',cta:'Llamada a la acción',badge:'Etiqueta',photo:'Foto del producto',logo:'Logo'};el.textContent=names[S.selectedElement]||'Ninguno';}
function addStudioShape(type){S.shapes=S.shapes||[];S.shapes.push({type,x:.5,y:.5,w:type==='circle'?.09:.3,h:type==='line'?.12:.12,color:S.acc,width:8,opacity:.85,fill:false});renderStudioShapeList();drawMain();}
function renderStudioShapeList(){const el=q('d-shape-list');if(!el)return;el.innerHTML=(S.shapes||[]).map((o,i)=>'<div class="flex items-center justify-between gap-2 text-xs rounded-lg p-2 bg-slate-800"><span>'+(o.type==='circle'?'Círculo':o.type==='rect'?'Rectángulo':'Línea')+' '+(i+1)+'</span><div class="flex gap-1"><button class="btn2" onclick="moveStudioShape('+i+',-1)" title="Subir capa">↑</button><button class="btn2" onclick="moveStudioShape('+i+',1)" title="Bajar capa">↓</button><button class="btn2" onclick="duplicateStudioShape('+i+')" title="Duplicar">⧉</button><button class="btn2" onclick="removeStudioShape('+i+')" title="Eliminar">×</button></div></div>').join('')||'<p class="text-xs text-slate-500">Aún no agregas elementos.</p>';}
function moveStudioShape(i,d){const a=S.shapes||[],j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];renderStudioShapeList();drawMain();}
function duplicateStudioShape(i){const a=S.shapes||[];if(!a[i])return;a.splice(i+1,0,{...a[i],x:Math.min(.9,a[i].x+.04),y:Math.min(.9,a[i].y+.04)});renderStudioShapeList();drawMain();}
function removeStudioShape(i){S.shapes.splice(i,1);renderStudioShapeList();drawMain();}
