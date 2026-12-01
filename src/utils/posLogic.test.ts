import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addItemToCart,
  calculateCartTotal,
  computePaymentResult,
  computePelangganSetia,
  computeReportSummary,
  computeTopHutang,
  computeTopMenus,
  filterMenus,
  filterTransactionsByPeriod,
  formatRupiah,
  generateAiContext,
  updateCartItemQty,
} from './posLogic';
import type { MenuItem, TransactionRecord } from '../types/pos';

const sampleMenus: MenuItem[] = [
  { id: '1', name: 'Kopi Susu', price: 15000, category: 'minuman', icon: 'coffee', color: '#EFF6FF', stock: 10, favorite: false },
  { id: '2', name: 'Nasi Goreng', price: 22000, category: 'makanan', icon: 'utensils', color: '#FFFFFF', stock: 3, favorite: true },
  { id: '3', name: 'Es Teh', price: 5000, category: 'minuman', icon: 'coffee', color: '#EFF6FF', stock: 25, favorite: false },
];

test('formatRupiah formats Indonesian currency cleanly', () => {
  assert.equal(formatRupiah(0), 'Rp 0');
  assert.equal(formatRupiah(15000), 'Rp 15.000');
  assert.equal(formatRupiah(1250500), 'Rp 1.250.500');
});

test('cart operations add, increment, decrement, and remove items', () => {
  let cart = addItemToCart([], sampleMenus[0]);
  cart = addItemToCart(cart, sampleMenus[0]);
  cart = addItemToCart(cart, sampleMenus[1]);
  assert.equal(cart.length, 2);
  assert.equal(cart[0].qty, 2);
  assert.equal(calculateCartTotal(cart), 52000);

  cart = updateCartItemQty(cart, 0, -2);
  assert.equal(cart.length, 1);
  assert.equal(calculateCartTotal(cart), 22000);
});

test('computePaymentResult handles TUNAI exact, overpay, underpay -> HUTANG, and QRIS', () => {
  assert.deepEqual(computePaymentResult(20000, 'TUNAI', 20000), {
    method: 'TUNAI',
    paid: 20000,
    change: 0,
    remaining: 0,
  });

  assert.deepEqual(computePaymentResult(20000, 'TUNAI', 50000), {
    method: 'TUNAI',
    paid: 50000,
    change: 30000,
    remaining: 0,
  });

  assert.deepEqual(computePaymentResult(20000, 'TUNAI', 12000), {
    method: 'HUTANG',
    paid: 12000,
    change: 0,
    remaining: 8000,
  });

  assert.deepEqual(computePaymentResult(25000, 'QRIS'), {
    method: 'QRIS',
    paid: 25000,
    change: 0,
    remaining: 0,
  });

  assert.deepEqual(computePaymentResult(25000, 'HUTANG'), {
    method: 'HUTANG',
    paid: 0,
    change: 0,
    remaining: 25000,
  });
});

test('filterMenus keeps favorites first and applies category/search/sort', () => {
  const all = filterMenus(sampleMenus, 'all', '', 'price_low');
  assert.equal(all[0].name, 'Nasi Goreng');
  assert.equal(all[1].name, 'Es Teh');

  const drinks = filterMenus(sampleMenus, 'minuman', 'kopi', 'default');
  assert.equal(drinks.length, 1);
  assert.equal(drinks[0].name, 'Kopi Susu');
});

test('analytics and period filtering compute accurate totals and rankings', () => {
  const now = new Date(2026, 11, 1, 12, 0, 0).getTime();
  const yest = new Date(2026, 10, 30, 10, 0, 0).getTime();

  const trxs: TransactionRecord[] = [
    {
      id: 't1',
      buyer: 'Budi',
      items: [{ id: '1', name: 'Kopi Susu', price: 15000, qty: 2, isManual: false }],
      total: 30000,
      method: 'TUNAI',
      paid: 30000,
      change: 0,
      remaining: 0,
      timestamp: now,
      date: '01/12/2026, 12:00',
      operatorName: 'Admin',
      operatorUid: 'u1',
      operatorRole: 'admin',
    },
    {
      id: 't2',
      buyer: 'Ani',
      items: [{ id: '2', name: 'Nasi Goreng', price: 22000, qty: 1, isManual: false }],
      total: 22000,
      method: 'HUTANG',
      paid: 5000,
      change: 0,
      remaining: 17000,
      timestamp: now,
      date: '01/12/2026, 12:05',
      operatorName: 'Admin',
      operatorUid: 'u1',
      operatorRole: 'admin',
    },
    {
      id: 't3',
      buyer: 'Budi',
      items: [{ id: '3', name: 'Es Teh', price: 5000, qty: 3, isManual: false }],
      total: 15000,
      method: 'QRIS',
      paid: 15000,
      change: 0,
      remaining: 0,
      timestamp: yest,
      date: '30/11/2026, 10:00',
      operatorName: 'Admin',
      operatorUid: 'u1',
      operatorRole: 'admin',
    },
  ];

  const today = filterTransactionsByPeriod(trxs, 'today', undefined, now);
  assert.equal(today.length, 2);

  const summary = computeReportSummary(trxs);
  assert.equal(summary.totalKotor, 67000);
  assert.equal(summary.sumTunai, 35000);
  assert.equal(summary.sumQris, 15000);
  assert.equal(summary.sumHutang, 17000);

  const topMenus = computeTopMenus(trxs);
  assert.equal(topMenus[0].name, 'Es Teh');

  const topHutang = computeTopHutang(trxs);
  assert.equal(topHutang[0].buyer, 'Ani');
  assert.equal(topHutang[0].sisa, 17000);

  const loyal = computePelangganSetia(trxs);
  assert.equal(loyal[0].buyer, 'Budi');
  assert.equal(loyal[0].count, 2);

  const aiCtx = generateAiContext(trxs, sampleMenus, now);
  assert.ok(aiCtx.includes('Rp 52.000'));
  assert.ok(aiCtx.includes('Nasi Goreng (Sisa: 3)'));
});
