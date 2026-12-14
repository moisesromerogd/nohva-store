function renderDashboardKpis() {
  const el = document.getElementById('dashboard-kpis');
  if (!el) return;
  const revenue = sales.reduce((a, s) => a + (+s.amountUSD || 0), 0);
  const costs = sales.reduce((a, s) => a + itemsOf(s).reduce((b, i) => b + (prod(i.product).costUSD || 0) * i.qty, 0), 0);
  const expensesTotal = expenses.reduce((a, e) => a + (+e.amt || 0), 0);
  const profit = revenue - costs - expensesTotal;
  const pending = sales.reduce((a, s) => a + (+s.balance || 0), 0);
  const units = products.reduce((a, p) => a + (+p.stock || 0), 0);
  const card = (label, value, note, color) => `<div class="bg-slate-900/80 border border-slate-800 p-4 rounded-xl shadow-lg"><p class="text-xs font-medium text-slate-400">${label}</p><p class="text-2xl font-bold mt-2 ${color}">${value}</p><p class="text-[11px] text-slate-500 mt-1">${note}</p></div>`;
  el.innerHTML =
    card('Ventas registradas', money(revenue), `${sales.length} operaciones · ${(revenue * bcvRate).toLocaleString('es-VE',{maximumFractionDigits:2})} Bs`, 'text-white') +
    card('Gastos del negocio', money(expensesTotal), 'Gastos registrados', 'text-amber-300') +
    card('Ganancia neta estimada', money(profit), 'Ventas − costo de mercancía − gastos', profit >= 0 ? 'text-emerald-400' : 'text-rose-400') +
    card('Por cobrar', money(pending), 'Saldos pendientes de clientes', pending > 0 ? 'text-amber-300' : 'text-white') +
    card('Unidades disponibles', units.toLocaleString('es-VE'), `${products.length} productos en inventario`, 'text-cyan-300');
}

/* ============================================================
   DASHBOARD: indicadores, resumen, alerta de stock y refresco general
   ============================================================ */


function updateKpis() {
  const totalUSD = sales.reduce((acc, s) => acc + (+s.amountUSD || 0), 0);
  const totalBs = totalUSD * bcvRate;
  const usd = document.getElementById('kpi-usd');
  const bs = document.getElementById('kpi-bs');
  const orders = document.getElementById('kpi-orders');
  const badge = document.getElementById('sales-count-badge');
  if (usd) usd.innerText = money(totalUSD);
  if (bs) bs.innerText = totalBs.toLocaleString('es-VE',{maximumFractionDigits:2}) + ' Bs';
  if (orders) orders.innerText = sales.length + ' Pedidos';
  if (badge) badge.innerText = sales.length;
}

function renderDashboardSummaryBlocks() {
  renderDashboardKpis();
  // Recent Sales Block
  const recentSalesContainer = document.getElementById('dash-recent-sales');
  if (!recentSalesContainer) return;\n  recentSalesContainer.innerHTML = '';
  sales.slice(0, 3).forEach(s => {
    recentSalesContainer.innerHTML += `
      <div class="flex items-center justify-between p-3 rounded-xl bg-slate-950/60 border border-slate-800">
        <div class="flex items-center space-x-3">
          <div class="w-8 h-8 rounded-full bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs">
            ${s.client.charAt(0)}
          </div>
          <div>
            <p class="text-xs font-semibold text-slate-200">${s.client}</p>
            <p class="text-[10px] text-slate-400">${s.product} (${s.channel || 'Instagram'})</p>
          </div>
        </div>
        <div class="text-right">
          <p class="text-xs font-bold text-white">$${s.amountUSD.toFixed(2)}</p>
          <p class="text-[10px] text-emerald-400 font-medium">${s.method}</p>
        </div>
      </div>
    `;
  });

  // Recent expenses
  const expensesContainer = document.getElementById('dash-expenses-preview');
  if (expensesContainer) {
    const recentExpenses = [...expenses].sort((a,b) => String(b.date||'').localeCompare(String(a.date||''))).slice(0,3);
    expensesContainer.innerHTML = recentExpenses.length ? recentExpenses.map(e => `
      <div class="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
        <span class="text-xs text-slate-200">${e.name || e.desc || e.category || 'Gasto registrado'}</span>
        <strong class="text-xs text-amber-300">${money(e.amt)}</strong>
      </div>`).join('') : '<p class="text-xs text-slate-500">Todavía no hay gastos registrados.</p>';
  }

  // Pending customer balances
  const pendingContainer = document.getElementById('dash-pending-preview');
  if (pendingContainer) {
    const pendingSales = sales.filter(s => (+s.balance || 0) > 0.004).slice(0,3);
    pendingContainer.innerHTML = pendingSales.length ? pendingSales.map(s => `
      <div class="flex items-center justify-between p-2.5 rounded-lg bg-slate-950/60 border border-slate-800">
        <span class="text-xs text-slate-200">${s.client || 'Cliente'}</span>
        <strong class="text-xs text-amber-300">${money(s.balance)}</strong>
      </div>`).join('') : '<p class="text-xs text-slate-500">No hay saldos pendientes por cobrar.</p>';
  }

  // Low Inventory Alerts Block
  const inventoryAlertsContainer = document.getElementById('dash-inventory-alerts');
  if (!inventoryAlertsContainer) return;\n  inventoryAlertsContainer.innerHTML = '';
  const lowStockProds = products.filter(p => p.stock <= 2);
  
  if(lowStockProds.length === 0) {
    inventoryAlertsContainer.innerHTML = `<p class="text-xs text-slate-500">Todo el inventario está en niveles óptimos.</p>`;
  } else {
    lowStockProds.forEach(p => {
      inventoryAlertsContainer.innerHTML += `
        <div class="flex items-center justify-between p-2.5 rounded-lg bg-rose-950/20 border border-rose-500/30">
          <div class="flex items-center space-x-2.5">
            <i class="fa-solid fa-triangle-exclamation text-rose-400 text-xs"></i>
            <span class="text-xs text-slate-200 font-semibold">${p.name}</span>
          </div>
          <span class="text-xs font-bold text-rose-300">${p.stock} disponibles</span>
        </div>
      `;
    });
  }
}

function stockAlert(){let b=q('stock-alert');if(!b){q('tab-dashboard').insertAdjacentHTML('afterbegin','<div id="stock-alert"></div>');b=q('stock-alert');}
const low=products.filter(p=>p.stock<=2);b.innerHTML=low.length?`<div class="card text-sm text-amber-200"><i class="fa-solid fa-triangle-exclamation mr-2"></i>Stock bajo: ${low.map(p=>`${p.name} (${p.stock})`).join(', ')}</div>`:'';}

function refreshAll(){renderSalesTable();renderDashboardSummaryBlocks();renderClients();renderFinance();stockAlert();renderAds();renderWeeklySchedule();}
