/* ============================================================
   CLIENTES Y FINANZAS
   ============================================================ */

function renderClients(){const m={};sales.forEach(s=>{const c=m[s.client]=m[s.client]||{n:0,t:0,d:''};c.n++;c.t+=s.amountUSD;c.d=s.date;});
q('clients-body').innerHTML=Object.entries(m).sort((a,b)=>b[1].t-a[1].t).map(([k,c])=>`<tr class="border-t border-slate-800 text-slate-200"><td class="p-2 font-semibold">${esc(k)}</td><td>${c.n}</td><td>${money(c.t)}</td><td class="text-xs text-slate-400">${esc(c.d)}</td><td>${c.n>1?'Frecuente':'Nuevo'}</td><td><button class="btn2" onclick="followUp(this.dataset.n)" data-n="${esc(k)}">Copiar seguimiento</button></td></tr>`).join('');}

function followUp(n){navigator.clipboard.writeText(`Hola ${n.split(' ')[0]}, ¿cómo te fue con tu compra? Si necesitas algo más, escríbenos 😊`);}

function renderFinance(){
  const rev=sales.reduce((a,s)=>a+s.amountUSD,0),
    cogs=sales.reduce((a,s)=>a+itemsOf(s).reduce((b,i)=>b+(prod(i.product).costUSD||0)*i.qty,0),0),
    ex=expenses.reduce((a,e)=>a+(Number(e.amt)||0),0),
    net=rev-cogs-ex,
    pend=sales.reduce((a,s)=>a+(+s.balance||0),0);
  const k=(t,v,c)=>`<div class="card"><span class="lbl">${t}</span><p class="text-xl font-bold ${c}">${money(v)}</p></div>`;
  q('fin-kpis').innerHTML=k('Ingresos',rev,'text-white')+k('Costo de mercancía',cogs,'text-slate-300')+k('Gastos',ex,'text-amber-300')+k('Ganancia neta',net,net>=0?'text-emerald-400':'text-rose-400')+k('Por cobrar',pend,pend>0?'text-amber-300':'text-slate-300');
  q('ex-list').innerHTML=expenses.map(e=>`<div class="flex justify-between gap-2"><span>${esc(e.name)} (${esc(e.cat)})</span><span class="whitespace-nowrap">${money(e.amt)} <button type="button" data-expense-id="${esc(e.id)}" onclick="removeExpense(this.dataset.expenseId)" class="text-rose-400 ml-2">Quitar</button></span></div>`).join('') || '<p class="text-slate-500">Todavía no hay gastos registrados.</p>';
  q('fin-prod').innerHTML=products.map(p=>{const u=sold(p).u;return `<div class="flex justify-between"><span>${esc(p.name)}</span><span>${u} vendidos · ${money(u*(p.priceUSD-p.costUSD))}</span></div>`;}).join('');
}

async function addExpense(){
  const name=q('ex-name').value.trim(), amount=Number(q('ex-amt').value), category=q('ex-cat').value;
  if(!name || !Number.isFinite(amount) || amount<=0){alert('Escribe el concepto y un monto válido mayor que cero.');return;}
  const button=document.querySelector('#tab-finance button[onclick="addExpense()"]');
  if(button){button.disabled=true;button.textContent='Guardando…';}
  try{
    await window.NohvaData.createExpense({name,amountUsd:amount,category});
    expenses=await window.NohvaData.listExpenses();
    expenses=expenses.map(e=>({id:e.id,name:e.name,amt:Number(e.amount_usd)||0,cat:e.category||'Otros'}));
    q('ex-name').value='';q('ex-amt').value='';
    renderFinance();
  }catch(error){alert('No se pudo guardar el gasto: '+(error.message||error));}
  finally{if(button){button.disabled=false;button.textContent='Guardar gasto';}}
}

async function removeExpense(id){
  if(!id || !confirm('¿Seguro que deseas quitar este gasto?'))return;
  try{
    await window.NohvaData.deleteExpense(id);
    expenses=expenses.filter(e=>e.id!==id);
    renderFinance();
  }catch(error){alert('No se pudo quitar el gasto: '+(error.message||error));}
}
