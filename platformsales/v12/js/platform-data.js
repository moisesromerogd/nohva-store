/**
 * Nohva Platform — secure data access layer (first iteration).
 *
 * Sales and payments are written only through database RPCs so the sale,
 * its line items and its first payment commit atomically. The database derives
 * seller/recorder identity from auth.uid(); the browser never supplies it.
 *
 * This module intentionally does not read legacy localStorage data and does
 * not expose inventory costs, expenses or profit data to employee sessions.
 */
(function () {
  'use strict';

  function client() {
    if (!window.nohvaSupabase) throw new Error('La conexión segura aún no está inicializada.');
    return window.nohvaSupabase;
  }

  function requireSession() {
    const profile = window.nohvaGetProfile && window.nohvaGetProfile();
    if (!profile || !profile.active) {
      throw new Error('Tu sesión no está autorizada. Inicia sesión nuevamente.');
    }
  }

  async function unwrap(request) {
    const { data, error } = await request;
    if (error) throw new Error(error.message || 'No se pudo completar la operación.');
    return data;
  }

  async function listSales({ from, to, limit = 100 } = {}) {
    requireSession();
    let query = client()
      .from('platform_sales')
      .select('id, sale_number, seller_id, client_name, client_phone, channel, sale_date, due_date, total_usd, notes, subtotal_usd, discount_usd, delivery_usd, payment_status, created_at, platform_sale_items(id, product_id, product_name, quantity, unit_price_usd, line_total_usd), platform_payments(id, recorded_by, amount_usd, payment_method, amount_bs, exchange_rate, reference, paid_at)')
      .order('sale_date', { ascending: false })
      .limit(Math.min(Math.max(Number(limit) || 100, 1), 250));

    if (from) query = query.gte('sale_date', from);
    if (to) query = query.lt('sale_date', to);
    // RLS automatically restricts employees to their own sales.
    return unwrap(query);
  }

  async function createSale(sale) {
    requireSession();
    if (!sale || !Array.isArray(sale.items) || !sale.items.length) {
      throw new Error('Agrega al menos un producto a la venta.');
    }

    const items = sale.items.map(item => ({
      product_id: item.productId || null,
      product_name: String(item.productName || '').trim(),
      quantity: Number(item.quantity),
      unit_price_usd: Number(item.unitPriceUsd)
    }));

    const invalid = items.some(item =>
      !item.product_name ||
      !Number.isInteger(item.quantity) || item.quantity < 1 ||
      !Number.isFinite(item.unit_price_usd) || item.unit_price_usd < 0
    );
    if (invalid) throw new Error('Revisa los productos, cantidades y precios.');

    const payment = sale.initialPayment ? {
      amount_usd: Number(sale.initialPayment.amountUsd),
      payment_method: String(sale.initialPayment.method || '').trim(),
      amount_bs: sale.initialPayment.amountBs == null ? null : Number(sale.initialPayment.amountBs),
      exchange_rate: sale.initialPayment.exchangeRate == null ? null : Number(sale.initialPayment.exchangeRate),
      reference: sale.initialPayment.reference || null
    } : null;

    return unwrap(client().rpc('platform_create_sale', {
      p_client_name: sale.clientName || null,
      p_client_phone: sale.clientPhone || null,
      p_channel: sale.channel || null,
      p_due_date: sale.dueDate || null,
      p_notes: sale.notes || null,
      p_items: items,
      p_initial_payment: payment
    }));
  }

  async function addPayment(payment) {
    requireSession();
    if (!payment || !payment.saleId) throw new Error('No se indicó la venta.');
    return unwrap(client().rpc('platform_add_payment', {
      p_sale_id: payment.saleId,
      p_amount_usd: Number(payment.amountUsd),
      p_payment_method: String(payment.method || '').trim(),
      p_amount_bs: payment.amountBs == null ? null : Number(payment.amountBs),
      p_exchange_rate: payment.exchangeRate == null ? null : Number(payment.exchangeRate),
      p_reference: payment.reference || null
    }));
  }

  async function listExpenses() {
    requireSession();
    if (!window.nohvaIsOwner || !window.nohvaIsOwner()) {
      throw new Error('Solo los propietarios pueden consultar los gastos.');
    }
    return unwrap(client()
      .from('platform_expenses')
      .select('id,name,amount_usd,category,created_at')
      .order('created_at', { ascending: false }));
  }

  async function createExpense(expense) {
    requireSession();
    if (!window.nohvaIsOwner || !window.nohvaIsOwner()) {
      throw new Error('Solo los propietarios pueden registrar gastos.');
    }
    const name = String(expense && expense.name || '').trim();
    const amount = Number(expense && expense.amountUsd);
    const category = String(expense && expense.category || 'Otros').trim() || 'Otros';
    if (!name || !Number.isFinite(amount) || amount <= 0) {
      throw new Error('Indica un concepto y un monto válido mayor que cero.');
    }
    return unwrap(client()
      .from('platform_expenses')
      .insert({ name, amount_usd: amount, category })
      .select('id,name,amount_usd,category,created_at')
      .single());
  }

  async function deleteExpense(expenseId) {
    requireSession();
    if (!window.nohvaIsOwner || !window.nohvaIsOwner()) {
      throw new Error('Solo los propietarios pueden eliminar gastos.');
    }
    if (!expenseId) throw new Error('No se indicó el gasto.');
    return unwrap(client()
      .from('platform_expenses')
      .delete()
      .eq('id', expenseId)
      .select('id')
      .single());
  }

  async function listProfiles() {
    requireSession();
    if (!window.nohvaIsOwner()) throw new Error('Solo los propietarios pueden administrar usuarios.');
    return unwrap(client()
      .from('platform_profiles')
      .select('user_id, display_name, role, active, created_at')
      .order('created_at', { ascending: true }));
  }


  async function listInventory() {
    requireSession();
    const rows = await unwrap(client()
      .from('platform_inventory')
      .select('id,name,category,stock,sale_price_usd,image_url,gallery,active,created_at,updated_at')
      .eq('active', true)
      .order('name'));
    let costs = [];
    if (window.nohvaIsOwner && window.nohvaIsOwner()) {
      costs = await unwrap(client().from('platform_inventory_costs').select('product_id,cost_usd'));
    }
    const byId = new Map((costs || []).map(row => [row.product_id, Number(row.cost_usd) || 0]));
    return (rows || []).map(row => ({
      id: row.id, name: row.name, category: row.category || '',
      stock: Number(row.stock) || 0, priceUSD: Number(row.sale_price_usd) || 0,
      costUSD: byId.get(row.id) || 0, img: row.image_url || '',
      gallery: Array.isArray(row.gallery) ? row.gallery : [],
      createdAt: row.created_at ? String(row.created_at).slice(0, 10) : '',
      active: row.active !== false
    }));
  }

  async function createSaleWithStock(sale) {
    requireSession();
    if (!sale || !Array.isArray(sale.items) || !sale.items.length) {
      throw new Error('Agrega al menos un producto a la venta.');
    }
    const items = sale.items.map(item => ({
      product_id: String(item.productId || ''),
      product_name: String(item.productName || '').trim(),
      quantity: Number(item.quantity),
      unit_price_usd: Number(item.unitPriceUsd)
    }));
    if (items.some(item => !item.product_id || !item.product_name ||
      !Number.isInteger(item.quantity) || item.quantity < 1 ||
      !Number.isFinite(item.unit_price_usd) || item.unit_price_usd < 0)) {
      throw new Error('Hay productos, cantidades o precios inválidos.');
    }
    const payment = sale.initialPayment ? {
      amount_usd: Number(sale.initialPayment.amountUsd),
      payment_method: String(sale.initialPayment.method || '').trim(),
      amount_bs: sale.initialPayment.amountBs == null ? null : Number(sale.initialPayment.amountBs),
      exchange_rate: sale.initialPayment.exchangeRate == null ? null : Number(sale.initialPayment.exchangeRate),
      reference: sale.initialPayment.reference || null
    } : null;
    return unwrap(client().rpc('platform_create_sale_v2', {
      p_client_name: sale.clientName || null,
      p_client_phone: sale.clientPhone || null,
      p_channel: sale.channel || null,
      p_due_date: sale.dueDate || null,
      p_notes: sale.notes || null,
      p_items: items,
      p_discount_usd: Number(sale.discountUsd) || 0,
      p_delivery_usd: Number(sale.deliveryUsd) || 0,
      p_initial_payment: payment
    }));
  }

  async function upsertInventoryProduct(product) {
    requireSession();
    if (!window.nohvaIsOwner || !window.nohvaIsOwner()) {
      throw new Error('Solo los propietarios pueden administrar el inventario.');
    }
    return unwrap(client().rpc('platform_inventory_upsert', {
      p_id: String(product.id || '').trim(),
      p_name: String(product.name || '').trim(),
      p_category: String(product.category || '').trim(),
      p_stock: Number(product.stock),
      p_sale_price_usd: Number(product.priceUSD),
      p_cost_usd: Number(product.costUSD),
      p_image_url: product.img || null
    }));
  }

  async function restockInventory(productId, quantity, reason) {
    requireSession();
    return unwrap(client().rpc('platform_restock_inventory', {
      p_product_id: String(productId),
      p_quantity: Number(quantity),
      p_reason: reason || null
    }));
  }

  async function updateSale(sale) {
    requireSession();
    if (!sale || !sale.saleId || !Array.isArray(sale.items) || !sale.items.length) {
      throw new Error('No se recibieron los datos completos de la venta.');
    }
    const items = sale.items.map(item => ({
      product_id: item.productId || null,
      product_name: String(item.productName || '').trim(),
      quantity: Number(item.quantity),
      unit_price_usd: Number(item.unitPriceUsd)
    }));
    if (items.some(item => !item.product_name || !Number.isInteger(item.quantity) || item.quantity < 1 ||
      !Number.isFinite(item.unit_price_usd) || item.unit_price_usd < 0)) {
      throw new Error('Revisa los productos, cantidades y precios.');
    }
    return unwrap(client().rpc('platform_update_sale', {
      p_sale_id: sale.saleId,
      p_client_name: String(sale.clientName || '').trim(),
      p_client_phone: String(sale.clientPhone || '').trim() || null,
      p_channel: String(sale.channel || '').trim() || null,
      p_due_date: sale.dueDate || null,
      p_discount_usd: Number(sale.discountUsd) || 0,
      p_delivery_usd: Number(sale.deliveryUsd) || 0,
      p_items: items
    }));
  }

  async function deleteSale(saleId) {
    requireSession();
    return unwrap(client().rpc('platform_delete_sale', { p_sale_id: saleId }));
  }


  async function adjustInventoryStock(productId, newStock, reason) {
    requireSession();
    return unwrap(client().rpc('platform_adjust_inventory_stock', {
      p_product_id: String(productId), p_new_stock: Number(newStock), p_reason: reason || 'Ajuste manual'
    }));
  }

  async function archiveInventoryProduct(productId) {
    requireSession();
    return unwrap(client().rpc('platform_archive_inventory_product', { p_product_id: String(productId) }));
  }

  function mapDatabaseSale(row) {
    const items = (row.platform_sale_items || []).map(item => ({
      product: item.product_name, productId: item.product_id,
      qty: Number(item.quantity) || 0, price: Number(item.unit_price_usd) || 0
    }));
    const payments = (row.platform_payments || []).map(payment => ({
      id: payment.id, amt: Number(payment.amount_usd) || 0,
      date: payment.paid_at ? String(payment.paid_at).slice(0,10) : '',
      time: payment.paid_at ? new Date(payment.paid_at).toLocaleTimeString('es-VE',{hour:'2-digit',minute:'2-digit'}) : '',
      method: payment.payment_method || '', amountBs: Number(payment.amount_bs) || 0,
      rate: Number(payment.exchange_rate) || 0, reference: payment.reference || '',
      recordedBy: payment.recorded_by
    }));
    const paid = round2(payments.reduce((sum,payment)=>sum+payment.amt,0));
    return normalizeSale({
      id: 'VEN-' + row.sale_number, dbId: row.id, sellerId: row.seller_id,
      registeredBy: row.seller_id, client: row.client_name || 'Cliente',
      phone: row.client_phone || '', items, method: payments[0]?.method || 'Sin pago aún',
      amountUSD: Number(row.total_usd) || 0, subtotalUSD: Number(row.subtotal_usd) || 0,
      discountUSD: Number(row.discount_usd) || 0, deliveryUSD: Number(row.delivery_usd) || 0,
      channel: row.channel || '', created: row.sale_date,
      date: row.sale_date ? new Date(row.sale_date).toLocaleString('es-VE') : '',
      dueDate: row.due_date || '', paid, payments
    });
  }

  async function loadPlatformData() {
    requireSession();
    const products = await listInventory();
    const rows = await listSales({limit:250});
    const expenses = window.nohvaIsOwner && window.nohvaIsOwner() ? await listExpenses() : [];
    return { products, sales: (rows || []).map(mapDatabaseSale), expenses };
  }

  window.NohvaData = Object.freeze({
    loadPlatformData,
    adjustInventoryStock,
    archiveInventoryProduct,
    listInventory,
    createSaleWithStock,
    upsertInventoryProduct,
    restockInventory,
    deleteSale,
    updateSale,
    listSales,
    createSale,
    addPayment,
    listProfiles,
    listExpenses,
    createExpense,
    deleteExpense
  });
})();
