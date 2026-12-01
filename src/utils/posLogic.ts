import type {
  CartItem,
  MenuItem,
  MenuSortMode,
  PaymentMethod,
  ReportFilterMode,
  TransactionRecord,
} from '../types/pos';

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  const prefix = safe < 0 ? '-Rp ' : 'Rp ';
  const abs = Math.abs(safe);
  return prefix + abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function formatDateId(timestamp: number): string {
  const d = new Date(timestamp);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}, ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function isSameDay(tsA: number, tsB: number): boolean {
  const a = new Date(tsA);
  const b = new Date(tsB);
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function addItemToCart(cart: CartItem[], menu: MenuItem): CartItem[] {
  const existingIndex = cart.findIndex((c) => c.id === menu.id && !c.isManual);
  if (existingIndex >= 0) {
    return cart.map((item, idx) =>
      idx === existingIndex ? { ...item, qty: item.qty + 1 } : item
    );
  }
  return [
    ...cart,
    {
      id: menu.id,
      name: menu.name,
      price: Math.round(Number(menu.price) || 0),
      qty: 1,
      isManual: false,
    },
  ];
}

export function updateCartItemQty(cart: CartItem[], index: number, delta: number): CartItem[] {
  if (index < 0 || index >= cart.length) return cart;
  const nextQty = cart[index].qty + delta;
  if (nextQty <= 0) {
    return cart.filter((_, idx) => idx !== index);
  }
  return cart.map((item, idx) => (idx === index ? { ...item, qty: nextQty } : item));
}

export function calculateCartTotal(cart: CartItem[]): number {
  return cart.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.qty) || 0), 0);
}

export interface PaymentCalculation {
  method: PaymentMethod;
  paid: number;
  change: number;
  remaining: number;
}

export function computePaymentResult(
  total: number,
  requestedMethod: PaymentMethod,
  cashReceived?: number
): PaymentCalculation {
  const safeTotal = Math.max(0, Math.round(total));
  if (requestedMethod === 'QRIS') {
    return { method: 'QRIS', paid: safeTotal, change: 0, remaining: 0 };
  }
  if (requestedMethod === 'HUTANG') {
    return { method: 'HUTANG', paid: 0, change: 0, remaining: safeTotal };
  }
  const paid = Math.max(0, Math.round(cashReceived ?? safeTotal));
  if (paid > safeTotal) {
    return { method: 'TUNAI', paid, change: paid - safeTotal, remaining: 0 };
  }
  if (paid < safeTotal) {
    return { method: 'HUTANG', paid, change: 0, remaining: safeTotal - paid };
  }
  return { method: 'TUNAI', paid, change: 0, remaining: 0 };
}

function sortGroup(list: MenuItem[], sortMode: MenuSortMode): MenuItem[] {
  const copy = [...list];
  switch (sortMode) {
    case 'name_asc':
      return copy.sort((a, b) => a.name.localeCompare(b.name));
    case 'price_high':
      return copy.sort((a, b) => b.price - a.price);
    case 'price_low':
      return copy.sort((a, b) => a.price - b.price);
    case 'stock_low':
      return copy.sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));
    case 'stock_high':
      return copy.sort((a, b) => (b.stock ?? 0) - (a.stock ?? 0));
    default:
      return copy;
  }
}

export function filterMenus(
  menus: MenuItem[],
  category: string,
  search: string,
  sortMode: MenuSortMode = 'default'
): MenuItem[] {
  const q = search.trim().toLowerCase();
  const cat = category.trim().toLowerCase();
  const filtered = menus.filter((m) => {
    const matchesSearch = !q || m.name.toLowerCase().includes(q);
    const matchesCat = cat === 'all' || !cat || (m.category || '').toLowerCase() === cat;
    return matchesSearch && matchesCat;
  });

  const favorites = sortGroup(
    filtered.filter((m) => m.favorite),
    sortMode
  );
  const others = sortGroup(
    filtered.filter((m) => !m.favorite),
    sortMode
  );
  return [...favorites, ...others];
}

export function filterTransactionsByPeriod(
  transactions: TransactionRecord[],
  mode: ReportFilterMode,
  customDateIso?: string,
  nowMs: number = Date.now()
): TransactionRecord[] {
  const now = new Date(nowMs);
  if (mode === 'all') return transactions;
  if (mode === 'today') {
    return transactions.filter((t) => isSameDay(t.timestamp, nowMs));
  }
  if (mode === 'yesterday') {
    const yest = new Date(now);
    yest.setDate(yest.getDate() - 1);
    return transactions.filter((t) => isSameDay(t.timestamp, yest.getTime()));
  }
  if (mode === '7days') {
    const cutoff = new Date(now);
    cutoff.setDate(cutoff.getDate() - 7);
    cutoff.setHours(0, 0, 0, 0);
    return transactions.filter((t) => t.timestamp >= cutoff.getTime());
  }
  if (mode === 'month') {
    return transactions.filter((t) => {
      const d = new Date(t.timestamp);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    });
  }
  if (mode === 'custom' && customDateIso) {
    const parsed = new Date(customDateIso);
    if (!Number.isNaN(parsed.getTime())) {
      return transactions.filter((t) => isSameDay(t.timestamp, parsed.getTime()));
    }
  }
  return transactions;
}

