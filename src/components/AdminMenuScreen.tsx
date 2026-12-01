import React, { useMemo, useState } from 'react';
import {
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import type { CategoryItem, MenuItem, MenuSortMode } from '../types/pos';
import { filterMenus, formatRupiah } from '../utils/posLogic';

interface AdminMenuScreenProps {
  menus: MenuItem[];
  categories: CategoryItem[];
  darkMode: boolean;
  onAddCategory: (name: string) => void;
  onDeleteCategory: (uid: string) => void;
  onAddMenu: (item: Omit<MenuItem, 'id'>) => void;
  onUpdateMenu: (id: string, patch: Partial<MenuItem>) => void;
  onDeleteMenu: (id: string) => void;
  onSeedDefaults: () => void;
  onBack: () => void;
}

export default function AdminMenuScreen({
  menus,
  categories,
  darkMode,
  onAddCategory,
  onDeleteCategory,
  onAddMenu,
  onUpdateMenu,
  onDeleteMenu,
  onSeedDefaults,
  onBack,
}: AdminMenuScreenProps) {
  const [selectedCat, setSelectedCat] = useState('all');
  const [search, setSearch] = useState('');
  const [sortMode, setSortMode] = useState<MenuSortMode>('default');

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newStock, setNewStock] = useState('100');
  const [newImage, setNewImage] = useState<string | undefined>(undefined);

  const [catPromptOpen, setCatPromptOpen] = useState(false);
  const [catNameInput, setCatNameInput] = useState('');
  const [delCatModalOpen, setDelCatModalOpen] = useState(false);

  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editName, setEditName] = useState('');
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');
  const [editCat, setEditCat] = useState('makanan');
  const [editImg, setEditImg] = useState<string | undefined>(undefined);

  const filtered = useMemo(
    () => filterMenus(menus, selectedCat, search, sortMode),
    [menus, selectedCat, search, sortMode]
  );

  const pickImage = async (onPicked: (uri: string) => void) => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.5,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      const uri = asset.base64
        ? `data:image/jpeg;base64,${asset.base64}`
        : asset.uri;
      onPicked(uri);
    }
  };

  const handleSaveNew = () => {
    const price = parseInt(newPrice, 10);
    if (!newName.trim() || Number.isNaN(price)) return;
    const cat = selectedCat === 'all' ? 'makanan' : selectedCat;
    let icon = 'utensils';
    let color = '#FFFFFF';
    if (cat.includes('minum')) {
      icon = 'glass-whiskey';
      color = '#EFF6FF';
    } else if (cat.includes('camil')) {
      icon = 'bread-slice';
      color = '#FEFCE8';
    }

    onAddMenu({
      name: newName.trim(),
      price,
      category: cat,
      icon,
      color,
      stock: parseInt(newStock, 10) || 0,
      favorite: false,
      image: newImage,
    });

    setNewName('');
    setNewPrice('');
    setNewStock('100');
    setNewImage(undefined);
  };

  const openEdit = (item: MenuItem) => {
    setEditingItem(item);
    setEditName(item.name);
    setEditPrice(String(item.price));
    setEditStock(String(item.stock ?? 0));
    setEditCat(item.category || 'makanan');
    setEditImg(item.image);
  };

  const saveEdit = () => {
    if (!editingItem) return;
    const price = parseInt(editPrice, 10);
    if (!editName.trim() || Number.isNaN(price)) return;
    onUpdateMenu(editingItem.id, {
      name: editName.trim(),
      price,
      stock: parseInt(editStock, 10) || 0,
      category: editCat,
      image: editImg,
    });
    setEditingItem(null);
  };

  const cycleSort = () => {
    const order: MenuSortMode[] = ['default', 'name_asc', 'price_high', 'price_low'];
    setSortMode(order[(order.indexOf(sortMode) + 1) % order.length]);
  };

  const bg = darkMode ? '#1F2937' : '#F3F4F6';
  const cardBg = darkMode ? '#374151' : '#FFFFFF';
  const textPrimary = darkMode ? '#F9FAFB' : '#1F2937';
  const borderCol = darkMode ? '#4B5563' : '#E5E7EB';

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <View style={[styles.topBar, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <View style={styles.topLeft}>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Kembali"
            onPress={onBack}
            style={styles.backBtn}
          >
            <FontAwesome5 name="arrow-left" size={18} color={textPrimary} />
          </TouchableOpacity>
          <Text style={[styles.topTitle, { color: textPrimary }]}>Kelola Menu</Text>
        </View>
        <View style={styles.topRight}>
          <TouchableOpacity accessibilityRole="button" onPress={cycleSort} style={styles.smallBtn}>
            <FontAwesome5 name="sort" size={12} color="#4B5563" />
            <Text style={styles.smallBtnText}>
              {sortMode === 'default' ? 'Default' : sortMode === 'name_asc' ? 'A-Z' : 'Harga'}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Isi Menu Default"
            onPress={onSeedDefaults}
            style={styles.defaultBtn}
          >
            <FontAwesome5 name="magic" size={11} color="#2563EB" />
            <Text style={styles.defaultBtnText}>Default</Text>
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={[styles.formCard, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.sectionTitle, { color: textPrimary }]}>Tambah / Edit Menu</Text>

          <View style={styles.catManageRow}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Tambah Kategori"
              onPress={() => setCatPromptOpen(true)}
              style={styles.catAddIcon}
            >
              <FontAwesome5 name="plus" size={12} color="#16A34A" />
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Hapus Kategori"
              onPress={() => setDelCatModalOpen(true)}
              style={styles.catDelIcon}
            >
              <FontAwesome5 name="times" size={12} color="#DC2626" />
            </TouchableOpacity>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catPills}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setSelectedCat('all')}
                style={[styles.catPill, selectedCat === 'all' && styles.catPillActive]}
              >
                <Text style={[styles.catText, selectedCat === 'all' && styles.catTextActive]}>Semua</Text>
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
                    <Text style={[styles.catText, active && styles.catTextActive]}>{cat.name}</Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>

          <TextInput
            accessibilityLabel="Nama Menu Baru"
            placeholder="Nama Menu (ex: Mie Setan)"
            placeholderTextColor="#9CA3AF"
            value={newName}
            onChangeText={setNewName}
            style={[styles.input, { color: textPrimary, borderColor: borderCol }]}
          />

          <View style={styles.rowInputs}>
            <TextInput
              accessibilityLabel="Harga Menu Baru"
              placeholder="Harga"
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
              value={newPrice}
              onChangeText={setNewPrice}
              style={[styles.input, styles.halfInput, { color: textPrimary, borderColor: borderCol }]}
            />
            <TextInput
              accessibilityLabel="Stok Awal Menu"
              placeholder="Stok Awal"
              placeholderTextColor="#9CA3AF"
              keyboardType="numeric"
              value={newStock}
              onChangeText={setNewStock}
              style={[styles.input, styles.halfInput, { color: textPrimary, borderColor: borderCol }]}
            />
          </View>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Upload Foto Menu"
            onPress={() => pickImage(setNewImage)}
            style={styles.uploadBox}
          >
            {newImage ? (
              <Image source={{ uri: newImage }} style={styles.previewImg} />
            ) : (
              <>
                <FontAwesome5 name="cloud-upload-alt" size={22} color="#60A5FA" />
                <Text style={styles.uploadText}>Tap untuk Pilih Foto dari Galeri</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Simpan Menu"
            onPress={handleSaveNew}
            style={styles.saveBtn}
          >
            <FontAwesome5 name="save" size={14} color="#FFFFFF" />
            <Text style={styles.saveBtnText}>Simpan ke Penyimpanan HP</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.listHeader}>
          Daftar Menu (Filter: {selectedCat === 'all' ? 'Semua' : selectedCat})
        </Text>
        <TextInput
          accessibilityLabel="Cari daftar menu"
          placeholder="Cari nama menu..."
          placeholderTextColor="#9CA3AF"
          value={search}
          onChangeText={setSearch}
          style={[styles.input, { backgroundColor: cardBg, color: textPrimary, borderColor: borderCol }]}
        />

        {filtered.map((item) => (
          <View
            key={item.id}
            style={[styles.menuRow, { backgroundColor: cardBg, borderColor: borderCol }]}
          >
            <View style={styles.menuRowLeft}>
              {item.image ? (
                <Image source={{ uri: item.image }} style={styles.thumb} />
              ) : (
                <View style={styles.thumbPlaceholder}>
                  <FontAwesome5 name={(item.icon || 'utensils').replace(/^fa-/, '')} size={16} color="#6B7280" />
                </View>
              )}
              <View>
                <Text style={[styles.rowName, { color: textPrimary }]}>{item.name}</Text>
                <Text style={styles.rowPrice}>{formatRupiah(item.price)}</Text>
                <Text style={styles.rowMeta}>
                  {item.category} • Stok: {item.stock}
                </Text>
              </View>
            </View>
            <View style={styles.rowActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Favoritkan ${item.name}`}
                onPress={() => onUpdateMenu(item.id, { favorite: !item.favorite })}
                style={styles.favBtn}
              >
                <FontAwesome5
                  name="heart"
                  solid={item.favorite}
                  size={16}
                  color={item.favorite ? '#EF4444' : '#9CA3AF'}
                />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Edit ${item.name}`}
                onPress={() => openEdit(item)}
                style={styles.editIconBtn}
              >
                <FontAwesome5 name="edit" size={14} color="#2563EB" />
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Hapus ${item.name}`}
                onPress={() => onDeleteMenu(item.id)}
                style={styles.delIconBtn}
              >
                <FontAwesome5 name="trash" size={14} color="#EF4444" />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>

      <Modal visible={catPromptOpen} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Tambah Kategori</Text>
            <TextInput
              accessibilityLabel="Nama Kategori Baru"
              placeholder="Contoh: Minuman"
              value={catNameInput}
              onChangeText={setCatNameInput}
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setCatPromptOpen(false)}
                style={[styles.modalBtn, { backgroundColor: '#E5E7EB' }]}
              >
                <Text style={{ fontWeight: '700', color: '#374151' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Simpan Kategori"
                onPress={() => {
                  if (!catNameInput.trim()) return;
                  onAddCategory(catNameInput.trim());
                  setCatNameInput('');
                  setCatPromptOpen(false);
                }}
                style={[styles.modalBtn, { backgroundColor: '#16A34A' }]}
              >
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>Tambah</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={delCatModalOpen} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Hapus Kategori</Text>
            <ScrollView style={{ maxHeight: 220, marginVertical: 10 }}>
              {categories.length === 0 ? (
                <Text style={{ fontSize: 12, color: '#6B7280' }}>Belum ada kategori.</Text>
              ) : (
                categories.map((cat) => (
                  <View key={cat.uid} style={styles.delCatRow}>
                    <Text style={{ fontWeight: '600', color: '#1F2937' }}>{cat.name}</Text>
                    <TouchableOpacity
                      accessibilityRole="button"
                      onPress={() => onDeleteCategory(cat.uid)}
                      style={styles.delCatBtn}
                    >
                      <FontAwesome5 name="trash-alt" size={12} color="#FFFFFF" />
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setDelCatModalOpen(false)}
              style={[styles.modalBtn, { backgroundColor: '#E5E7EB', flex: 0 }]}
            >
              <Text style={{ fontWeight: '700', color: '#374151' }}>Tutup</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <Modal visible={Boolean(editingItem)} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Edit Menu</Text>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => pickImage(setEditImg)}
              style={styles.uploadBox}
            >
              {editImg ? (
                <Image source={{ uri: editImg }} style={styles.previewImg} />
              ) : (
                <Text style={styles.uploadText}>Ganti Foto Menu</Text>
              )}
            </TouchableOpacity>
            <TextInput
              accessibilityLabel="Edit Nama Menu"
              value={editName}
              onChangeText={setEditName}
              placeholder="Nama Menu"
              style={styles.modalInput}
            />
            <TextInput
              accessibilityLabel="Edit Harga Menu"
              value={editPrice}
              onChangeText={setEditPrice}
              keyboardType="numeric"
              placeholder="Harga"
              style={styles.modalInput}
            />
            <TextInput
              accessibilityLabel="Edit Stok Menu"
              value={editStock}
              onChangeText={setEditStock}
              keyboardType="numeric"
              placeholder="Stok"
              style={styles.modalInput}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setEditingItem(null)}
                style={[styles.modalBtn, { backgroundColor: '#E5E7EB' }]}
              >
                <Text style={{ fontWeight: '700', color: '#374151' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Simpan Perubahan Menu"
                onPress={saveEdit}
                style={[styles.modalBtn, { backgroundColor: '#2563EB' }]}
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
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 14,
    borderBottomWidth: 1,
  },
  topLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 4 },
  topTitle: { fontSize: 18, fontWeight: '700' },
  topRight: { flexDirection: 'row', gap: 8 },
  smallBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  smallBtnText: { fontSize: 11, fontWeight: '700', color: '#4B5563' },
  defaultBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#DBEAFE',
    borderWidth: 1,
    borderColor: '#BFDBFE',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  defaultBtnText: { fontSize: 11, fontWeight: '700', color: '#2563EB' },
  scrollContent: { padding: 14, paddingBottom: 40 },
  formCard: { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 16 },
  sectionTitle: { fontSize: 14, fontWeight: '700', marginBottom: 10 },
  catManageRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 10 },
  catAddIcon: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#DCFCE7',
  },
  catDelIcon: {
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: '#FEE2E2',
  },
  catPills: { gap: 6 },
  catPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    backgroundColor: '#FFFFFF',
  },
  catPillActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  catText: { fontSize: 12, fontWeight: '600', color: '#4B5563' },
  catTextActive: { color: '#FFFFFF' },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 10,
  },
  rowInputs: { flexDirection: 'row', gap: 8 },
  halfInput: { flex: 1 },
  uploadBox: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F9FAFB',
    marginBottom: 12,
  },
  uploadText: { fontSize: 12, fontWeight: '600', color: '#6B7280', marginTop: 4 },
  previewImg: { width: 64, height: 64, borderRadius: 8 },
  saveBtn: {
    backgroundColor: '#2563EB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
  },
  saveBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  listHeader: { fontSize: 12, fontWeight: '700', color: '#6B7280', marginBottom: 8 },
  menuRow: {
    borderRadius: 10,
    borderWidth: 1,
    padding: 10,
    marginBottom: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  menuRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  thumb: { width: 42, height: 42, borderRadius: 8 },
  thumbPlaceholder: {
    width: 42,
    height: 42,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowName: { fontWeight: '700', fontSize: 13 },
  rowPrice: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  rowMeta: { fontSize: 11, color: '#9CA3AF' },
  rowActions: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  favBtn: { padding: 6 },
  editIconBtn: { backgroundColor: '#EFF6FF', padding: 8, borderRadius: 8 },
  delIconBtn: { backgroundColor: '#FEF2F2', padding: 8, borderRadius: 8 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: { width: '100%', maxWidth: 360, backgroundColor: '#FFFFFF', borderRadius: 14, padding: 18 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#111827', marginBottom: 10 },
  modalInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 10,
  },
  modalActions: { flexDirection: 'row', gap: 8, marginTop: 4 },
  modalBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  delCatRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 8,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 6,
  },
  delCatBtn: { backgroundColor: '#EF4444', padding: 8, borderRadius: 6 },
});
