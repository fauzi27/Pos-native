import React, { useMemo, useState } from 'react';
import {
  Image,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import type { CartItem, CategoryItem, MenuItem, MenuSortMode, ViewId } from '../types/pos';
import { calculateCartTotal, filterMenus, formatRupiah } from '../utils/posLogic';

interface CashierScreenProps {
  menus: MenuItem[];
  categories: CategoryItem[];
  cart: CartItem[];
  buyerName: string;
  editingTransactionId: string | null;
  darkMode: boolean;
  onChangeBuyerName: (val: string) => void;
  onAddToCart: (menu: MenuItem) => void;
  onUpdateQty: (index: number, delta: number) => void;
  onClearCart: () => void;
  onShowBill: () => void;
  onNavigate: (view: ViewId) => void;
}

const SORT_LABELS: Record<MenuSortMode, string> = {
  default: 'Default',
  name_asc: 'Nama A-Z',
  price_high: 'Termahal',
  price_low: 'Termurah',
  stock_low: 'Stok Rendah',
  stock_high: 'Stok Tinggi',
};

export default function CashierScreen({
  menus,
  categories,
  cart,
  buyerName,
  editingTransactionId,
  darkMode,
  onChangeBuyerName,
  onAddToCart,
  onUpdateQty,
  onClearCart,
  onShowBill,
  onNavigate,
}: CashierScreenProps) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<MenuSortMode>('default');

  const filtered = useMemo(
    () => filterMenus(menus, selectedCat, search, sortMode),
    [menus, selectedCat, search, sortMode]
  );

  const total = useMemo(() => calculateCartTotal(cart), [cart]);

  const cycleSort = () => {
    const order: MenuSortMode[] = ['default', 'name_asc', 'price_high', 'price_low'];
    const idx = order.indexOf(sortMode);
    setSortMode(order[(idx + 1) % order.length]);
  };

  const bg = darkMode ? '#1F2937' : '#F9FAFB';
  const cardBg = darkMode ? '#374151' : '#FFFFFF';
  const textPrimary = darkMode ? '#F9FAFB' : '#1F2937';
  const borderCol = darkMode ? '#4B5563' : '#E5E7EB';

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      {editingTransactionId ? (
        <View style={styles.editBanner}>
          <Text style={styles.editBannerText}>MODE EDIT TRANSAKSI</Text>
        </View>
      ) : null}

      <View style={[styles.header, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <View style={styles.topBar}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Kembali ke Lobi"
            onPress={() => onNavigate('view-lobby')}
            style={styles.iconBtn}
          >
            <FontAwesome5 name="home" size={18} color={textPrimary} />
          </TouchableOpacity>
          <View style={styles.topRight}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={`Urutkan ${SORT_LABELS[sortMode]}`}
              onPress={cycleSort}
              style={[styles.chipBtn, { borderColor: borderCol }]}
            >
              <FontAwesome5 name="sort" size={12} color={textPrimary} />
              <Text style={[styles.chipBtnText, { color: textPrimary }]}>
                {SORT_LABELS[sortMode]}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Buka Kasir Manual"
              onPress={() => onNavigate('view-calculator')}
              style={styles.calcShortcut}
            >
              <FontAwesome5 name="calculator" size={14} color="#0D9488" />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catRow}
        >
          <TouchableOpacity
            accessibilityRole="button"
            onPress={() => setSelectedCat('all')}
            style={[styles.catPill, selectedCat === 'all' && styles.catPillActive]}
          >
            <Text style={[styles.catPillText, selectedCat === 'all' && styles.catPillTextActive]}>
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
                <Text style={[styles.catPillText, active && styles.catPillTextActive]}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <TextInput
          accessibilityLabel="Cari nama menu"
          placeholder="Cari nama menu..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
          style={[styles.searchInput, { color: textPrimary, borderColor: borderCol }]}
        />
      </View>

      <ScrollView style={styles.gridScroll} contentContainerStyle={styles.gridContent}>
        {filtered.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyText}>
              Belum ada menu. Tambahkan menu di Kelola Menu.
            </Text>
          </View>
        ) : (
          <View style={styles.menuGrid}>
            {filtered.map((item) => (
              <TouchableOpacity
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={`Tambah ${item.name} ${formatRupiah(item.price)}`}
                onPress={() => onAddToCart(item)}
                style={[styles.menuCard, { backgroundColor: cardBg, borderColor: borderCol }]}
              >
                {item.image ? (
                  <Image source={{ uri: item.image }} style={styles.menuImg} />
                ) : (
                  <View style={styles.menuIconWrap}>
                    <FontAwesome5
                      name={(item.icon || 'utensils').replace(/^fa-/, '')}
                      size={20}
                      color={darkMode ? '#D1D5DB' : '#374151'}
                    />
                  </View>
                )}
                <Text style={[styles.menuName, { color: textPrimary }]} numberOfLines={2}>
                  {item.name}
                </Text>
                <View style={styles.menuFooter}>
                  <Text style={styles.menuPrice}>{formatRupiah(item.price)}</Text>
                  <Text
                    style={[
                      styles.menuStock,
                      item.stock < 5 ? styles.menuStockLow : undefined,
                    ]}
                  >
                    Stok: {item.stock ?? 0}
                  </Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>

      <View style={[styles.cartSheet, { backgroundColor: cardBg, borderTopColor: borderCol }]}>
        <View style={[styles.buyerBar, { borderBottomColor: borderCol }]}>
          <FontAwesome5 name="user-circle" size={16} color="#9CA3AF" />
          <TextInput
            accessibilityLabel="Nama Pelanggan"
            placeholder="Nama Pelanggan..."
            placeholderTextColor="#9CA3AF"
            value={buyerName}
            onChangeText={onChangeBuyerName}
            style={[styles.buyerInput, { color: textPrimary }]}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Reset Keranjang"
            onPress={onClearCart}
            style={styles.resetBtn}
          >
            <FontAwesome5 name="trash-alt" size={12} color="#EF4444" />
            <Text style={styles.resetText}>Reset</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.cartList}>
          {cart.length === 0 ? (
            <Text style={styles.emptyCart}>Belum ada pesanan</Text>
          ) : (
            cart.map((item, idx) => (
              <View key={`${item.id}_${idx}`} style={[styles.cartRow, { borderColor: borderCol }]}>
                <View style={styles.cartInfo}>
                  <Text style={[styles.cartName, { color: textPrimary }]}>{item.name}</Text>
                  <Text style={styles.cartSub}>
                    {item.qty} x {formatRupiah(item.price)}
                  </Text>
                </View>
                <View style={styles.cartActions}>
                  <Text style={[styles.cartSubtotal, { color: textPrimary }]}>
                    {formatRupiah(item.price * item.qty)}
                  </Text>
                  <View style={styles.qtyBox}>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`Kurangi ${item.name}`}
                      onPress={() => onUpdateQty(idx, -1)}
                      style={styles.qtyBtn}
                    >
                      <Text style={styles.qtyMinus}>-</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`Tambah ${item.name}`}
                      onPress={() => onUpdateQty(idx, 1)}
                      style={styles.qtyBtn}
                    >
                      <Text style={styles.qtyPlus}>+</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            ))
          )}
        </ScrollView>

        <View style={styles.payBar}>
          <View>
            <Text style={styles.totalLabel}>Total Tagihan</Text>
            <Text style={styles.totalAmount}>{formatRupiah(total)}</Text>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel={editingTransactionId ? 'Simpan Revisi' : 'Bayar'}
            onPress={onShowBill}
            style={[
              styles.payBtn,
              editingTransactionId ? styles.payBtnEdit : undefined,
            ]}
          >
            <Text style={styles.payBtnText}>
              {editingTransactionId ? 'Simpan Revisi' : 'Bayar'}
            </Text>
            <FontAwesome5 name="chevron-right" size={11} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  editBanner: { backgroundColor: '#F59E0B', paddingVertical: 4, alignItems: 'center' },
  editBannerText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800', letterSpacing: 1 },
  header: { borderBottomWidth: 1, paddingBottom: 8 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  iconBtn: { padding: 6 },
  topRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  chipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  chipBtnText: { fontSize: 12, fontWeight: '700' },
  calcShortcut: {
    borderWidth: 1,
    borderColor: '#99F6E4',
    backgroundColor: '#F0FDFA',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  catRow: { paddingHorizontal: 12, gap: 8, paddingVertical: 6 },
  catPill: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  catPillActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catPillText: { fontSize: 12, fontWeight: '600', color: '#4B5563' },
  catPillTextActive: { color: '#FFFFFF' },
  searchInput: {
    marginHorizontal: 12,
    marginTop: 4,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 13,
  },
  gridScroll: { flex: 1 },
  gridContent: { padding: 10, paddingBottom: 20 },
  emptyWrap: { paddingVertical: 40, alignItems: 'center' },
  emptyText: { fontSize: 12, color: '#9CA3AF' },
  menuGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  menuCard: {
    width: '31.5%',
    minHeight: 124,
    borderRadius: 10,
    borderWidth: 1,
    padding: 8,
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  menuImg: { width: 44, height: 44, borderRadius: 22, marginBottom: 4 },
  menuIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(156,163,175,0.15)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  menuName: { fontSize: 11, fontWeight: '700', textAlign: 'center' },
  menuFooter: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: 'rgba(156,163,175,0.2)',
    paddingTop: 4,
    alignItems: 'center',
  },
  menuPrice: { fontSize: 11, fontWeight: '800', color: '#2563EB' },
  menuStock: { fontSize: 10, color: '#9CA3AF' },
  menuStockLow: { color: '#EF4444', fontWeight: '700' },
  cartSheet: {
    height: '38%',
    borderTopWidth: 1,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    elevation: 10,
  },
  buyerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderBottomWidth: 1,
    gap: 8,
  },
  buyerInput: { flex: 1, fontSize: 13, fontWeight: '700', paddingVertical: 4 },
  resetBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },
  resetText: { fontSize: 11, fontWeight: '700', color: '#EF4444' },
  cartList: { flex: 1, paddingHorizontal: 12, paddingTop: 6 },
  emptyCart: { textAlign: 'center', color: '#9CA3AF', fontSize: 12, marginTop: 16, fontStyle: 'italic' },
  cartRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
  },
  cartInfo: { flex: 1 },
  cartName: { fontSize: 12, fontWeight: '700' },
  cartSub: { fontSize: 10, color: '#6B7280' },
  cartActions: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  cartSubtotal: { fontSize: 12, fontWeight: '700' },
  qtyBox: { flexDirection: 'row', backgroundColor: '#F3F4F6', borderRadius: 6 },
  qtyBtn: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
  qtyMinus: { color: '#EF4444', fontWeight: '800', fontSize: 16 },
  qtyPlus: { color: '#2563EB', fontWeight: '800', fontSize: 16 },
  payBar: {
    backgroundColor: '#1F2937',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  totalLabel: { fontSize: 10, color: '#9CA3AF' },
  totalAmount: { fontSize: 18, fontWeight: '800', color: '#FACC15' },
  payBtn: {
    backgroundColor: '#22C55E',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 10,
  },
  payBtnEdit: { backgroundColor: '#EAB308' },
  payBtnText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
});