export interface ReportSummary {
  totalKotor: number;
  sumTunai: number;
  sumQris: number;
  sumHutang: number;
  count: number;
}

export function computeReportSummary(transactions: TransactionRecord[]): ReportSummary {
  let totalKotor = 0;
  let sumTunai = 0;
  let sumQris = 0;
  let sumHutang = 0;

  for (const trx of transactions) {
    totalKotor += trx.total || 0;
    if (trx.method === 'TUNAI') {
      const pureCash = (trx.total || 0) - (trx.remaining || 0);
      sumTunai += pureCash > 0 ? pureCash : 0;
    } else if (trx.method === 'QRIS') {
      sumQris += trx.total || 0;
    } else if (trx.method === 'HUTANG' && trx.paid > 0) {
      sumTunai += trx.paid;
    }
    sumHutang += trx.remaining || 0;
  }

  return {
    totalKotor,
    sumTunai,
    sumQris,
    sumHutang,
    count: transactions.length,
  };
}

export interface TopMenuEntry {
  name: string;
  qty: number;
  revenue: number;
}

export function computeTopMenus(transactions: TransactionRecord[]): TopMenuEntry[] {
  const map: Record<string, TopMenuEntry> = {};
  for (const trx of transactions) {
    for (const item of trx.items || []) {
      if (!map[item.name]) {
        map[item.name] = { name: item.name, qty: 0, revenue: 0 };
      }
      map[item.name].qty += item.qty;
      map[item.name].revenue += item.price * item.qty;
    }
  }
  return Object.values(map)
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 10);
}

export interface TopHutangEntry {
  buyer: string;
  sisa: number;
  count: number;
}

export function computeTopHutang(transactions: TransactionRecord[]): TopHutangEntry[] {
  const map: Record<string, TopHutangEntry> = {};
  for (const trx of transactions) {
    if ((trx.remaining || 0) > 0) {
      if (!map[trx.buyer]) {
        map[trx.buyer] = { buyer: trx.buyer, sisa: 0, count: 0 };
      }
      map[trx.buyer].sisa += trx.remaining;
      map[trx.buyer].count += 1;
    }
  }
  return Object.values(map)
    .sort((a, b) => b.sisa - a.sisa)
    .slice(0, 10);
}

export interface LoyalCustomerEntry {
  buyer: string;
  count: number;
  total: number;
}

export function computePelangganSetia(transactions: TransactionRecord[]): LoyalCustomerEntry[] {
  const map: Record<string, LoyalCustomerEntry> = {};
  for (const trx of transactions) {
    if (!map[trx.buyer]) {
      map[trx.buyer] = { buyer: trx.buyer, count: 0, total: 0 };
    }
    map[trx.buyer].count += 1;
    map[trx.buyer].total += trx.total || 0;
  }
  return Object.values(map)
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);
}

export function generateReceiptText(
  trx: Pick<TransactionRecord, 'buyer' | 'items' | 'total' | 'date' | 'method' | 'paid' | 'change' | 'remaining'>,
  shopName: string
): string {
  let text = `*Struk ${shopName || 'ISZI'}*\nTgl: ${trx.date}\nPlg: ${trx.buyer}\n\n`;
  for (const item of trx.items) {
    text += `${item.name} (${item.qty}) : ${formatRupiah(item.price * item.qty)}\n`;
  }
  text += `\n*Total: ${formatRupiah(trx.total)}*\nMetode: ${trx.method}`;
  if (trx.method === 'TUNAI' && trx.paid > 0) {
    text += `\nBayar: ${formatRupiah(trx.paid)}\nKembali: ${formatRupiah(trx.change)}`;
  }
  if (trx.remaining > 0) {
    text += `\nSisa Hutang: ${formatRupiah(trx.remaining)}`;
  }
  text += '\n\n_Terima kasih telah berbelanja!_';
  return text;
}

