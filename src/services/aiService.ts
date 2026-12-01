import { Platform } from 'react-native';
import type { MenuItem, TransactionRecord } from '../types/pos';
import {
  computeReportSummary,
  computeTopMenus,
  filterTransactionsByPeriod,
  formatRupiah,
  generateAiContext,
} from '../utils/posLogic';

function getApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL;
  if (configured && configured.trim().length > 0) {
    return configured.trim().replace(/\/$/, '');
  }
  if (Platform.OS === 'web') {
    return '';
  }
  return '';
}

function generateOfflineReply(
  question: string,
  transactions: TransactionRecord[],
  menus: MenuItem[]
): string {
  const q = question.toLowerCase();
  const todayTrx = filterTransactionsByPeriod(transactions, 'today');
  const todaySummary = computeReportSummary(todayTrx);
  const topMenus = computeTopMenus(todayTrx);
  const lowStock = menus.filter((m) => (m.stock ?? 0) <= 5);

  if (q.includes('omzet') || q.includes('hari ini') || q.includes('penjualan') || q.includes('laku')) {
    return `Halo Bosku! 📊 Ringkasan hari ini (Mode Mobile-First):\n• Omzet Kotor: ${formatRupiah(todaySummary.totalKotor)}\n• Tunai: ${formatRupiah(todaySummary.sumTunai)}\n• QRIS: ${formatRupiah(todaySummary.sumQris)}\n• Sisa Hutang: ${formatRupiah(todaySummary.sumHutang)}\n• Jumlah Nota: ${todaySummary.count} transaksi\n• Terlaris: ${topMenus[0] ? `${topMenus[0].name} (${topMenus[0].qty} pcs)` : 'Belum ada transaksi'}`;
  }

  if (q.includes('stok') || q.includes('habis') || q.includes('gudang')) {
    if (lowStock.length === 0) {
      return `Stok aman semua, Bosku! Total ada ${menus.length} menu aktif di perangkat ini.`;
    }
    return `Perhatian Bosku, ada ${lowStock.length} menu stok menipis:\n${lowStock.map((m) => `• ${m.name}: sisa ${m.stock}`).join('\n')}`;
  }

  return `Halo Bosku! Saya Asisten ISZI (Mode Lokal Offline-First).\nSaat ini tercatat ${todaySummary.count} transaksi hari ini dengan omzet ${formatRupiah(todaySummary.totalKotor)} dan ${menus.length} menu tersimpan aman di HP Anda.\n\nTanyakan tentang "omzet hari ini" atau "stok" kapan saja!`;
}

export async function askAssistant(
  message: string,
  transactions: TransactionRecord[],
  menus: MenuItem[]
): Promise<string> {
  const baseUrl = getApiBaseUrl();
  const endpoint = `${baseUrl}/api/ai/chat`;
  const systemPrompt = generateAiContext(transactions, menus);

  if (Platform.OS !== 'web' && !baseUrl) {
    return generateOfflineReply(message, transactions, menus);
  }

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, systemPrompt }),
    });
    if (!response.ok) {
      return generateOfflineReply(message, transactions, menus);
    }
    const data = await response.json();
    if (data && data.reply) {
      return data.reply;
    }
    return generateOfflineReply(message, transactions, menus);
  } catch {
    return generateOfflineReply(message, transactions, menus);
  }
}
