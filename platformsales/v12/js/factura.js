/* ============================================================
   FACTURA: comprobante de venta en formato ticket (rollo 58 mm)
   ============================================================ */
const INV_WIDTH_MM = 50;

function invoiceHTML(s) {
  normalizeSale(s);
  const inv=cfg.inv||{}, logo=(q('brand-logo')||{}).src||'';
  const usd=n=>'$'+(+n||0).toFixed(2), pays=s.payments||[];
  const noDetail=round2(s.paid-round2(pays.reduce((a,p)=>a+(+p.amt||0),0)));
  const pending=s.balance>0.004;
  const when=s.created?fmtD(s.created)+(s.createdTime?' · '+s.createdTime:''):pays[0]?.date?fmtD(pays[0].date):s.date;
  const subtotal=round2(s.subtotalUSD??s.items.reduce((a,i)=>a+i.qty*(+(i.originalPrice||i.price)),0));
  const discount=round2(s.discountUSD||Math.max(0,subtotal-s.items.reduce((a,i)=>a+i.qty*i.price,0)));
  const delivery=round2(s.deliveryUSD||0);
  const items=s.items.map(i=>{
    const unit=+(i.originalPrice||i.price);
    return '<div class="item"><div class="product">'+esc(i.product)+'</div><div class="row"><span>'+i.qty+' × '+usd(unit)+'</span><b>'+usd(i.qty*unit)+'</b></div></div>';
  }).join('');
  const payBlock=p=>{
    const head='<div class="muted">'+fmtD(p.date)+(p.time?' · '+esc(p.time):'')+' · '+esc(p.method)+'</div>';
    const ref=p.ref?'<div class="muted">Ref: '+esc(p.ref)+'</div>':'';
    if(p.bs>0&&p.rate>0)return '<div class="item">'+head+'<div class="row"><b>Bs '+fmtBs(p.bs)+'</b><b>('+usd(p.amt)+')</b></div><div class="muted">Tasa: '+fmtRate(p.rate)+' Bs/$</div>'+ref+'</div>';
    return '<div class="item">'+head+'<div class="row"><b>Pagado en $</b><b>'+usd(p.amt)+'</b></div>'+ref+'</div>';
  };
  const payments=pays.map(payBlock).join('')+(noDetail>0.004?'<div class="item"><div class="muted">Cobro registrado · '+esc(s.method)+'</div><div class="row"><b>Pagado en $</b><b>'+usd(noDetail)+'</b></div></div>':'');
  return '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Factura '+esc(s.id)+'</title><style>'+
  '@page{size:58mm 160mm;margin:4mm}*{box-sizing:border-box}html,body{margin:0;padding:0}body{width:'+INV_WIDTH_MM+'mm;max-width:'+INV_WIDTH_MM+'mm;font-family:Arial,Helvetica,sans-serif;font-size:7.5pt;color:#202033;line-height:1.35;background:#fff}.logo-wrap{width:100%;background:#fff;text-align:center;padding:1mm 0 2mm}.logo{display:block;margin:0 auto;max-width:38mm;max-height:20mm;object-fit:contain;background:#fff}.head{background:#202033;color:#fff;padding:2.5mm 2mm;border-radius:1.5mm;text-align:center;margin-bottom:2mm}.name{font-size:10pt;font-weight:800;letter-spacing:.2px}.muted{font-size:6.3pt;color:#666}.head .muted{color:#e4e4ef}.center{text-align:center}.bold{font-weight:700}.rule{border:0;border-top:1px dashed #a7a7b7;margin:2mm 0}.row{display:flex;justify-content:space-between;gap:2mm}.item{margin:1.5mm 0}.product{font-weight:700;margin-bottom:.4mm}.section{font-size:7pt;font-weight:800;letter-spacing:.6px;color:#5145df;margin:1mm 0}.summary{background:#f3f2fb;border:1px solid #e1dff4;border-radius:1.5mm;padding:2mm;margin-top:1mm}.total{font-size:10pt;font-weight:800;color:#28234f}.due{border:1px solid #d99c32;background:#fff9ed;border-radius:1.5mm;padding:2mm;margin-top:2mm}.paid{color:#08785e;font-weight:800;margin-top:2mm}.foot{font-size:6pt;color:#666;text-align:center;margin-top:2mm}.no-break{break-inside:avoid}'+
  '@media screen{body{margin:0 auto;padding:0}}@media print{html,body{width:'+INV_WIDTH_MM+'mm!important;margin:0!important;padding:0!important;-webkit-print-color-adjust:exact;print-color-adjust:exact}}'+
  '</style></head><body>'+
  (logo?'<div class="logo-wrap"><img class="logo" src="'+logo+'" alt="Logo Nohva Store"></div>':'')+'<header class="head"><div class="name">'+esc(inv.name||'Nohva Store')+'</div>'+(inv.addr?'<div class="muted">'+esc(inv.addr)+'</div>':'')+(inv.rif?'<div class="muted">RIF: '+esc(inv.rif)+'</div>':'')+'</header>'+
  '<div class="center bold">COMPROBANTE DE VENTA</div><div class="center bold">N° '+esc(s.id)+'</div>'+
  '<div class="row"><span>Fecha</span><span>'+esc(when)+'</span></div><div class="row"><span>Cliente</span><b>'+esc(s.client)+'</b></div>'+
  '<hr class="rule"><div class="section">PRODUCTOS</div>'+items+
  '<div class="summary"><div class="row"><span>Subtotal productos</span><b>'+usd(subtotal)+'</b></div>'+
  (discount>0?'<div class="row"><span>Descuento</span><b>−'+usd(discount)+'</b></div>':'')+
  (delivery>0?'<div class="row"><span>Delivery</span><b>'+usd(delivery)+'</b></div>':'')+
  '<hr class="rule"><div class="row total"><span>TOTAL</span><span>'+usd(s.amountUSD)+'</span></div></div>'+
  '<hr class="rule"><div class="section">PAGOS</div>'+(payments||'<div class="muted">Aún sin pagos registrados</div>')+
  '<div class="row"><span>Total pagado</span><b>'+usd(s.paid)+'</b></div>'+
  (pending?'<div class="due"><div class="row bold"><span>SALDO PENDIENTE</span><span>'+usd(s.balance)+'</span></div>'+(s.dueDate?'<div class="muted">Fecha límite: '+fmtD(s.dueDate)+'</div>':'')+'</div>':'<div class="center paid">PAGADO TOTAL ✓</div>')+
  '<hr class="rule"><div class="center bold">'+esc(inv.msg||'¡Gracias por tu compra!')+'</div><div class="foot">Comprobante no fiscal · Nohva Store</div>'+
  '</body></html>';
}

function printInvoice(id){
  const s=sales.find(x=>x.id===id);if(!s)return;
  const old=document.getElementById('print-frame');if(old)old.remove();
  const fr=document.createElement('iframe');fr.id='print-frame';
  fr.style.cssText='position:fixed;left:0;top:0;width:1px;height:1px;border:0;opacity:0;pointer-events:none';
  document.body.appendChild(fr);
  const d=fr.contentWindow.document;d.open();d.write(invoiceHTML(s));d.close();
  const go=()=>{
    const win=fr.contentWindow, body=d.body;
    // Calculate the ticket height: Chromium does not honor an automatic @page height.
    const px=body.getBoundingClientRect().height||body.scrollHeight;
    const mm=Math.max(75,Math.ceil(px*25.4/96+8));
    const style=d.querySelector('style');
    if(style)style.textContent=style.textContent.replace(/@page\{[^}]+\}/,'@page{size:58mm '+mm+'mm;margin:4mm}');
    win.focus();win.print();
  };
  const img=d.querySelector('img');if(img&&!img.complete)img.onload=img.onerror=()=>setTimeout(go,180);else setTimeout(go,300);
}
