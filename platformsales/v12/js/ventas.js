/* ============================================================
   VENTAS: registro, pedidos con varios productos, saldo pendiente y abonos
   ============================================================ */


const fmtBs = n => (+n || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmtRate = r => (+r || 0).toLocaleString('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const nowHM = () => { const d = new Date(); return String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'); };

function renderSalesTable(data = sales) {
  const tbody = document.getElementById('sales-table-body');
  tbody.innerHTML = '';

  data.forEach(s => {
    normalizeSale(s);
    const amountBs = (s.amountUSD * bcvRate).toFixed(2);
    const pending = s.balance > 0.004, over = isOverdue(s);
    const itemsHtml = s.items.map(i => `<div class="whitespace-nowrap">${i.qty}× ${esc(i.product)} <span class="text-slate-500">· $${(i.qty * i.price).toFixed(2)}</span></div>`).join('');
    const payTip = s.payments.length ? s.payments.map(p => `${fmtD(p.date)}: $${(+p.amt).toFixed(2)} (${p.method}${p.rate ? ' · tasa ' + fmtRate(p.rate) : ''}${p.ref ? ' · ref ' + p.ref : ''})`).join(' | ') : '';
    const stCls = over ? 'bg-rose-500/20 text-rose-300' : pending ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300';
    const stTxt = over ? 'Vencido' : pending ? 'Pendiente' : (s.status || 'Concretado');
    const tr = document.createElement('tr');
    tr.className = "hover:bg-slate-900/50 transition border-b border-slate-800/60";
    tr.innerHTML = `
      <td class="p-3.5 font-mono text-[11px] text-indigo-400">
        ${s.id}
        <span class="block text-[10px] text-slate-500">${s.date}</span>
      </td>
      <td class="p-3.5 font-semibold text-white">${esc(s.client)}</td>
      <td class="p-3.5 text-slate-300">${itemsHtml}</td>
      <td class="p-3.5 font-bold text-slate-200">${s.qty}</td>
      <td class="p-3.5">
        <span class="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-800 text-cyan-300 border border-slate-700">${esc(s.method)}</span>
      </td>
      <td class="p-3.5 font-bold text-slate-100">$${s.amountUSD.toFixed(2)}</td>
      <td class="p-3.5 font-bold text-emerald-400">${amountBs} Bs</td>
      <td class="p-3.5 whitespace-nowrap" ${payTip ? `title="${esc(payTip)}"` : ''}>
        <span class="font-semibold text-slate-200">$${s.paid.toFixed(2)}</span> <span class="text-[10px] text-slate-500">cobrado</span>
        ${pending ? `<span class="block text-[10px] font-semibold ${over ? 'text-rose-400' : 'text-amber-300'}">Debe $${s.balance.toFixed(2)} · ${s.dueDate ? (over ? 'venció ' : 'vence ') + fmtD(s.dueDate) : 'sin fecha'}</span>` : ''}
      </td>
      <td class="p-3.5 text-slate-400 text-[11px]">${esc(s.channel || 'Instagram')}</td>
      <td class="p-3.5"><span class="px-2 py-0.5 rounded text-[10px] font-bold ${stCls}">${stTxt}</span></td>
      <td class="p-3.5">
        <div class="flex items-center gap-1 whitespace-nowrap">
          ${pending ? `<button class="ib ib-pay" title="Registrar abono" aria-label="Registrar abono" onclick="openPay('${s.id}')"><i class="fa-solid fa-hand-holding-dollar"></i></button>` : ''}
          <button class="ib" title="Historial de pagos" aria-label="Historial de pagos" onclick="openHist('${s.id}')"><i class="fa-solid fa-clock-rotate-left"></i></button>
          <button class="ib" title="Imprimir factura" aria-label="Imprimir factura" onclick="printInvoice('${s.id}')"><i class="fa-solid fa-print"></i></button>
          <button class="ib" title="Editar venta" aria-label="Editar venta" onclick="openEditSale('${s.id}')"><i class="fa-solid fa-pen"></i></button>
          <button class="ib ib-del" title="Borrar venta" aria-label="Borrar venta" onclick="delSale('${s.id}')"><i class="fa-solid fa-trash"></i></button>
        </div>
      </td>
    `;
    tbody.appendChild(tr);
  });

  renderSalesSummary(data);
  renderDebtors();
  updateKpis();
}

function renderSalesSummary(rows = sales) {
  const box = document.getElementById('sales-summary'); if (!box) return;
  rows.forEach(normalizeSale);
  const tot = rows.reduce((a, s) => a + s.amountUSD, 0), cob = rows.reduce((a, s) => a + s.paid, 0), pen = rows.reduce((a, s) => a + s.balance, 0);
  const np = rows.filter(s => s.balance > 0.004).length, nv = rows.filter(isOverdue).length;
  const card = (t, v, sub, cls, click) => `<div ${click ? `onclick="${click}" style="cursor:pointer" title="Ver clientes que deben"` : ''} class="bg-slate-900/80 border border-slate-800 rounded-xl p-3"><p class="text-[11px] text-slate-400">${t}</p><p class="text-lg font-bold ${cls}">${v}</p><p class="text-[10px] text-slate-500">${sub}</p></div>`;
  box.innerHTML = card('Vendido', '$' + tot.toFixed(2), `${rows.length} ventas en este filtro`, 'text-white')
    + card('Cobrado', '$' + cob.toFixed(2), 'Dinero que ya entró', 'text-emerald-400')
    + card('Por cobrar', '$' + pen.toFixed(2), np ? `${np} venta${np > 1 ? 's' : ''} con saldo${nv ? ` · ${nv} vencida${nv > 1 ? 's' : ''}` : ''}` : 'Nadie te debe nada', pen > 0 ? (nv ? 'text-rose-400' : 'text-amber-300') : 'text-slate-200', pen > 0 ? "setSalesView('debt')" : '');
}


