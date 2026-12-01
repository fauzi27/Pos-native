import React, { useMemo, useState } from 'react';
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
import type { CategoryItem, MenuItem, MenuSortMode } from '../types/pos';
import { filterMenus } from '../utils/posLogic';

interface StockScreenProps {
  menus: MenuItem[];
  categories: CategoryItem[];
  darkMode: boolean;
  onUpdateStock: (menuId: string, newStock: number) => void;
  onBack: () => void;
}

export default function StockScreen({
  menus,
  categories,
  darkMode,
  onUpdateStock,
  onBack,
}: StockScreenProps) {
  const [search, setSearch] = useState('');
  const [selectedCat, setSelectedCat] = useState('all');
  const [sortMode, setSortMode] = useState<MenuSortMode>('default');
  const [modalTarget, setModalTarget] = useState<{
    item: MenuItem;
    mode: 'add' | 'sub' | 'set';
  } | null>(null);
  const [qtyInput, setQtyInput] = useState('');

  const filtered = useMemo(
    () => filterMenus(menus, selectedCat, search, sortMode),
    [menus, selectedCat, search, sortMode]
  );

  const cycleSort = () => {
    const order: MenuSortMode[] = ['default', 'name_asc', 'stock_low', 'stock_high'];
    const idx = order.indexOf(sortMode);
    setSortMode(order[(idx + 1) % order.length]);
  };

  const sortLabel =
    sortMode === 'name_asc'
      ? 'Nama A-Z'
      : sortMode === 'stock_low'
        ? 'Stok Rendah'
        : sortMode === 'stock_high'
          ? 'Stok Tinggi'
          : 'Default';

  const bg = darkMode ? '#1F2937' : '#F3F4F6';
  const cardBg = darkMode ? '#374151' : '#FFFFFF';
  const textPrimary = darkMode ? '#F9FAFB' : '#1F2937';
  const borderCol = darkMode ? '#4B5563' : '#E5E7EB';

  const confirmStockEdit = () => {
    if (!modalTarget) return;
    const qty = parseInt(qtyInput, 10);
    if (Number.isNaN(qty)) return;
    const current = modalTarget.item.stock ?? 0;
    let next = current;
    if (modalTarget.mode === 'add') next = current + qty;
    else if (modalTarget.mode === 'sub') next = current - qty;
    else next = qty;
    onUpdateStock(modalTarget.item.id, next);
    setModalTarget(null);
    setQtyInput('');
  };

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
            <Text style={styles.headerTitle}>Manajemen Stok</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={cycleSort}
            style={styles.sortBtn}
          >
            <FontAwesome5 name="sort" size={12} color="#374151" />
            <Text style={styles.sortBtnText}>{sortLabel}</Text>
          </TouchableOpacity>
        </View>

        <TextInput
          accessibilityLabel="Cari stok menu"
          placeholder="Cari nama menu..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
          style={styles.searchInput}
        />

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setSelectedCat('all')}
            style={[styles.catPill, selectedCat === 'all' && styles.catPillActive]}
          >
            <Text style={[styles.catText, selectedCat === 'all' && styles.catTextActive]}>
              Semua
            </Text>
          </TouchableOpacity>
          {categories.map((cat) => {
            const key = cat.name.toLowerCase();
            const active = selectedCat === key;
            return (
              <TouchableOpacity
                key={cat.uid}
                accessibilityRole="button"
                onPress={() => setSelectedCat(key)}
                style={[styles.catPill, active && styles.catPillActive]}
              >
                <Text style={[styles.catText, active && styles.catTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView contentContainerStyle={styles.listContent}>
        {filtered.length === 0 ? (
          <Text style={styles.emptyText}>Menu tidak ditemukan</Text>
        ) : (
          filtered.map((item) => (
            <View
              key={item.id}
              style={[styles.rowCard, { backgroundColor: cardBg, borderColor: borderCol }]}
            >
              <View>
                <Text style={[styles.itemName, { color: textPrimary }]}>{item.name}</Text>
                <Text style={styles.itemCat}>{item.category}</Text>
              </View>
              <View style={styles.stockControls}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Kurangi stok ${item.name}`}
                  onPress={() => {
                    setQtyInput('1');
                    setModalTarget({ item, mode: 'sub' });
                  }}
                  style={styles.subBtn}
                >
                  <Text style={styles.subBtnText}>-</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Atur stok ${item.name}`}
                  onPress={() => {
                    setQtyInput(String(item.stock ?? 0));
                    setModalTarget({ item, mode: 'set' });
                  }}
                  style={styles.valBtn}
                >
                  <Text style={styles.valBtnText}>{item.stock ?? 0}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={`Tambah stok ${item.name}`}
                  onPress={() => {
                    setQtyInput('1');
                    setModalTarget({ item, mode: 'add' });
                  }}
                  style={styles.addBtn}
                >
                  <Text style={styles.addBtnText}>+</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <Modal visible={Boolean(modalTarget)} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>
              {modalTarget?.mode === 'add'
                ? 'Tambah Stok'
                : modalTarget?.mode === 'sub'
                  ? 'Kurangi Stok'
                  : 'Atur Stok Baru'}
            </Text>
            <Text style={styles.modalSub}>{modalTarget?.item.name}</Text>
            <TextInput
              accessibilityLabel="Jumlah Stok"
              keyboardType="numeric"
              value={qtyInput}
              onChangeText={setQtyInput}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setModalTarget(null)}
                style={[styles.modalBtn, { backgroundColor: '#E5E7EB' }]}
              >
                <Text style={{ fontWeight: '700', color: '#374151' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Simpan Stok"
                onPress={confirmStockEdit}
                style={[styles.modalBtn, { backgroundColor: '#4338CA' }]}
              >
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>Simpan</Text>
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
  header: { backgroundColor: '#4338CA', padding: 14 },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 4 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  sortBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F9FAFB',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  sortBtnText: { fontSize: 11, fontWeight: '700', color: '#374151' },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
    color: '#111827',
    marginBottom: 10,
  },
  catRow: { gap: 8 },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: '#FFFFFF',
  },
  catPillActive: { backgroundColor: '#2563EB' },
  catText: { fontSize: 12, fontWeight: '600', color: '#4B5563' },
  catTextActive: { color: '#FFFFFF' },
  listContent: { padding: 14, gap: 8, paddingBottom: 40 },
  emptyText: { textAlign: 'center', color: '#9CA3AF', marginTop: 24, fontSize: 12 },
  rowCard: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemName: { fontWeight: '700', fontSize: 14 },
  itemCat: { fontSize: 11, color: '#9CA3AF', marginTop: 2 },
  stockControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  subBtnText: { color: '#DC2626', fontWeight: '800', fontSize: 18 },
  valBtn: {
    minWidth: 44,
    height: 34,
    paddingHorizontal: 8,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#F9FAFB',
    justifyContent: 'center',
    alignItems: 'center',
  },
  valBtnText: { fontWeight: '700', fontSize: 14, color: '#374151' },
  addBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    backgroundColor: '#DCFCE7',
    justifyContent: 'center',
    alignItems: 'center',
  },
  addBtnText: { color: '#16A34A', fontWeight: '800', fontSize: 18 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', maxWidth: 340, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18 },
  modalTitle: { fontSize: 17, fontWeight: '800', color: '#111827' },
  modalSub: { fontSize: 12, color: '#6B7280', marginBottom: 10 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
  },
  modalActions: { flexDirection: 'row', gap: 8 },
  modalBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
});
