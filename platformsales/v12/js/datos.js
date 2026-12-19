/* ============================================================
   DATOS: estado de la plataforma, guardado, tasa BCV y respaldo
   Se carga primero. Todo lo demás usa lo que se define aquí.
   ============================================================ */


let bcvRate = 36.50;

let categories = [{name:'Tecnología',code:'TEC'},{name:'Belleza',code:'BEL'},{name:'Calzado',code:'CAL'},{name:'Accesorios',code:'ACC'}];
try{const savedCats=JSON.parse(localStorage.getItem('nohva_categories')||'null');if(Array.isArray(savedCats)&&savedCats.length)categories=savedCats;}catch(e){}

let products = [];

let sales = [];

let activeAds = [
  { id: 'AD-01', name: 'Campaña Reloj Pro Max - Retargeting', budget: '$5.00 /día', clicks: 340, salesCount: 12, status: 'Activa' },
  { id: 'AD-02', name: 'Promo Audífonos Wireless', budget: '$4.00 /día', clicks: 215, salesCount: 8, status: 'Activa' },
  { id: 'AD-03', name: 'Oferta Calzado Deportivo', budget: '$6.00 /día', clicks: 480, salesCount: 15, status: 'Activa' }
];

const q=i=>document.getElementById(i);

const K='nohva_v2';

let posts=[],expenses=[],cfg={footer:'📍 El Tigre · Envíos a todo el país · Pago Móvil, divisas y USDT',wa:''};

