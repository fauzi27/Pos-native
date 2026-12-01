import React, { useMemo, useState } from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { QueryFilterMode, ReportFilterMode, TransactionRecord } from '../types/pos';
import {
  computePelangganSetia,
  computeReportSummary,
  computeTopHutang,
  computeTopMenus,
  filterTransactionsByPeriod,
  formatRupiah,
} from '../utils/posLogic';

interface ReportsScreenProps {
  transactions: TransactionRecord[];
  shopName: string;
  darkMode: boolean;
  onSelectTrx: (trx: TransactionRecord) => void;
  onBack: () => void;
}

const PERIOD_TABS: Array<{ key: ReportFilterMode; label: string }> = [
  { key: 'today', label: 'Hari Ini' },
  { key: 'yesterday', label: 'Kemarin' },
  { key: '7days', label: '7 Hari' },
  { key: 'month', label: 'Bulan Ini' },
  { key: 'all', label: 'Semua' },
];

export default function ReportsScreen({
  transactions,
  shopName,
  darkMode,
  onSelectTrx,
  onBack,
}: ReportsScreenProps) {
  const [period, setPeriod] = useState<ReportFilterMode>('today');
  const [queryMode, setQueryMode] = useState<QueryFilterMode>('none');
  const [selectedCustomer, setSelectedCustomer] = useState<{
    buyer: string;
    type: 'ALL' | 'HUTANG';
  } | null>(null);

  const filteredTrx = useMemo(
    () => filterTransactionsByPeriod(transactions, period),
    [transactions, period]
  );

  const summary = useMemo(() => computeReportSummary(filteredTrx), [filteredTrx]);
  const topMenus = useMemo(() => computeTopMenus(filteredTrx), [filteredTrx]);
  const topHutang = useMemo(() => computeTopHutang(filteredTrx), [filteredTrx]);
  const loyalCustomers = useMemo(() => computePelangganSetia(filteredTrx), [filteredTrx]);

  const customerFilteredTrx = useMemo(() => {
    if (!selectedCustomer) return [];
    let list = filteredTrx.filter((t) => t.buyer === selectedCustomer.buyer);
    if (selectedCustomer.type === 'HUTANG') {
      list = list.filter((t) => t.remaining > 0);
    }
    return list;
  }, [filteredTrx, selectedCustomer]);

  const handleExportPdf = async () => {
    const rows = filteredTrx
      .map(
        (t, idx) =>
          `<tr><td>${idx + 1}</td><td>${t.date}</td><td>${t.buyer}</td><td>${t.method}</td><td style="text-align:right;">${formatRupiah(t.total)}</td></tr>`
      )
      .join('');
    const html = `<html><body style="font-family:sans-serif;padding:20px;">
      <h2>Laporan Penjualan - ${shopName}</h2>
      <p>Total Omzet: <strong>${formatRupiah(summary.totalKotor)}</strong> | Transaksi: ${summary.count}</p>
      <table border="1" cellspacing="0" cellpadding="6" style="width:100%;border-collapse:collapse;font-size:12px;">
        <tr><th>No</th><th>Tanggal</th><th>Pelanggan</th><th>Metode</th><th>Total</th></tr>
        ${rows}
      </table>
    </body></html>`;
    if (Platform.OS === 'web') {
      await Print.printAsync({ html });
    } else {
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
      }
    }
  };

  const bg = darkMode ? '#1F2937' : '#F9FAFB';
  const cardBg = darkMode ? '#374151' : '#FFFFFF';
  const textPrimary = darkMode ? '#F9FAFB' : '#1F2937';
  const borderCol = darkMode ? '#4B5563' : '#E5E7EB';

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <View style={styles.headerLeft}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Kembali"
              onPress={onBack}
              style={styles.backBtn}
            >
              <FontAwesome5 name="arrow-left" size={18} color="#FFFFFF" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Dashboard Analitik</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Ekspor Laporan PDF"
            onPress={handleExportPdf}
            style={styles.pdfBtn}
          >
            <FontAwesome5 name="file-pdf" size={14} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.periodRow}>
          {PERIOD_TABS.map((tab) => {
            const active = period === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                accessibilityRole="button"
                onPress={() => {
                  setPeriod(tab.key);
                  setSelectedCustomer(null);
                }}
                style={[styles.periodPill, active && styles.periodPillActive]}
              >
                <Text style={[styles.periodText, active && styles.periodTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.summaryCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={styles.summaryLabel}>TOTAL OMZET KOTOR</Text>
          <Text style={[styles.summaryTotal, { color: textPrimary }]}>
            {formatRupiah(summary.totalKotor)}
          </Text>
          <View style={[styles.summaryGrid, { borderTopColor: borderCol }]}>
            <View style={styles.summaryCell}>
              <Text style={styles.cellLabel}>Masuk Tunai</Text>
              <Text style={[styles.cellVal, { color: textPrimary }]}>
                {formatRupiah(summary.sumTunai)}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.cellLabel}>Masuk QRIS</Text>
              <Text style={[styles.cellVal, { color: textPrimary }]}>
                {formatRupiah(summary.sumQris)}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.cellLabel}>Sisa Hutang</Text>
              <Text style={[styles.cellVal, { color: '#EF4444' }]}>
                {formatRupiah(summary.sumHutang)}
              </Text>
            </View>
            <View style={styles.summaryCell}>
              <Text style={styles.cellLabel}>Jml Transaksi</Text>
              <Text style={[styles.cellVal, { color: textPrimary }]}>
                {summary.count} Nota
              </Text>
            </View>
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.queryRow}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              setSelectedCustomer(null);
              setQueryMode((m) => (m === 'top_menus' ? 'none' : 'top_menus'));
            }}
            style={[styles.queryBtn, queryMode === 'top_menus' && styles.queryBtnActive]}
          >
            <FontAwesome5 name="trophy" size={12} color={queryMode === 'top_menus' ? '#FFFFFF' : '#EAB308'} />
            <Text style={[styles.queryText, queryMode === 'top_menus' && styles.queryTextActive]}>
              Terlaris
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              setSelectedCustomer(null);
              setQueryMode((m) => (m === 'top_hutang' ? 'none' : 'top_hutang'));
            }}
            style={[styles.queryBtn, queryMode === 'top_hutang' && styles.queryBtnActive]}
          >
            <FontAwesome5 name="user-clock" size={12} color={queryMode === 'top_hutang' ? '#FFFFFF' : '#EF4444'} />
            <Text style={[styles.queryText, queryMode === 'top_hutang' && styles.queryTextActive]}>
              Hutang Terbanyak
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => {
              setSelectedCustomer(null);
              setQueryMode((m) => (m === 'pelanggan_setia' ? 'none' : 'pelanggan_setia'));
            }}
            style={[styles.queryBtn, queryMode === 'pelanggan_setia' && styles.queryBtnActive]}
          >
            <FontAwesome5 name="star" size={12} color={queryMode === 'pelanggan_setia' ? '#FFFFFF' : '#3B82F6'} />
            <Text style={[styles.queryText, queryMode === 'pelanggan_setia' && styles.queryTextActive]}>
              Pelanggan Setia
            </Text>
          </TouchableOpacity>
        </ScrollView>

        <Text style={[styles.sectionHeading, { color: textPrimary }]}>Rincian Transaksi</Text>

        {selectedCustomer ? (
          <View>
            <View style={styles.customerHeader}>
              <Text style={[styles.customerTitle, { color: textPrimary }]}>
                Pelanggan: {selectedCustomer.buyer}
              </Text>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setSelectedCustomer(null)}
                style={styles.backSubBtn}
              >
                <Text style={styles.backSubText}>Kembali</Text>
              </TouchableOpacity>
            </View>
            {customerFilteredTrx.map((trx) => (
              <TouchableOpacity
                key={trx.id}
                accessibilityRole="button"
                onPress={() => onSelectTrx(trx)}
                style={[styles.trxCard, { backgroundColor: cardBg }]}
              >
                <View style={styles.trxTop}>
                  <Text style={[styles.trxBuyer, { color: textPrimary }]}>{trx.buyer}</Text>
                  <Text style={[styles.trxTotal, { color: textPrimary }]}>{formatRupiah(trx.total)}</Text>
                </View>
                <Text style={styles.trxMeta}>
                  {trx.method} • {trx.items.length} Item • {trx.date}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        ) : filteredTrx.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: cardBg }]}>
            <FontAwesome5 name="receipt" size={28} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>Belum ada transaksi</Text>
            <Text style={styles.emptySub}>Pilih periode lain atau mulai jualan.</Text>
          </View>
        ) : queryMode === 'top_menus' ? (
          topMenus.map((m) => (
            <View key={m.name} style={[styles.rankCard, { backgroundColor: cardBg, borderLeftColor: '#EAB308' }]}>
              <Text style={[styles.rankTitle, { color: textPrimary }]}>{m.name}</Text>
              <Text style={styles.rankSub}>
                Terjual: {m.qty} porsi | Omzet: {formatRupiah(m.revenue)}
              </Text>
            </View>
          ))
        ) : queryMode === 'top_hutang' ? (
          topHutang.map((h) => (
            <TouchableOpacity
              key={h.buyer}
              accessibilityRole="button"
              onPress={() => setSelectedCustomer({ buyer: h.buyer, type: 'HUTANG' })}
              style={[styles.rankCard, { backgroundColor: cardBg, borderLeftColor: '#EF4444' }]}
            >
              <Text style={[styles.rankTitle, { color: textPrimary }]}>{h.buyer}</Text>
              <Text style={styles.rankSub}>
                Sisa: {formatRupiah(h.sisa)} | {h.count} Bon
              </Text>
            </TouchableOpacity>
          ))
        ) : queryMode === 'pelanggan_setia' ? (
          loyalCustomers.map((c) => (
            <TouchableOpacity
              key={c.buyer}
              accessibilityRole="button"
              onPress={() => setSelectedCustomer({ buyer: c.buyer, type: 'ALL' })}
              style={[styles.rankCard, { backgroundColor: cardBg, borderLeftColor: '#3B82F6' }]}
            >
              <Text style={[styles.rankTitle, { color: textPrimary }]}>{c.buyer}</Text>
              <Text style={styles.rankSub}>
                Transaksi: {c.count} kali | Belanja: {formatRupiah(c.total)}
              </Text>
            </TouchableOpacity>
          ))
        ) : (
          filteredTrx.map((trx) => {
            const borderLeftColor =
              trx.method === 'QRIS'
                ? '#3B82F6'
                : trx.method === 'HUTANG' || trx.remaining > 0
                  ? '#EF4444'
                  : '#22C55E';
            return (
              <TouchableOpacity
                key={trx.id}
                accessibilityRole="button"
                onPress={() => onSelectTrx(trx)}
                style={[styles.trxCard, { backgroundColor: cardBg, borderLeftColor }]}
              >
                <View style={styles.trxTop}>
                  <View style={styles.buyerWrap}>
                    <Text style={[styles.trxBuyer, { color: textPrimary }]}>{trx.buyer}</Text>
                    {trx.remaining > 0 ? (
                      <View style={styles.hutangBadge}>
                        <Text style={styles.hutangBadgeText}>
                          Hutang {formatRupiah(trx.remaining)}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                  <Text style={[styles.trxTotal, { color: textPrimary }]}>
                    {formatRupiah(trx.total)}
                  </Text>
                </View>
                <Text style={styles.trxMeta}>
                  {trx.method} • {trx.items.length} Item • {trx.date}
                </Text>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    backgroundColor: '#6B21A8',
    padding: 14,
    borderBottomLeftRadius: 18,
    borderBottomRightRadius: 18,
  },
  headerTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 4 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  pdfBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#7E22CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodRow: { gap: 8, paddingRight: 16 },
  periodPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#C084FC',
    backgroundColor: '#7E22CE',
  },
  periodPillActive: { backgroundColor: '#FFFFFF' },
  periodText: { fontSize: 12, fontWeight: '700', color: '#F3E8FF' },
  periodTextActive: { color: '#6B21A8' },
  scrollContent: { padding: 14, paddingBottom: 40 },
  summaryCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    marginBottom: 14,
  },
  summaryLabel: { fontSize: 11, fontWeight: '700', color: '#6B7280', marginBottom: 4 },
  summaryTotal: { fontSize: 26, fontWeight: '800', marginBottom: 14 },
  summaryGrid: {
    borderTopWidth: 1,
    paddingTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  summaryCell: { width: '46%' },
  cellLabel: { fontSize: 11, color: '#9CA3AF', fontWeight: '600' },
  cellVal: { fontSize: 14, fontWeight: '700', marginTop: 2 },
  queryRow: { gap: 8, marginBottom: 14, paddingRight: 16 },
  queryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  queryBtnActive: { backgroundColor: '#7E22CE', borderColor: '#7E22CE' },
  queryText: { fontSize: 12, fontWeight: '600', color: '#4B5563' },
  queryTextActive: { color: '#FFFFFF' },
  sectionHeading: { fontSize: 14, fontWeight: '700', marginBottom: 10 },
  customerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  customerTitle: { fontSize: 14, fontWeight: '700' },
  backSubBtn: { backgroundColor: '#E5E7EB', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  backSubText: { fontSize: 12, fontWeight: '700', color: '#374151' },
  emptyCard: {
    borderRadius: 12,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#D1D5DB',
    padding: 28,
    alignItems: 'center',
  },
  emptyTitle: { fontWeight: '700', color: '#9CA3AF', marginTop: 8 },
  emptySub: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  rankCard: {
    borderRadius: 12,
    borderLeftWidth: 4,
    padding: 12,
    marginBottom: 8,
  },
  rankTitle: { fontSize: 14, fontWeight: '700' },
  rankSub: { fontSize: 12, color: '#6B7280', marginTop: 2 },
  trxCard: {
    borderRadius: 12,
    borderLeftWidth: 4,
    padding: 12,
    marginBottom: 8,
    borderLeftColor: '#22C55E',
  },
  trxTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  buyerWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 },
  trxBuyer: { fontWeight: '700', fontSize: 14 },
  hutangBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  hutangBadgeText: { fontSize: 10, fontWeight: '700', color: '#DC2626' },
  trxTotal: { fontWeight: '800', fontSize: 14 },
  trxMeta: { fontSize: 11, color: '#6B7280' },
});