export function generateReceiptHtml(
  trx: Pick<TransactionRecord, 'buyer' | 'items' | 'total' | 'date' | 'method' | 'paid' | 'change' | 'remaining' | 'operatorName'>,
  shopName: string,
  shopAddress: string
): string {
  const rows = trx.items
    .map(
      (i) =>
        `<tr><td style="padding:4px 0;">${i.name} x${i.qty}</td><td style="text-align:right;padding:4px 0;">${formatRupiah(i.price * i.qty)}</td></tr>`
    )
    .join('');

  const extra =
    trx.remaining > 0
      ? `<tr><td>Dibayar</td><td style="text-align:right;">${formatRupiah(trx.paid)}</td></tr><tr><td><strong>Sisa Hutang</strong></td><td style="text-align:right;color:#dc2626;"><strong>${formatRupiah(trx.remaining)}</strong></td></tr>`
      : trx.method === 'TUNAI' && trx.paid > 0
        ? `<tr><td>Bayar</td><td style="text-align:right;">${formatRupiah(trx.paid)}</td></tr><tr><td>Kembali</td><td style="text-align:right;">${formatRupiah(trx.change)}</td></tr>`
        : '';

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><style>
body { font-family: monospace; padding: 24px; max-width: 360px; margin: 0 auto; color: #111827; }
h2 { margin: 0 0 4px 0; text-align: center; }
p.sub { margin: 0 0 8px 0; text-align: center; font-size: 12px; color: #4b5563; }
table { width: 100%; border-collapse: collapse; font-size: 13px; }
.divider { border-top: 1px dashed #9ca3af; margin: 10px 0; }
.total { font-size: 16px; font-weight: bold; }
</style></head>
<body>
  <h2>${shopName || 'ISZI'}</h2>
  <p class="sub">${shopAddress || 'Indonesia'}</p>
  <p class="sub">${trx.date}</p>
  <div class="divider"></div>
  <table>
    <tr><td>Plg: <strong>${trx.buyer}</strong></td><td style="text-align:right;">Kasir: ${trx.operatorName || 'Admin'}</td></tr>
    <tr><td colspan="2" style="text-align:right;font-size:11px;color:#6b7280;">Metode: ${trx.method}</td></tr>
  </table>
  <div class="divider"></div>
  <table>${rows}</table>
  <div class="divider"></div>
  <table>
    <tr class="total"><td>TOTAL</td><td style="text-align:right;">${formatRupiah(trx.total)}</td></tr>
    ${extra}
  </table>
  <p class="sub" style="margin-top:20px;">Terima Kasih - Semoga sehat selalu dan dilancarkan usahanya</p>
</body>
</html>`;
}

export function generateAiContext(
  transactions: TransactionRecord[],
  menus: MenuItem[],
  nowMs: number = Date.now()
): string {
  const todayTrx = filterTransactionsByPeriod(transactions, 'today', undefined, nowMs);
  const weekTrx = filterTransactionsByPeriod(transactions, '7days', undefined, nowMs);
  const monthTrx = filterTransactionsByPeriod(transactions, 'month', undefined, nowMs);

  const todaySummary = computeReportSummary(todayTrx);
  const weekSummary = computeReportSummary(weekTrx);
  const monthSummary = computeReportSummary(monthTrx);

  const bestToday = computeTopMenus(todayTrx)
    .slice(0, 3)
    .map((m) => `${m.name} (${m.qty})`)
    .join(', ');
  const bestMonth = computeTopMenus(monthTrx)
    .slice(0, 3)
    .map((m) => `${m.name} (${m.qty} pcs)`)
    .join(', ');
  const lowStock = menus
    .filter((m) => (m.stock || 0) <= 5)
    .map((m) => `${m.name} (Sisa: ${m.stock})`)
    .join(', ');
  const todayHutang = todayTrx
    .filter((t) => t.remaining > 0)
    .map((t) => `${t.buyer} (${formatRupiah(t.remaining)})`)
    .join(', ');

  return `Kamu adalah "Sahabat AI", asisten virtual pintar untuk pemilik usaha aplikasi kasir Android "ISZI (Sahabat Usahamu)".
Selalu panggil user dengan "Bosku", gunakan bahasa santai, suportif, dan akurat sesuai data di bawah.

=== RANGKUMAN BISNIS REAL-TIME ===
1. HARI INI: Omzet ${formatRupiah(todaySummary.totalKotor)} | Trx: ${todaySummary.count} | Terlaris: ${bestToday || '-'} | Hutang: ${todayHutang || 'Nihil'}
2. 7 HARI TERAKHIR: ${formatRupiah(weekSummary.totalKotor)} (${weekSummary.count} trx)
3. BULAN INI: ${formatRupiah(monthSummary.totalKotor)} | Terlaris: ${bestMonth || '-'}
4. STOK KRITIS (<=5): ${lowStock || 'Semua Aman'} | Total Menu: ${menus.length} item`;
}
