import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import type { TransactionRecord } from '../types/pos';
import { formatRupiah } from '../utils/posLogic';

interface TableScreenProps {
  transactions: TransactionRecord[];
  darkMode: boolean;
  onSelectTrx: (trx: TransactionRecord) => void;
  onExportCsv: () => void;
  onBack: () => void;
}

export default function TableScreen({
  transactions,
  darkMode,
  onSelectTrx,
  onExportCsv,
  onBack,
}: TableScreenProps) {
  const bg = darkMode ? '#1F2937' : '#F9FAFB';
  const cardBg = darkMode ? '#374151' : '#FFFFFF';
  const textPrimary = darkMode ? '#F9FAFB' : '#1F2937';
  const borderCol = darkMode ? '#4B5563' : '#E5E7EB';

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={onBack}
            style={styles.backBtn}
          >
            <FontAwesome5 name="arrow-left" size={18} color="#FFFFFF" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Buku Besar Transaksi</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Ekspor CSV"
          onPress={onExportCsv}
          style={styles.exportBtn}
        >
          <FontAwesome5 name="file-csv" size={14} color="#FFFFFF" />
          <Text style={styles.exportText}>CSV</Text>
        </TouchableOpacity>
      </View>

      <ScrollView horizontal contentContainerStyle={styles.hScroll}>
        <ScrollView contentContainerStyle={styles.vScroll}>
          <View style={[styles.tableBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
            <View style={[styles.thead, { borderBottomColor: borderCol }]}>
              <Text style={[styles.th, { width: 40 }]}>No</Text>
              <Text style={[styles.th, { width: 120 }]}>Tanggal</Text>
              <Text style={[styles.th, { width: 120 }]}>Pelanggan</Text>
              <Text style={[styles.th, { width: 180 }]}>Item Dibeli</Text>
              <Text style={[styles.th, { width: 110, textAlign: 'right' }]}>Total</Text>
              <Text style={[styles.th, { width: 110, textAlign: 'center' }]}>Status</Text>
            </View>

            {transactions.length === 0 ? (
              <Text style={styles.emptyText}>Belum ada data transaksi.</Text>
            ) : (
              transactions.map((trx, idx) => (
                <TouchableOpacity
                  key={trx.id}
                  accessibilityRole="button"
                  onPress={() => onSelectTrx(trx)}
                  style={[styles.trow, { borderBottomColor: borderCol }]}
                >
                  <Text style={[styles.td, { width: 40, color: '#6B7280' }]}>{idx + 1}</Text>
                  <Text style={[styles.td, { width: 120, color: textPrimary }]}>{trx.date}</Text>
                  <Text style={[styles.td, { width: 120, fontWeight: '700', color: textPrimary }]}>
                    {trx.buyer}
                  </Text>
                  <View style={{ width: 180 }}>
                    {trx.items.map((item, i) => (
                      <Text key={`${item.id}_${i}`} style={[styles.itemLine, { color: textPrimary }]}>
                        • {item.name} (x{item.qty})
                      </Text>
                    ))}
                  </View>
                  <Text style={[styles.td, { width: 110, textAlign: 'right', fontWeight: '800', color: textPrimary }]}>
                    {formatRupiah(trx.total)}
                  </Text>
                  <View style={{ width: 110, alignItems: 'center' }}>
                    {trx.remaining > 0 ? (
                      <View style={styles.hutangBadge}>
                        <Text style={styles.hutangText}>HUTANG {formatRupiah(trx.remaining)}</Text>
                      </View>
                    ) : (
                      <View style={styles.lunasBadge}>
                        <Text style={styles.lunasText}>LUNAS</Text>
                      </View>
                    )}
                  </View>
                </TouchableOpacity>
              ))
            )}
          </View>
        </ScrollView>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    backgroundColor: '#047857',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 4 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  exportBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#065F46',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  exportText: { color: '#FFFFFF', fontWeight: '700', fontSize: 12 },
  hScroll: { padding: 14 },
  vScroll: { paddingBottom: 40 },
  tableBox: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  thead: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
  },
  th: { fontSize: 11, fontWeight: '800', color: '#4B5563', textTransform: 'uppercase' },
  emptyText: { padding: 20, textAlign: 'center', color: '#9CA3AF', fontStyle: 'italic' },
  trow: {
    flexDirection: 'row',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  td: { fontSize: 12 },
  itemLine: { fontSize: 11 },
  lunasBadge: { backgroundColor: '#DCFCE7', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  lunasText: { color: '#15803D', fontSize: 10, fontWeight: '800' },
  hutangBadge: { backgroundColor: '#FEE2E2', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 },
  hutangText: { color: '#B91C1C', fontSize: 10, fontWeight: '800' },
});