function saleDateISO(s) {
  if (s.created && /^\d{4}-\d{2}-\d{2}$/.test(s.created)) return s.created;
  if (s.date && /^\d{4}-\d{2}-\d{2}$/.test(s.date)) return s.date;
  return '';
}
function getSalesInDateRange() {
  const from=q('sales-filter-from')?.value||'', to=q('sales-filter-to')?.value||'', month=q('sales-filter-month')?.value||'';
  return sales.filter(s => {
    const d=saleDateISO(s);
    if (!d) return !from && !to && !month;
    if (month && d.slice(0,7)!==month) return false;
    if (from && d<from) return false;
    if (to && d>to) return false;
    return true;
  });
}
function applySalesDateFilter() {
  const month=q('sales-filter-month')?.value||'';
  if(month){q('sales-filter-from').value='';q('sales-filter-to').value='';}
  else if(q('sales-filter-from').value||q('sales-filter-to').value) q('sales-filter-month').value='';
  const rows=getSalesInDateRange();
  const note=q('sales-filter-note');
  if(note) note.innerText=`Mostrando ${rows.length} de ${sales.length} ventas según el período seleccionado.`;
  renderSalesTable(rows);
}
function clearSalesDateFilter() {
  q('sales-filter-month').value='';q('sales-filter-from').value='';q('sales-filter-to').value='';
  applySalesDateFilter();
}
function printSalesReport() {
  const rows=getSalesInDateRange().map(s=>{normalizeSale(s);return s;});
  const total=rows.reduce((a,s)=>a+s.amountUSD,0), collected=rows.reduce((a,s)=>a+s.paid,0), pending=rows.reduce((a,s)=>a+s.balance,0);
  const discounts=rows.reduce((a,s)=>a+(+s.discountUSD||0),0);
  const from=q('sales-filter-from')?.value||'', to=q('sales-filter-to')?.value||'', month=q('sales-filter-month')?.value||'';
  const period=month?month:(from||to)?(from||'Inicio')+' al '+(to||'Hoy'):'Todas las fechas';
  const escHtml=v=>String(v??'').replace(/[&<>\"]/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;'}[m]));
  const tr=rows.map(s=>'<tr><td>'+escHtml(s.id)+'</td><td>'+escHtml(saleDateISO(s)||s.date||'—')+'</td><td>'+escHtml(s.client)+'</td><td>'+escHtml(s.product)+'</td><td class=\"money\">'+money(s.discountUSD||0)+'</td><td class=\"money\">'+money(s.amountUSD)+'</td><td class=\"money\">'+money(s.paid)+'</td><td class=\"money\">'+money(s.balance)+'</td><td>'+escHtml(s.method)+'</td></tr>').join('');
  const w=window.open('','_blank'); if(!w)return uiAlert('Permite las ventanas emergentes para generar el reporte.','warning');
  const logoSrc="data:image/png;base64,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";
  const page='<!doctype html><html lang=\"es\"><head><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Reporte de ventas · Nohva Store</title><style>'+
  ':root{--ink:#17172b;--muted:#72758a;--line:#e7e8ef;--purple:#5145df;--pale:#f3f1ff;--green:#07866d}*{box-sizing:border-box}body{margin:0;background:#f4f5f9;color:var(--ink);font:13px Arial,sans-serif;padding:34px}.sheet{max-width:1180px;margin:0 auto;background:#fff;border:1px solid #e8e9f0;border-radius:18px;padding:38px;box-shadow:0 12px 40px #20234a12}.top{display:flex;align-items:center;justify-content:space-between;gap:24px;border-bottom:2px solid var(--ink);padding-bottom:22px}.brand{display:flex;align-items:center;gap:18px}.brand img{width:155px;height:auto;max-height:78px;object-fit:contain}.brandline{height:54px;width:1px;background:var(--line)}.eyebrow{font-size:10px;letter-spacing:2px;text-transform:uppercase;color:var(--purple);font-weight:800}.heading h1{font-size:26px;letter-spacing:-.8px;margin:6px 0}.heading p,.meta{color:var(--muted);font-size:11px;margin:0}.period{text-align:right}.period strong{display:block;font-size:14px;margin-top:6px}.stats{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:12px;margin:26px 0}.stat{border:1px solid var(--line);border-radius:12px;padding:15px;background:#fff}.stat span{display:block;font-size:10px;color:var(--muted);text-transform:uppercase;letter-spacing:.6px}.stat strong{display:block;font-size:19px;margin-top:8px;letter-spacing:-.4px}.stat.primary{background:var(--pale);border-color:#dedaff}.stat.primary strong{color:var(--purple)}.stat.green strong{color:var(--green)}.stat.amber strong{color:#b77912}.section-title{font-size:13px;font-weight:800;margin:28px 0 10px}.table-wrap{overflow:hidden;border:1px solid var(--line);border-radius:12px}table{width:100%;border-collapse:collapse;font-size:10px}th{background:#f5f5fa;color:#55596d;text-transform:uppercase;letter-spacing:.5px;font-size:9px}th,td{padding:11px 9px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}tbody tr:nth-child(even){background:#fafaff}td.money,th.money{text-align:right;white-space:nowrap}.footer{display:flex;justify-content:space-between;gap:16px;border-top:1px solid var(--line);margin-top:26px;padding-top:14px;color:var(--muted);font-size:10px}.actions{max-width:1180px;margin:0 auto 16px;display:flex;justify-content:flex-end;gap:10px}.actions button{border:0;border-radius:9px;background:var(--purple);color:#fff;padding:11px 17px;font-weight:700;cursor:pointer}.actions .secondary{background:#e9e8f8;color:var(--ink)}@page{size:A4 landscape;margin:12mm}@media print{body{padding:0;background:#fff}.sheet{max-width:none;border:0;border-radius:0;box-shadow:none;padding:0}.actions{display:none}.stats{grid-template-columns:repeat(5,minmax(0,1fr))}tr{break-inside:avoid}}'+
  '</style></head><body><div class=\"actions\"><button class=\"secondary\" onclick=\"window.close()\">Cerrar</button><button onclick=\"window.print()\">Imprimir / Guardar como PDF</button></div><main class=\"sheet\"><header class=\"top\"><div class=\"brand\"><img src=\"'+logoSrc+'\" alt=\"Nohva Store\"><div class=\"brandline\"></div><div class=\"heading\"><div class=\"eyebrow\">Sales & AI Studio</div><h1>Reporte de ventas</h1><p>Resumen comercial y financiero</p></div></div><div class=\"period\"><span class=\"meta\">PERÍODO DEL REPORTE</span><strong>'+escHtml(period)+'</strong><p class=\"meta\">Generado: '+new Date().toLocaleString('es-VE')+'</p></div></header>'+
  '<section class=\"stats\"><div class=\"stat primary\"><span>Ventas registradas</span><strong>'+rows.length+'</strong></div><div class=\"stat primary\"><span>Total vendido</span><strong>'+money(total)+'</strong></div><div class=\"stat amber\"><span>Descuentos</span><strong>'+money(discounts)+'</strong></div><div class=\"stat green\"><span>Total cobrado</span><strong>'+money(collected)+'</strong></div><div class=\"stat\"><span>Por cobrar</span><strong>'+money(pending)+'</strong></div></section><h2 class=\"section-title\">Detalle de operaciones</h2><div class=\"table-wrap\"><table><thead><tr><th>Venta</th><th>Fecha</th><th>Cliente</th><th>Productos</th><th class=\"money\">Descuento</th><th class=\"money\">Total</th><th class=\"money\">Cobrado</th><th class=\"money\">Saldo</th><th>Método</th></tr></thead><tbody>'+
  (tr||'<tr><td colspan=\"9\">No hay ventas para este período.</td></tr>')+'</tbody></table></div><footer class=\"footer\"><span>NOHVA STORE · Documento generado desde Nohva Sales & AI Studio</span><span>Uso administrativo · Valores expresados en USD</span></footer></main><script>window.onload=()=>setTimeout(()=>window.print(),350)<\\/script></body></html>';
  w.document.write(page); w.document.close();
}
function filterSalesTable() {
  const query = document.getElementById('sales-search-input').value.toLowerCase();
  const filtered = getSalesInDateRange().filter(s => 
    s.client.toLowerCase().includes(query) || 
    s.product.toLowerCase().includes(query) ||
    (s.channel && s.channel.toLowerCase().includes(query)) ||
    (s.payments || []).some(p => (p.ref || '').toLowerCase().includes(query))
  );
  renderSalesTable(filtered);
}

/* ---- Modal de nueva venta (varios productos) ---- */

let saleLines = [], salePaidTouched = false, PAY_ID = null;

function newLine(name) {
  const p = products.find(x => x.name === name) || products.find(x => !saleLines.some(l => l.product === x.name)) || products[0];
  return p ? { product: p.name, qty: 1, price: round2(p.priceUSD) } : { product: '', qty: 1, price: 0 };
}

function lineHTML(l, i) {
  const cls = 'w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white';
  return `<div class="rounded-lg border border-slate-800 p-2.5 space-y-1.5">
    <div class="grid grid-cols-12 gap-2 items-end">
      <div class="col-span-12 sm:col-span-5 relative"><label class="block text-[10px] text-slate-400 mb-1">Producto</label>
        <input type="text" id="sl-q-${i}" value="${esc(l.product)}" autocomplete="off" placeholder="Escribe para buscar…" onfocus="lineOpen(${i},this)" oninput="lineDropdown(${i},this.value)" onkeydown="lineKey(event,${i})" onblur="lineClose(${i})" class="${cls}">
        <div id="sl-dd-${i}" class="hidden absolute left-0 right-0 mt-1 rounded-lg overflow-y-auto shadow-xl" style="z-index:30;max-height:15rem;background:var(--surface);border:1px solid var(--line)"></div></div>
      <div class="col-span-4 sm:col-span-2"><label class="block text-[10px] text-slate-400 mb-1">Cant.</label>
        <input type="number" min="1" value="${l.qty}" oninput="lineSet(${i},'qty',this.value)" class="${cls}"></div>
      <div class="col-span-4 sm:col-span-2"><label class="block text-[10px] text-slate-400 mb-1">Precio unit.</label>
        <input type="number" step="0.01" min="0" value="${l.price}" oninput="lineSet(${i},'price',this.value)" class="${cls}"></div>
      <div class="col-span-4 sm:col-span-3 text-right"><label class="block text-[10px] text-slate-400 mb-1">Subtotal</label>
        <p id="sl-sub-${i}" class="font-bold text-sm text-white py-2">$${(l.qty * l.price).toFixed(2)}</p></div>
    </div>
    <div class="flex justify-between items-center text-[10px]"><span id="sl-hint-${i}"></span>
      ${saleLines.length > 1 ? `<button type="button" class="text-rose-400 font-semibold" onclick="lineDel(${i})">Quitar</button>` : ''}</div>
  </div>`;
}

/* ---- Buscador de productos dentro de cada línea del pedido ---- */

const normKey = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
let LINE_HL = { list: [], pos: -1 };

function prodSearch(term) {
  const w = normKey(term).split(/\s+/).filter(Boolean);
  return products.map((p, k) => ({ p, k })).filter(({ p }) => { const hay = normKey(p.name + ' ' + p.id + ' ' + (p.category || '')); return w.every(x => hay.includes(x)); });
}

function lineDropdown(i, term) {
  const dd = q('sl-dd-' + i); if (!dd) return;
  const res = prodSearch(term), shown = res.slice(0, 40);
  LINE_HL = { list: shown.map(r => r.k), pos: shown.length ? 0 : -1 };
  const row = (r, n) => `<div class="ddi ${n === 0 ? 'on' : ''}" data-pick="1" onmousedown="event.preventDefault();pickProd(${i},${r.k})">
    <span>${esc(r.p.name)}<small>${esc(r.p.id)} · ${esc(r.p.category || '')}</small></span>
    <span class="text-right whitespace-nowrap"><b>$${(+r.p.priceUSD).toFixed(2)}</b><small style="${r.p.stock <= 0 ? 'color:var(--bad)' : ''}">${r.p.stock > 0 ? r.p.stock + ' en stock' : 'Sin stock'}</small></span></div>`;
  const note = t => `<div class="ddi" style="cursor:default"><small>${t}</small></div>`;
  dd.innerHTML = shown.length ? shown.map(row).join('') + (res.length > shown.length ? note(`Hay ${res.length - shown.length} más, sigue escribiendo…`) : '') : note('No hay productos que coincidan');
  dd.classList.remove('hidden');
}

function lineOpen(i, el) { el.select(); lineDropdown(i, ''); }

function lineKey(ev, i) {
  const n = LINE_HL.list.length;
  if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') {
    ev.preventDefault(); if (!n) return;
    LINE_HL.pos = (LINE_HL.pos + (ev.key === 'ArrowDown' ? 1 : -1) + n) % n;
    q('sl-dd-' + i).querySelectorAll('[data-pick]').forEach((el, k) => { el.classList.toggle('on', k === LINE_HL.pos); if (k === LINE_HL.pos) el.scrollIntoView({ block: 'nearest' }); });
  } else if (ev.key === 'Enter') { ev.preventDefault(); if (LINE_HL.pos >= 0) pickProd(i, LINE_HL.list[LINE_HL.pos]); }
  else if (ev.key === 'Escape') { ev.stopPropagation(); q('sl-q-' + i).blur(); }
}

function lineClose(i) {
  setTimeout(() => { const dd = q('sl-dd-' + i), inp = q('sl-q-' + i); if (dd) dd.classList.add('hidden'); if (inp && saleLines[i]) inp.value = saleLines[i].product; }, 120);
}

function pickProd(i, k) { if (products[k]) lineProd(i, products[k].name); }

function renderSaleLines() {
  document.getElementById('sale-lines').innerHTML = saleLines.map(lineHTML).join('');
  refreshLineInfo();
}

function refreshLineInfo() {
  const need = {}; saleLines.forEach(l => need[l.product] = (need[l.product] || 0) + l.qty);
  saleLines.forEach((l, i) => {
    const sub = document.getElementById('sl-sub-' + i), hint = document.getElementById('sl-hint-' + i);
    if (sub) sub.innerText = '$' + (l.qty * l.price).toFixed(2);
    const p = products.find(x => x.name === l.product);
    if (hint && p) hint.innerHTML = need[l.product] > p.stock
      ? `<span class="text-rose-400">Solo hay ${p.stock} en stock</span>` : `<span class="text-slate-500">Stock disponible: ${p.stock}</span>`;
  });
}

function lineSet(i, k, v) {
  saleLines[i][k] = k === 'qty' ? Math.max(1, parseInt(v) || 1) : Math.max(0, parseFloat(v) || 0);
  refreshLineInfo(); recalcSale();
}

function lineProd(i, name) {
  const p = products.find(x => x.name === name);
  saleLines[i].product = name; saleLines[i].price = p ? round2(p.priceUSD) : 0;
  renderSaleLines(); recalcSale();
}

function addSaleLine() { saleLines.push(newLine()); renderSaleLines(); recalcSale(); }

function lineDel(i) { saleLines.splice(i, 1); renderSaleLines(); recalcSale(); }

function saleSubtotal() { return round2(saleLines.reduce((a, l) => a + l.qty * l.price, 0)); }
function saleDiscount() {
  const subtotal=saleSubtotal(), type=q('sale-discount-type')?.value||'none', value=Math.max(0,parseFloat(q('sale-discount-value')?.value)||0);
  return round2(Math.min(subtotal,type==='percent'?subtotal*value/100:type==='amount'?value:0));
}
function saleDelivery() { return round2(Math.max(0,parseFloat(q('sale-delivery-value')?.value)||0)); }
function saleTotal() { return round2(saleSubtotal()-saleDiscount()+saleDelivery()); }
function toggleSaleDelivery(open) { const panel=q('sale-delivery-panel'),trigger=q('sale-delivery-open'); if(!panel||!trigger)return; panel.classList.toggle('hidden',!open); trigger.classList.toggle('hidden',!!open); if(open)recalcSale(); }
function closeSaleDelivery() { if(q('sale-delivery-value'))q('sale-delivery-value').value='0'; toggleSaleDelivery(false); recalcSale(); }
function toggleSaleDiscount(open) { const panel=q('sale-discount-panel'), trigger=q('sale-discount-open'); if(!panel||!trigger)return; panel.classList.toggle('hidden',!open); trigger.classList.toggle('hidden',!!open); if(open)recalcSale(); }
function closeSaleDiscount() { if(q('sale-discount-type'))q('sale-discount-type').value='percent'; if(q('sale-discount-value'))q('sale-discount-value').value='0'; toggleSaleDiscount(false); recalcSale(); }

function recalcSale() {
  const subtotal=saleSubtotal(), discount=saleDiscount(), delivery=saleDelivery(), total=saleTotal(), pi=document.getElementById('sale-paid');
  if(q('sale-subtotal')) q('sale-subtotal').innerText=money(subtotal);
  if(q('sale-discount-amount')) q('sale-discount-amount').innerText='-'+money(discount);
  document.getElementById('sale-total-usd').innerText = '$' + total.toFixed(2);
  document.getElementById('sale-total-bs').innerText = (total * bcvRate).toFixed(2) + ' Bs';
  if (!salePaidTouched) pi.value = total.toFixed(2);
  const paid = Math.min(Math.max(parseFloat(pi.value) || 0, 0), total), bal = round2(total - paid);
  const line = document.getElementById('sale-balance-line');
  line.innerText = bal > 0.004 ? `Saldo pendiente: $${bal.toFixed(2)}` : 'Pago completo ✓';
  line.className = 'text-xs font-semibold ' + (bal > 0.004 ? 'text-amber-300' : 'text-emerald-400');
  document.getElementById('sale-due-box').classList.toggle('hidden', bal <= 0.004);
  dueChanged('sale');
  payExtra('sale', 'usd');
}

const autoCalculateSaleAmount = recalcSale, recalcBsSale = recalcSale;

function salePaidAll() { salePaidTouched = false; recalcSale(); }

function salePaidNone() { salePaidTouched = true; document.getElementById('sale-paid').value = '0'; recalcSale(); }

function dueChanged(p) {
  const c = document.getElementById(p + '-due-choice').value, d = document.getElementById(p + '-due-date');
  d.classList.toggle('hidden', c !== 'custom');
  document.getElementById(p + '-due-show').innerText = c === 'custom' ? '' : 'Vence el ' + fmtD(dueFrom(c));
}

function openNewSaleModal() {
  document.getElementById('sale-client-name').value = ''; if(q('sale-client-phone'))q('sale-client-phone').value='';
  saleLines = [newLine()]; salePaidTouched = false;
  if(q('sale-discount-type')) q('sale-discount-type').value='percent'; if(q('sale-discount-value')) q('sale-discount-value').value='0'; toggleSaleDiscount(false); if(q('sale-delivery-value'))q('sale-delivery-value').value='0';toggleSaleDelivery(false);
  document.getElementById('sale-due-choice').value = 'q1';
  document.getElementById('sale-due-date').value = '';
  renderSaleLines(); recalcSale();
  q('sale-ref').value = ''; q('sale-rate').value = ''; q('sale-bs').value = '';
  payExtra('sale', 'method');
  document.getElementById('modal-new-sale').classList.remove('hidden');
  document.getElementById('modal-new-sale').classList.add('flex');
}

function closeNewSaleModal() {
  document.getElementById('modal-new-sale').classList.add('hidden');
  document.getElementById('modal-new-sale').classList.remove('flex');
}

async function handleNewSaleSubmit(e) {
  e.preventDefault();
  const selected = saleLines.filter(line => line.product && line.qty > 0);
  if (!selected.length) return uiAlert('Agrega al menos un producto al pedido.', 'warning');
  const subtotal = round2(selected.reduce((sum,line)=>sum+line.qty*line.price,0));
  const discount = saleDiscount(), delivery = saleDelivery();
  const total = round2(subtotal-discount+delivery);
  if (discount < 0 || discount > subtotal || delivery < 0) return uiAlert('Revisa el descuento y el delivery.', 'warning');
  const rawPaid = Math.max(parseFloat(q('sale-paid').value)||0,0);
  const paid = round2(Math.min(rawPaid,total));
  const balance = round2(total-paid);
  let dueDate = '';
  if (balance > 0.004) {
    const choice=q('sale-due-choice').value;
    dueDate=dueFrom(choice,q('sale-due-date').value);
    if(!dueDate)return uiAlert('Elige la fecha en que pagará el saldo pendiente.','warning');
  }
  if(paid>0 && !(await validatePayExtra('sale')))return;
  const method=paid>0?q('sale-pay-method').value:'';
  const extra=paid>0?readPayExtra('sale',paid,rawPaid>total+0.004):{};
  const payload={
    clientName:q('sale-client-name').value.trim(),
    clientPhone:q('sale-client-phone')?.value.trim()||'',
    channel:q('sale-channel').value,
    dueDate:balance>0.004?dueDate:null,
    items:selected.map(line=>{
      const product=products.find(item=>item.name===line.product);
      return {productId:product?.id,productName:line.product,quantity:line.qty,unitPriceUsd:round2(line.price)};
    }),
    discountUsd:discount,deliveryUsd:delivery,
    initialPayment:paid>0?{amountUsd:paid,method,amountBs:extra.bs||null,exchangeRate:extra.rate||null,reference:extra.ref||null}:null
  };
  if(payload.items.some(item=>!item.productId))return uiAlert('Uno de los productos no está vinculado al inventario central. Actualiza la página e inténtalo de nuevo.','warning');
  try {
    const createdSaleId=await window.NohvaData.createSaleWithStock(payload);
    const fresh=await window.NohvaData.loadPlatformData();
    products=fresh.products;sales=fresh.sales;
    const sale=sales.find(item=>item.dbId===createdSaleId)||sales[0];
    closeNewSaleModal();populateProductSelects();refreshAll();renderInventoryTable();renderSalesTable();
    const msg=[`${sale.id} · ${sale.client}`,...(discount>0?[`Subtotal ${subtotal.toFixed(2)} · Descuento ${discount.toFixed(2)}`]:[]),...(delivery>0?[`Delivery ${delivery.toFixed(2)}`]:[]),`Total ${sale.amountUSD.toFixed(2)}`];
    if(sale.balance>0.004)msg.push(`Saldo pendiente $${sale.balance.toFixed(2)} · vence ${fmtD(dueDate)}`);
    const action=await uiDialog({type:'success',title:'¡Venta realizada con éxito!',msg:msg.join('\n'),cancelValue:'ok',buttons:[{text:'Imprimir factura',value:'print'},{text:'Listo',value:'ok',primary:true}]});
    if(action==='print')printInvoice(sale.id);
  } catch(error) {
    uiAlert('No se pudo registrar la venta: '+error.message,'warning');
  }
}

/* Copiar datos de cobro: usa el total completo de la venta, sin descontar abonos previos. */
function copySalePaymentRequest(){if(typeof copyPaymentText!=='function')return uiAlert('La función de cuentas bancarias aún no está disponible.','warning');copyPaymentText(saleTotal(),'');}
function copyDebtPaymentRequest(){const s=sales.find(x=>x.id===PAY_ID);if(s&&typeof copyPaymentText==='function')copyPaymentText(s.balance,'Saldo pendiente');}
function copyCustomerDebtPaymentRequest(usd){if(typeof copyPaymentText==='function')copyPaymentText(usd,'Saldo pendiente');}

/* ---- Abonos a saldo pendiente ---- */

function openPay(id) {
  const s = sales.find(x => x.id === id); if (!s) return;
  PAY_ID = id;
  document.getElementById('pay-info').innerHTML = `<b>${esc(s.client)}</b> · ${s.id}<br>Total $${s.amountUSD.toFixed(2)} · Cobrado $${s.paid.toFixed(2)} · <b>Saldo $${s.balance.toFixed(2)}</b>${s.dueDate ? '<br>Fecha prevista: ' + fmtD(s.dueDate) : ''}`;
  document.getElementById('pay-amt').value = s.balance.toFixed(2);
  q('pay-ref').value = ''; q('pay-rate').value = bcvRate.toFixed(4);
  document.getElementById('pay-due-choice').value = s.dueDate ? 'custom' : 'q1';
  document.getElementById('pay-due-date').value = s.dueDate || '';
  payChanged();
  document.getElementById('modal-pay').classList.remove('hidden');
  document.getElementById('modal-pay').classList.add('flex');
}

function closePay() { document.getElementById('modal-pay').classList.add('hidden'); document.getElementById('modal-pay').classList.remove('flex'); }

function payAll() { const s = sales.find(x => x.id === PAY_ID); if (s) { document.getElementById('pay-amt').value = s.balance.toFixed(2); payChanged(); } }

function payChanged() {
  const s = sales.find(x => x.id === PAY_ID); if (!s) return;
  const a = Math.min(Math.max(parseFloat(document.getElementById('pay-amt').value) || 0, 0), s.balance), rest = round2(s.balance - a);
  const el = document.getElementById('pay-rest');
  el.innerText = rest > 0.004 ? `Quedará pendiente $${rest.toFixed(2)}` : 'Con este abono la venta queda saldada ✓';
  el.className = 'text-xs font-semibold ' + (rest > 0.004 ? 'text-amber-300' : 'text-emerald-400');
  document.getElementById('pay-due-box').classList.toggle('hidden', rest <= 0.004);
  dueChanged('pay');
  payExtra('pay', 'usd');
}

async function submitPay(e) {
  e.preventDefault();
  const s=sales.find(x=>x.id===PAY_ID);if(!s)return;
  const raw=parseFloat(q('pay-amt').value)||0;
  const amount=round2(Math.min(raw,s.balance));
  if(amount<=0)return uiAlert('Escribe un monto mayor a 0.','warning');
  const rest=round2(s.balance-amount),method=q('pay-method').value;
  if(!(await validatePayExtra('pay')))return;
  let due=s.dueDate;
  if(rest>0.004){
    due=dueFrom(q('pay-due-choice').value,q('pay-due-date').value);
    if(!due)return uiAlert('Elige la fecha en que pagará el resto.','warning');
  }
  const extra=readPayExtra('pay',amount,raw>s.balance+0.004);
  try{
    await window.NohvaData.addPayment({
      saleId:s.dbId,amountUsd:amount,method,
      amountBs:extra.bs||null,exchangeRate:extra.rate||null,reference:extra.ref||null
    });
    const fresh=await window.NohvaData.loadPlatformData();
    products=fresh.products;sales=fresh.sales;
    const updated=sales.find(item=>item.dbId===s.dbId);
    closePay();refreshAll();renderSalesTable();renderInventoryTable();
    const settled=updated.balance<=0.004;
    const action=await uiDialog({type:'success',title:settled?'¡Venta saldada!':'¡Abono registrado!',cancelValue:'ok',
      msg:`${updated.client} · ${updated.id}\nAbono de $${amount.toFixed(2)}\n`+(settled?'La venta quedó pagada por completo.':`Saldo pendiente $${updated.balance.toFixed(2)}`),
      buttons:[{text:'Imprimir factura',value:'print'},{text:'Listo',value:'ok',primary:true}]});
    if(action==='print')printInvoice(updated.id);
  }catch(error){uiAlert('No se pudo registrar el abono: '+error.message,'warning');}
}

/* ---- Pago en Bs: tasa del día, monto en Bs y referencia (nueva venta y abonos) ---- */

const BS_METHODS = ['Pago Móvil', 'Efectivo Bs'];
const isBsMethod = m => BS_METHODS.includes(m);
const PX = { sale: { m: 'sale-pay-method', usd: 'sale-paid' }, pay: { m: 'pay-method', usd: 'pay-amt' } };
let bsEditing = false;

// p = 'sale' (nueva venta) o 'pay' (abono). src = qué campo cambió: method | rate | bs | usd
function payExtra(p, src) {
  const f = PX[p], method = q(f.m).value, bsOn = isBsMethod(method);
  const usdEl = q(f.usd), rateEl = q(p + '-rate'), bsEl = q(p + '-bs');
  q(p + '-bs-box').classList.toggle('hidden', !bsOn);
  if (p === 'sale') q('sale-pay-extra').classList.toggle('hidden', !(parseFloat(usdEl.value) > 0));
  if (!bsOn) return;
  if (src === 'method' && !(parseFloat(rateEl.value) > 0)) rateEl.value = bcvRate.toFixed(4);
  const rate = parseFloat(rateEl.value) || 0;
  if (src === 'bs') {
    // Escribió los Bs que recibió: los USD que cubre = Bs / tasa del día
    if (rate > 0) {
      bsEditing = true;
      usdEl.value = round2((parseFloat(bsEl.value) || 0) / rate).toFixed(2);
      if (p === 'sale') { salePaidTouched = true; recalcSale(); } else payChanged();
      bsEditing = false;
    }
  } else if (!bsEditing) {
    // La deuda está en USD: al cambiar monto o tasa se recalculan los Bs
    bsEl.value = rate > 0 ? round2((parseFloat(usdEl.value) || 0) * rate).toFixed(2) : '';
  }
  const hint = q(p + '-bs-hint');
  if (p === 'pay') {
    const s = sales.find(x => x.id === PAY_ID);
    hint.innerText = s && rate > 0 ? `Saldo pendiente: $${s.balance.toFixed(2)} ≈ ${fmtBs(s.balance * rate)} Bs a esta tasa.` : '';
  } else hint.innerText = '';
}

// Lee tasa, Bs y referencia del formulario y arma lo que se guarda junto al pago
function readPayExtra(p, usd, clamped) {
  const method = q(PX[p].m).value, o = {}, ref = q(p + '-ref').value.trim();
  if (ref) o.ref = ref;
  if (isBsMethod(method)) {
    const rate = Math.round((parseFloat(q(p + '-rate').value) || 0) * 10000) / 10000;
    if (rate > 0) {
      let bs = parseFloat(q(p + '-bs').value) || 0;
      if (clamped || bs <= 0) bs = usd * rate;
      o.rate = rate; o.bs = round2(bs);
    }
  }
  return o;
}

function refDup(ref) {
  if (!ref) return null;
  const r = ref.toLowerCase();
  return sales.find(s => (s.payments || []).some(p => (p.ref || '').toLowerCase() === r)) || null;
}

async function validatePayExtra(p) {
  const method = q(PX[p].m).value;
  if (isBsMethod(method) && !(parseFloat(q(p + '-rate').value) > 0)) { uiAlert('Escribe la tasa del día (Bs por USD) a la que pagó.', 'warning'); return false; }
  const ref = q(p + '-ref').value.trim(), dup = refDup(ref);
  if (dup && !(await uiConfirm(`La referencia ${ref} ya está registrada en la venta ${dup.id} (${dup.client}).\n¿Guardarla de todas formas?`, { title: 'Referencia repetida', ok: 'Guardar igual' }))) return false;
  return true;
}

/* ---- Historial de pagos de una venta ---- */

let HIST_ID = null;

function openHist(id) {
  HIST_ID = id; renderHist();
  q('modal-hist').classList.remove('hidden'); q('modal-hist').classList.add('flex');
}

function closeHist() { q('modal-hist').classList.add('hidden'); q('modal-hist').classList.remove('flex'); HIST_ID = null; }

function renderHist() {
  const s = sales.find(x => x.id === HIST_ID); if (!s) return closeHist();
  normalizeSale(s);
  const pend = s.balance > 0.004, over = isOverdue(s);
  const card = (t, v, cls) => `<div class="bg-slate-950 border border-slate-800 rounded-xl p-3"><p class="text-[11px] text-slate-400">${t}</p><p class="text-lg font-bold ${cls}">${v}</p></div>`;
  const sumPay = round2(s.payments.reduce((a, p) => a + (+p.amt || 0), 0));
  const noDetail = round2(s.paid - sumPay);
  const bsPays = s.payments.filter(p => p.bs > 0 && p.rate > 0);
  const bsTot = round2(bsPays.reduce((a, p) => a + p.bs, 0)), usdBs = round2(bsPays.reduce((a, p) => a + p.amt, 0));

  const rows = s.payments.map((p, i) => `<tr>
    <td>${i + 1}</td>
    <td class="whitespace-nowrap">${fmtD(p.date)}${p.time ? ' · ' + esc(p.time) : ''}</td>
    <td>${esc(p.method)}</td>
    <td class="font-semibold whitespace-nowrap">$${(+p.amt).toFixed(2)}</td>
    <td>${p.rate ? fmtRate(p.rate) : '—'}</td>
    <td class="whitespace-nowrap">${p.bs ? fmtBs(p.bs) + ' Bs' : '—'}</td>
    <td class="font-mono">${p.ref ? esc(p.ref) : '—'}</td>
    <td class="whitespace-nowrap"><button class="btn2" title="Editar referencia" onclick="editPayRef('${s.id}',${i})">Ref.</button> <button class="btn2" title="Eliminar este pago" style="color:var(--bad)" onclick="delPay('${s.id}',${i})">Quitar</button></td>
  </tr>`).join('');

  const foot = bsPays.length ? `<p class="text-[11px] text-slate-400">Recibido en bolívares: <b class="text-slate-200">${fmtBs(bsTot)} Bs</b> por $${usdBs.toFixed(2)} · tasa promedio <b class="text-slate-200">${fmtRate(bsTot / usdBs)}</b></p>` : '';
  const legacy = noDetail > 0.004 ? `<p class="text-[11px] text-amber-300">Hay $${noDetail.toFixed(2)} cobrados sin detalle (ventas registradas antes del historial o editadas a mano).</p>` : '';

  q('hist-body').innerHTML = `
    <div class="text-xs text-slate-300 leading-relaxed">
      <b class="text-white">${esc(s.client)}</b> · <span class="font-mono text-indigo-400">${s.id}</span> · ${esc(s.date)}<br>
      ${s.items.map(i => `${i.qty}× ${esc(i.product)} ($${(i.qty * i.price).toFixed(2)})`).join(' · ')}
    </div>
    <div class="grid grid-cols-3 gap-3">
      ${card('Total', '$' + s.amountUSD.toFixed(2), 'text-white')}
      ${card('Cobrado', '$' + s.paid.toFixed(2), 'text-emerald-400')}
      ${card(pend ? 'Saldo pendiente' : 'Saldo', pend ? '$' + s.balance.toFixed(2) : 'Saldada ✓', pend ? (over ? 'text-rose-400' : 'text-amber-300') : 'text-emerald-400')}
    </div>
    ${pend ? `<p class="text-xs ${over ? 'text-rose-400' : 'text-amber-300'}">Hoy el saldo equivale a ${fmtBs(s.balance * bcvRate)} Bs (tasa ${fmtRate(bcvRate)}) · ${s.dueDate ? (over ? 'venció ' : 'vence ') + fmtD(s.dueDate) : 'sin fecha de pago'}</p>` : ''}
    <div class="card p-0 overflow-x-auto">
      ${s.payments.length ? `<table class="tbl"><thead><tr><th>#</th><th>Fecha</th><th>Método</th><th>Monto USD</th><th>Tasa</th><th>Monto Bs</th><th>Referencia</th><th></th></tr></thead><tbody>${rows}</tbody></table>`
        : '<p class="text-xs text-slate-400 p-4">Esta venta no tiene pagos detallados todavía.</p>'}
    </div>
    ${foot}${legacy}
    <div class="pt-2 flex justify-end gap-2 border-t border-slate-800">
      ${pend ? `<button type="button" class="btn" onclick="closeHist();openPay('${s.id}')">Registrar abono</button>` : ''}
      <button type="button" class="btn2" onclick="printInvoice('${s.id}')"><i class="fa-solid fa-print mr-1"></i>Imprimir factura</button>
      <button type="button" class="btn2" onclick="closeHist()">Cerrar</button>
    </div>`;
}

async function editPayRef(id, i) {
  const s = sales.find(x => x.id === id), p = s && s.payments[i]; if (!p) return;
  const v = await uiPrompt('Escribe la referencia del pago. Déjala vacía para quitarla.', p.ref || '', { title: 'Referencia del pago', ok: 'Guardar' }); if (v === null) return;
  const ref = v.trim();
  if (ref) p.ref = ref; else delete p.ref;
  save(); renderHist(); renderSalesTable();
}

async function delPay(id, i) {
  const s = sales.find(x => x.id === id), p = s && s.payments[i]; if (!p) return;
  if (!(await uiConfirm(`Se quitará el pago de $${(+p.amt).toFixed(2)}${p.ref ? ' (ref ' + p.ref + ')' : ''}.\nLa venta volverá a tener ese saldo pendiente.`, { title: '¿Quitar este pago?', ok: 'Sí, quitar', danger: true }))) return;
  s.paid = round2(s.paid - (+p.amt || 0));
  s.payments.splice(i, 1);
  normalizeSale(s);
  if (s.balance > 0.004 && !s.dueDate) { s.dueDate = dueFrom('q1'); s.dueLabel = DUE_LABELS.q1; }
  save(); refreshAll(); renderHist();
}

/* ---- Editar, borrar y venta desde el Inbox ---- */

/* ---- Editar venta (ventana propia) ---- */

let EDIT_SALE_ID = null, editLines = [];
const CHANNELS = [['Instagram', 'Instagram Direct'], ['FB Marketplace', 'Facebook Marketplace'], ['WhatsApp', 'WhatsApp Business'], ['TikTok', 'TikTok Direct'], ['Tienda Directa', 'Tienda Directa']];
const PAY_METHODS = [['Pago Móvil', 'Pago Móvil (Bs)'], ['Divisas $', 'Efectivo Divisas ($ USD)'], ['USDT', 'USDT Binance Pay'], ['Zinli/Zelle', 'Zinli / Zelle'], ['Efectivo Bs', 'Efectivo Bolívares (Bs)']];

function fillSelect(id, list, current) {
  const all = list.some(x => x[0] === current) || !current ? list : [...list, [current, current]];
  q(id).innerHTML = all.map(([v, t]) => `<option value="${esc(v)}">${esc(t)}</option>`).join('');
  q(id).value = current || all[0][0];
}

function editSale(id) { openEditSale(id); }

function openEditSale(id) {
  const s = sales.find(x => x.id === id); if (!s) return;
  normalizeSale(s);
  EDIT_SALE_ID = id;
  editLines = s.items.map(i => ({ product: i.product, productId: i.productId || null, qty: i.qty, price: i.price, oldQty: i.qty }));
  q('edit-info').innerHTML = `<span class="font-mono text-indigo-400">${esc(s.id)}</span> · ${esc(s.date)} · Ya cobrado: <b class="text-white">$${s.paid.toFixed(2)}</b>`;
  q('edit-client').value = s.client;
  q('edit-phone').value = s.phone || '';
  q('edit-delivery').value = (+s.deliveryUSD||0).toFixed(2);
  q('edit-registered-by').textContent = 'Registrada por: ' + (s.registeredBy || 'No disponible (venta anterior)');
  fillSelect('edit-channel', CHANNELS, s.channel || 'Instagram');
  fillSelect('edit-method', PAY_METHODS, s.method);
  q('edit-due').value = s.dueDate || '';
  renderEditLines();
  q('modal-edit-sale').classList.remove('hidden'); q('modal-edit-sale').classList.add('flex');
}

function closeEditSale() { q('modal-edit-sale').classList.add('hidden'); q('modal-edit-sale').classList.remove('flex'); EDIT_SALE_ID = null; }

function renderEditLines() {
  const cls = 'w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white';
  q('edit-lines').innerHTML = editLines.map((l, i) => `<div class="rounded-lg border border-slate-800 p-2.5">
    <p class="text-xs font-semibold text-white mb-1.5">${esc(l.product)}</p>
    <div class="grid grid-cols-12 gap-2 items-end">
      <div class="col-span-4"><label class="block text-[10px] text-slate-400 mb-1">Cant.</label><input type="number" min="1" value="${l.qty}" oninput="editSet(${i},'qty',this.value)" class="${cls}"></div>
      <div class="col-span-4"><label class="block text-[10px] text-slate-400 mb-1">Precio unit. ($)</label><input type="number" step="0.01" min="0" value="${l.price}" oninput="editSet(${i},'price',this.value)" class="${cls}"></div>
      <div class="col-span-4 text-right"><label class="block text-[10px] text-slate-400 mb-1">Subtotal</label><p id="ed-sub-${i}" class="font-bold text-sm text-white py-2">$${(l.qty * l.price).toFixed(2)}</p></div>
    </div></div>`).join('');
  editRecalc();
}

function editSet(i, k, v) {
  editLines[i][k] = k === 'qty' ? Math.max(1, parseInt(v) || 1) : Math.max(0, parseFloat(v) || 0);
  editRecalc();
}

function editRecalc() {
  const s = sales.find(x => x.id === EDIT_SALE_ID); if (!s) return;
  const subtotal = round2(editLines.reduce((a, l) => a + l.qty * l.price, 0));
  const total = round2(subtotal - (Number(s.discountUSD) || 0) + Math.max(0,parseFloat(q('edit-delivery')?.value)||0));
  const bal = round2(total - s.paid);
  editLines.forEach((l, i) => { const e = q('ed-sub-' + i); if (e) e.innerText = '$' + (l.qty * l.price).toFixed(2); });
  q('edit-total').innerText = '$' + total.toFixed(2);
  const line = q('edit-bal');
  line.innerText = bal < -0.004 ? `El total no puede ser menor a lo ya cobrado ($${s.paid.toFixed(2)})` : bal > 0.004 ? `Saldo pendiente: $${bal.toFixed(2)}` : 'Pago completo ✓';
  line.className = 'text-xs font-semibold text-right ' + (bal < -0.004 ? 'text-rose-400' : bal > 0.004 ? 'text-amber-300' : 'text-emerald-400');
  q('edit-due-box').classList.toggle('hidden', bal <= 0.004);
  if (bal > 0.004 && !q('edit-due').value) q('edit-due').value = dueFrom('q1');
}

async function submitEditSale(e) {
  e.preventDefault();
  const sale = sales.find(x => x.id === EDIT_SALE_ID);
  if (!sale || !sale.dbId) return uiAlert('No se encontró el registro de venta en Supabase. Actualiza la página e inténtalo nuevamente.', 'warning');
  const clientName = q('edit-client').value.trim();
  const deliveryUsd = Number(q('edit-delivery').value || 0);
  const dueDate = q('edit-due').value || null;
  if (!clientName) return uiAlert('Escribe el nombre del cliente.', 'warning');
  if (!Number.isFinite(deliveryUsd) || deliveryUsd < 0) return uiAlert('El delivery debe ser un monto válido.', 'warning');
  if (!editLines.length || editLines.some(line => !Number.isInteger(Number(line.qty)) || Number(line.qty) < 1 || !Number.isFinite(Number(line.price)) || Number(line.price) < 0)) {
    return uiAlert('Revisa las cantidades y precios de los productos.', 'warning');
  }
  const subtotal = round2(editLines.reduce((sum, line) => sum + Number(line.qty) * Number(line.price), 0));
  const total = round2(subtotal - (Number(sale.discountUSD) || 0) + deliveryUsd);
  if (total < sale.paid - 0.004) return uiAlert('El total no puede ser menor a lo que ya se ha cobrado.', 'warning');
  const saveButton = e.submitter || q('modal-edit-sale').querySelector('button[type="submit"]');
  if (saveButton) { saveButton.disabled = true; saveButton.textContent = 'Guardando…'; }
  try {
    await window.NohvaData.updateSale({
      saleId: sale.dbId,
      clientName,
      clientPhone: q('edit-phone').value.trim(),
      channel: q('edit-channel').value,
      dueDate: total - sale.paid > 0.004 ? dueDate : null,
      discountUsd: Number(sale.discountUSD) || 0,
      deliveryUsd,
      items: editLines.map(line => ({
        productId: line.productId,
        productName: line.product,
        quantity: Number(line.qty),
        unitPriceUsd: Number(line.price)
      }))
    });
    const fresh = await window.NohvaData.loadPlatformData();
    products = fresh.products;
    sales = fresh.sales;
    closeEditSale();
    renderInventoryTable();
    refreshAll();
    renderSalesTable();
    uiAlert('La venta y el inventario se actualizaron correctamente.', 'success');
  } catch (error) {
    uiAlert('No se pudo guardar la edición: ' + (error.message || 'Error desconocido'), 'warning');
  } finally {
    if (saveButton) { saveButton.disabled = false; saveButton.textContent = 'Guardar cambios'; }
  }
}

async function delSale(id) {
  const sale=sales.find(item=>item.id===id);if(!sale)return;
  if(!(await uiConfirm(`Se eliminará la venta ${sale.id} de ${sale.client} ($${sale.amountUSD.toFixed(2)}).\nEl stock se devolverá al inventario.`,{title:'¿Borrar esta venta?',ok:'Sí, borrar',danger:true})))return;
  try{
    await window.NohvaData.deleteSale(sale.dbId);
    const fresh=await window.NohvaData.loadPlatformData();
    products=fresh.products;sales=fresh.sales;
    renderInventoryTable();refreshAll();renderSalesTable();
  }catch(error){uiAlert('No se pudo eliminar la venta: '+error.message,'warning');}
}

/* ---- Clientes que deben ---- */

let salesView = 'all';

function setSalesView(v) { salesView = v; renderDebtors(); }

function renderDebtors() {
  const box = q('sales-debtors'); if (!box) return;
  // Agrupar por cliente las ventas con saldo pendiente
  const groups = {};
  sales.forEach(s => {
    normalizeSale(s);
    if (s.balance <= 0.004) return;
    const key = normKey(s.client), g = groups[key] = groups[key] || { name: s.client.trim(), list: [], total: 0, over: 0, overAmt: 0 };
    g.list.push(s); g.total = round2(g.total + s.balance);
    if (isOverdue(s)) { g.over++; g.overAmt = round2(g.overAmt + s.balance); }
  });
  const all = Object.values(groups);
  q('sales-debt-n').innerText = all.length;
  q('sales-view-all').classList.toggle('on', salesView === 'all');
  q('sales-view-debt').classList.toggle('on', salesView === 'debt');
  q('sales-table-wrap').classList.toggle('hidden', salesView === 'debt');
  box.classList.toggle('hidden', salesView !== 'debt');
  if (salesView !== 'debt') return;

  const term = normKey((q('sales-search-input') || {}).value);
  const rows = all.filter(g => !term || normKey(g.name + ' ' + g.list.map(s => s.product).join(' ')).includes(term))
    .sort((a, b) => (b.over > 0) - (a.over > 0) || b.total - a.total);

  const tot = all.reduce((a, g) => a + g.total, 0), ovAmt = all.reduce((a, g) => a + g.overAmt, 0), nOver = all.filter(g => g.over).length;
  const card = (t, v, sub, cls) => `<div class="bg-slate-900/80 border border-slate-800 rounded-xl p-3"><p class="text-[11px] text-slate-400">${t}</p><p class="text-lg font-bold ${cls}">${v}</p><p class="text-[10px] text-slate-500">${sub}</p></div>`;
  const head = `<div class="grid grid-cols-1 sm:grid-cols-3 gap-3">`
    + card('Clientes que deben', all.length, all.length ? 'Con al menos una venta con saldo' : 'Nadie te debe nada', 'text-white')
    + card('Total por cobrar', '$' + tot.toFixed(2), `≈ ${fmtBs(tot * bcvRate)} Bs a tasa ${fmtRate(bcvRate)}`, tot > 0 ? 'text-amber-300' : 'text-slate-200')
    + card('Vencido', '$' + ovAmt.toFixed(2), nOver ? `${nOver} cliente${nOver > 1 ? 's' : ''} con pagos vencidos` : 'Sin pagos vencidos', ovAmt > 0 ? 'text-rose-400' : 'text-slate-200') + '</div>';

  const ib = (cls, title, icon, fn) => `<button class="ib ${cls}" title="${title}" aria-label="${title}" onclick="${fn}"><i class="fa-solid ${icon}"></i></button>`;
  const body = rows.map(g => `<div class="bg-slate-900/80 border border-slate-800 rounded-xl p-4 space-y-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div><p class="font-semibold text-white">${esc(g.name)}</p>
        <p class="text-[11px] text-slate-400">${g.list.length} venta${g.list.length > 1 ? 's' : ''} con saldo${g.over ? ` · <span class="text-rose-400 font-semibold">${g.over} vencida${g.over > 1 ? 's' : ''}</span>` : ''}</p></div>
      <div class="text-right"><p class="text-lg font-bold ${g.over ? 'text-rose-400' : 'text-amber-300'}">$${g.total.toFixed(2)}</p><p class="text-[10px] text-slate-500">≈ ${fmtBs(g.total * bcvRate)} Bs hoy</p></div><button type="button" class="btn2 mt-1" onclick="copyCustomerDebtPaymentRequest(${g.total})"><i class="fa-brands fa-whatsapp mr-1"></i>Copiar saldo</button>
    </div>
    <div class="divide-y divide-slate-800/60">${g.list.map(s => {
      const ov = isOverdue(s);
      return `<div class="flex flex-wrap items-center justify-between gap-2 py-2 text-xs">
        <div class="min-w-0"><span class="font-mono text-[11px] text-indigo-400">${esc(s.id)}</span> <span class="text-slate-400">${esc(s.product)}</span>
          <p class="text-[10px] font-semibold ${ov ? 'text-rose-400' : 'text-amber-300'}">Debe $${s.balance.toFixed(2)} de $${s.amountUSD.toFixed(2)} · ${s.dueDate ? (ov ? 'venció ' : 'vence ') + fmtD(s.dueDate) : 'sin fecha'}</p></div>
        <div class="flex items-center gap-1 whitespace-nowrap">${ib('ib-pay', 'Registrar abono', 'fa-hand-holding-dollar', `openPay('${s.id}')`)}${ib('', 'Historial de pagos', 'fa-clock-rotate-left', `openHist('${s.id}')`)}${ib('', 'Imprimir factura', 'fa-print', `printInvoice('${s.id}')`)}</div>
      </div>`;
    }).join('')}</div></div>`).join('');

  box.innerHTML = head + (body || `<div class="bg-slate-900/80 border border-slate-800 rounded-xl p-6 text-center text-xs text-slate-400">${all.length ? 'Ningún cliente con deuda coincide con la búsqueda.' : 'Nadie te debe nada por ahora.'}</div>`);
}

function saleFromInbox(){openNewSaleModal();q('sale-client-name').value=q('in-name').value;saleLines=[newLine(q('in-prod').value)];renderSaleLines();recalcSale();}
