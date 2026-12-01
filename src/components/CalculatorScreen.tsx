import React, { useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import type { ManualSessionItem } from '../types/pos';
import { formatRupiah } from '../utils/posLogic';

interface CalculatorScreenProps {
  darkMode: boolean;
  onFinishToCart: (items: ManualSessionItem[]) => void;
  onBack: () => void;
}

export default function CalculatorScreen({
  darkMode,
  onFinishToCart,
  onBack,
}: CalculatorScreenProps) {
  const [calcValue, setCalcValue] = useState('0');
  const [items, setItems] = useState<ManualSessionItem[]>([]);
  const [noteModalOpen, setNoteModalOpen] = useState(false);
  const [noteInput, setNoteInput] = useState('');

  const append = (digit: string) => {
    setCalcValue((prev) => (prev === '0' ? (digit === '00' ? '0' : digit) : prev + digit));
  };

  const clear = () => setCalcValue('0');

  const backspace = () => {
    setCalcValue((prev) => (prev.length > 1 ? prev.slice(0, -1) : '0'));
  };

  const openAddNote = () => {
    const num = parseInt(calcValue, 10);
    if (!num || num <= 0) return;
    setNoteInput('');
    setNoteModalOpen(true);
  };

  const confirmAdd = () => {
    const price = parseInt(calcValue, 10) || 0;
    if (price <= 0) return;
    setItems((prev) => [
      { id: String(Date.now()), name: noteInput.trim() || 'Item Manual', price },
      ...prev,
    ]);
    setCalcValue('0');
    setNoteModalOpen(false);
  };

  const manualTotal = items.reduce((sum, i) => sum + i.price, 0);
  const bg = darkMode ? '#1F2937' : '#F3F4F6';
  const cardBg = darkMode ? '#374151' : '#FFFFFF';
  const textPrimary = darkMode ? '#F9FAFB' : '#1F2937';
  const borderCol = darkMode ? '#4B5563' : '#E5E7EB';

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <View style={[styles.header, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Tutup Kasir Manual"
          onPress={onBack}
          style={styles.closeBtn}
        >
          <FontAwesome5 name="times" size={20} color={textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { color: textPrimary }]}>Kasir Manual</Text>
      </View>

      <View style={styles.body}>
        <ScrollView style={[styles.historyBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          {items.length === 0 ? (
            <Text style={styles.emptyText}>Belum ada item manual</Text>
          ) : (
            items.map((item) => (
              <View key={item.id} style={[styles.historyRow, { borderBottomColor: borderCol }]}>
                <Text style={[styles.historyName, { color: textPrimary }]}>{item.name}</Text>
                <Text style={[styles.historyPrice, { color: textPrimary }]}>
                  {formatRupiah(item.price)}
                </Text>
              </View>
            ))
          )}
        </ScrollView>

        <View style={[styles.displayBox, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={styles.displayLabel}>Input Harga Baru</Text>
          <Text style={[styles.displayNum, { color: textPrimary }]}>
            {parseInt(calcValue, 10).toLocaleString('id-ID')}
          </Text>
        </View>

        <View style={styles.keypad}>
          <View style={styles.keyRow}>
            {['7', '8', '9'].map((k) => (
              <TouchableOpacity
                key={k}
                accessibilityRole="button"
                onPress={() => append(k)}
                style={[styles.keyBtn, { backgroundColor: cardBg, borderColor: borderCol }]}
              >
                <Text style={[styles.keyText, { color: textPrimary }]}>{k}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Clear"
              onPress={clear}
              style={[styles.keyBtn, { backgroundColor: '#FEF2F2', borderColor: '#FECACA' }]}
            >
              <Text style={[styles.keyText, { color: '#EF4444' }]}>C</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.keyRow}>
            {['4', '5', '6'].map((k) => (
              <TouchableOpacity
                key={k}
                accessibilityRole="button"
                onPress={() => append(k)}
                style={[styles.keyBtn, { backgroundColor: cardBg, borderColor: borderCol }]}
              >
                <Text style={[styles.keyText, { color: textPrimary }]}>{k}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Hapus angka"
              onPress={backspace}
              style={[styles.keyBtn, { backgroundColor: cardBg, borderColor: borderCol }]}
            >
              <FontAwesome5 name="backspace" size={18} color="#F97316" />
            </TouchableOpacity>
          </View>

          <View style={styles.bottomRowsWrap}>
            <View style={styles.leftNums}>
              <View style={styles.keyRow}>
                {['1', '2', '3'].map((k) => (
                  <TouchableOpacity
                    key={k}
                    accessibilityRole="button"
                    onPress={() => append(k)}
                    style={[styles.keyBtn, { backgroundColor: cardBg, borderColor: borderCol }]}
                  >
                    <Text style={[styles.keyText, { color: textPrimary }]}>{k}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <View style={styles.keyRow}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => append('0')}
                  style={[styles.keyBtn, { flex: 2, backgroundColor: cardBg, borderColor: borderCol }]}
                >
                  <Text style={[styles.keyText, { color: textPrimary }]}>0</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => append('00')}
                  style={[styles.keyBtn, { backgroundColor: cardBg, borderColor: borderCol }]}
                >
                  <Text style={[styles.keyText, { color: textPrimary }]}>00</Text>
                </TouchableOpacity>
              </View>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Tambah ke Daftar Manual"
              onPress={openAddNote}
              style={styles.addBtn}
            >
              <FontAwesome5 name="plus" size={18} color="#2563EB" />
              <Text style={styles.addBtnLabel}>ADD</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {items.length > 0 ? (
        <View style={[styles.footer, { backgroundColor: cardBg, borderTopColor: borderCol }]}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Masuk Keranjang"
            onPress={() => {
              onFinishToCart(items);
              setItems([]);
            }}
            style={styles.finishBtn}
          >
            <Text style={styles.finishText}>Masuk Keranjang</Text>
            <Text style={styles.finishTotal}>{formatRupiah(manualTotal)}</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      <Modal visible={noteModalOpen} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Keterangan Item</Text>
            <Text style={styles.modalSub}>Item apa ini? (opsional)</Text>
            <TextInput
              accessibilityLabel="Keterangan Item Manual"
              placeholder="Contoh: Ongkir / Tambahan"
              value={noteInput}
              onChangeText={setNoteInput}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setNoteModalOpen(false)}
                style={[styles.modalBtn, { backgroundColor: '#E5E7EB' }]}
              >
                <Text style={{ fontWeight: '700', color: '#374151' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Konfirmasi Item Manual"
                onPress={confirmAdd}
                style={[styles.modalBtn, { backgroundColor: '#2563EB' }]}
              >
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>Tambah</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderBottomWidth: 1,
  },
  closeBtn: { padding: 4 },
  headerTitle: { fontSize: 18, fontWeight: '700' },
  body: { flex: 1, padding: 12, gap: 10 },
  historyBox: { flex: 1, borderRadius: 10, borderWidth: 1, padding: 10 },
  emptyText: { textAlign: 'center', color: '#9CA3AF', fontSize: 12, marginTop: 18 },
  historyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  historyName: { fontSize: 13 },
  historyPrice: { fontSize: 13, fontWeight: '700' },
  displayBox: { borderRadius: 12, borderWidth: 1, padding: 12, alignItems: 'flex-end' },
  displayLabel: { fontSize: 10, color: '#9CA3AF' },
  displayNum: { fontSize: 28, fontWeight: '800' },
  keypad: { gap: 8 },
  keyRow: { flexDirection: 'row', gap: 8 },
  keyBtn: {
    flex: 1,
    height: 54,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  keyText: { fontSize: 20, fontWeight: '700' },
  bottomRowsWrap: { flexDirection: 'row', gap: 8 },
  leftNums: { flex: 3, gap: 8 },
  addBtn: {
    flex: 1,
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: '#93C5FD',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  addBtnLabel: { fontSize: 11, fontWeight: '800', color: '#2563EB' },
  footer: { padding: 12, borderTopWidth: 1 },
  finishBtn: {
    backgroundColor: '#16A34A',
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  finishText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  finishTotal: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', maxWidth: 340, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#111827' },
  modalSub: { fontSize: 12, color: '#6B7280', marginBottom: 10 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 14,
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', gap: 8 },
  modalBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
});