const esc=s=>String(s??'').replace(/[&<>"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[m]));

const money=n=>'$'+(+n||0).toFixed(2);

const prod=n=>products.find(p=>p.name===n)||{};

/* ---- Utilidades de ventas (montos, fechas, saldo) ---- */

const round2 = n => Math.round((+n || 0) * 100) / 100;

const isoLocal = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');

const fmtD = iso => { if (!iso) return ''; const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`; };

const DUE_LABELS = { q1: '1 quincena', q2: '2 quincenas', eom: 'Fin de mes', custom: 'Fecha específica' };

function dueFrom(choice, custom) {
  const t = new Date(); t.setHours(0, 0, 0, 0);
  if (choice === 'q1') return isoLocal(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 15));
  if (choice === 'q2') return isoLocal(new Date(t.getFullYear(), t.getMonth(), t.getDate() + 30));
  if (choice === 'eom') return isoLocal(new Date(t.getFullYear(), t.getMonth() + 1, 0));
  return custom || '';
}

function normalizeSale(s) {
  if (!Array.isArray(s.items) || !s.items.length) {
    const n = +s.qty || 1;
    s.items = [{ product: s.product, qty: n, price: round2((+s.amountUSD || 0) / n) }];
  }
  s.items.forEach(i => { i.qty = +i.qty || 1; i.price = +i.price || 0; });
  s.deliveryUSD = round2(Math.max(0,+s.deliveryUSD||0));
  s.amountUSD = round2(s.items.reduce((a, i) => a + i.qty * i.price, 0) + s.deliveryUSD);
  s.product = s.items.map(i => i.product).join(' + ');
  s.qty = s.items.reduce((a, i) => a + i.qty, 0);
  if (typeof s.paid !== 'number' || isNaN(s.paid)) s.paid = s.amountUSD;
  s.paid = round2(Math.min(Math.max(s.paid, 0), s.amountUSD));
  s.payments = s.payments || [];
  s.balance = round2(s.amountUSD - s.paid);
  s.status = s.balance > 0.004 ? 'Pendiente' : 'Concretado';
  if (s.balance <= 0.004) { s.dueDate = ''; s.dueLabel = ''; }
  return s;
}

function itemsOf(s) { if (!s.items || !s.items.length) normalizeSale(s); return s.items; }

const isOverdue = s => s.balance > 0.004 && s.dueDate && s.dueDate < isoLocal(new Date());

/* ---- Carga y guardado (localStorage) ---- */

try{const d=JSON.parse(localStorage.getItem(K)||'null');if(d){activeAds=d.ads||activeAds;bcvRate=d.bcv||bcvRate;posts=d.posts||[];expenses=d.expenses||[];cfg=Object.assign(cfg,d.cfg||{});}}catch(e){}

sales.forEach(normalizeSale);

function save(){try{localStorage.setItem(K,JSON.stringify({ads:activeAds,bcv:bcvRate,posts,expenses,cfg}))}catch(e){}}

setInterval(save,1500);

const LOWSTOCK=2,todayS=()=>new Date().toISOString().slice(0,10);

products.forEach(p=>{if(!p.createdAt)p.createdAt=todayS();});

Object.assign(cfg,{aiUrl:cfg.aiUrl||'',aiKey:cfg.aiKey||'',contacts:cfg.contacts||'',autoSend:!!cfg.autoSend});

cfg.inv=Object.assign({name:'Tienda Nohva',addr:'El Tigre, Anzoátegui',rif:'',msg:'¡Gracias por tu compra!'},cfg.inv||{});

cfg.provider=cfg.provider||'gemini';

cfg.provs=cfg.provs||null;
// Remove legacy provider endpoint/key from browser storage; credentials now live only in Supabase Secrets.
delete cfg.aiUrl; delete cfg.aiKey; save();

/* ---- Tasa BCV ---- */

let bcvManual=false,bcvInfo='';

try{const b=JSON.parse(localStorage.getItem('nohva_bcv')||'null');if(b&&b.rate>0){bcvRate=b.rate;bcvManual=!!b.manual;bcvInfo=b.info||'';}else bcvInfo='Tasa de ejemplo: conectando con el BCV…';}catch(e){}

function applyRate(){
  const display=q('current-bcv-display'), status=q('bcv-status');
  if(display) display.innerText=`1 USD = ${bcvRate.toLocaleString('es-VE',{minimumFractionDigits:2,maximumFractionDigits:4})} Bs`;
  if(status) status.innerText=bcvInfo;
  try{localStorage.setItem('nohva_bcv',JSON.stringify({rate:bcvRate,manual:bcvManual,info:bcvInfo}))}catch(e){}
  updateKpis();
  if(typeof refreshAll==='function') refreshAll();
  if(typeof renderInventoryTable==='function') renderInventoryTable();
  if(typeof updateDesignPreview==='function') updateDesignPreview();
  if(typeof renderPub==='function') renderPub();
}

async function fetchBCV(force){
  if(bcvManual&&!force)return;
  if(force)bcvManual=false;
  const status=q('bcv-status');
  if(status) status.innerText='Actualizando tasa oficial…';
  try {
    let rate=null, updated=null;
    // Fuente primaria: DolarApi, con datos cuya fuente declarada es el BCV.
    try {
      const r=await fetch('https://ve.dolarapi.com/v1/dolares/oficial',{cache:'no-store'});
      if(!r.ok) throw new Error('HTTP '+r.status);
      const d=await r.json();
      rate=+(d.promedio??d.venta??d.compra);
      updated=d.fechaActualizacion?new Date(d.fechaActualizacion):new Date();
      if(!(rate>0)) throw new Error('Tasa inválida');
    } catch(primaryError) {
      // Respaldo de solo lectura que publica la tasa obtenida del BCV.
      const r=await fetch('https://bcv.today/api/v1/rate.json',{cache:'no-store'});
      if(!r.ok) throw new Error('No fue posible consultar las fuentes oficiales');
      const d=await r.json();
      rate=+(d.USD);
      updated=d.updated_at?new Date(d.updated_at):new Date((d.effective_date||d.date||'')+'T12:00:00');
      if(!(rate>0)) throw new Error('Tasa de respaldo inválida');
    }
    bcvRate=rate;
    bcvInfo='Tasa oficial BCV · '+(isNaN(updated.getTime())?'fecha no disponible':updated.toLocaleString('es-VE',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}));
  } catch(e) {
    bcvInfo='No se pudo actualizar. Se conserva la última tasa guardada; verifica la conexión.';
  }
  applyRate();
}

async function promptChangeBCV(){const n=await uiPrompt('Escribe la tasa manual (Bs por USD). Déjala vacía para volver a la automática.',String(bcvRate),{title:'Tasa del dólar',inputmode:'decimal',ok:'Guardar'});if(n===null)return;if(n.trim()==='')return fetchBCV(true);const v=parseFloat(n.replace(',','.'));if(v>0){bcvRate=v;bcvManual=true;bcvInfo='Tasa manual';applyRate();}}

setInterval(()=>fetchBCV(false),30*60*1000);

/* ---- Ajustes y respaldo ---- */

function saveCfg(){cfg.footer=q('cfg-footer').value;cfg.wa=q('cfg-wa').value.replace(/\D/g,'');cfg.inv={name:q('cfg-inv-name').value.trim(),addr:q('cfg-inv-addr').value.trim(),rif:q('cfg-inv-rif').value.trim(),msg:q('cfg-inv-msg').value.trim()};save();alert('Ajustes guardados');}

function exportData(){save();const d=JSON.parse(localStorage.getItem(K));if(d.cfg)delete d.cfg.aiKey;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download='respaldo-nohva-'+new Date().toISOString().slice(0,10)+'.json';a.click();}

function importData(e){const f=e.target.files[0];if(!f)return;const r=new FileReader();r.onload=()=>{try{JSON.parse(r.result);localStorage.setItem(K,r.result);location.reload();}catch(x){alert('El archivo no es un respaldo válido');}};r.readAsText(f);}
