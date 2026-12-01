import React, { useState } from 'react';
import {
  ImageBackground,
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
import type { ThemeConfig } from '../types/pos';

interface StudioScreenProps {
  theme: ThemeConfig;
  onSaveTheme: (theme: ThemeConfig) => void;
  onBack: () => void;
}

const COLOR_PRESETS = [
  '#111827',
  '#1E293B',
  '#1E3A8A',
  '#064E3B',
  '#2563EB',
  '#4F46E5',
  '#9333EA',
  '#059669',
  '#0D9488',
  '#EA580C',
  '#DC2626',
  '#DB2777',
  '#FACC15',
  '#FFFFFF',
];

const PREVIEW_BUTTONS = [
  { id: 'btn_cashier', defaultLabel: 'Mulai Jualan', defaultColor: '#2563EB', defaultIcon: 'cash-register', wide: true },
  { id: 'btn_stock', defaultLabel: 'Stok', defaultColor: '#4F46E5', defaultIcon: 'boxes' },
  { id: 'btn_report', defaultLabel: 'Laporan', defaultColor: '#9333EA', defaultIcon: 'file-invoice' },
  { id: 'btn_table', defaultLabel: 'Tabel Rekap', defaultColor: '#059669', defaultIcon: 'table' },
  { id: 'btn_calc', defaultLabel: 'Manual', defaultColor: '#0D9488', defaultIcon: 'calculator' },
  { id: 'btn_admin', defaultLabel: 'Kelola Menu', defaultColor: '#EA580C', defaultIcon: 'utensils' },
  { id: 'btn_setting', defaultLabel: 'Setting', defaultColor: '#4B5563', defaultIcon: 'cog' },
];

export default function StudioScreen({
  theme,
  onSaveTheme,
  onBack,
}: StudioScreenProps) {
  const [draft, setDraft] = useState<ThemeConfig>({ ...theme });
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editingType, setEditingType] = useState<'bg' | 'title' | 'button'>('button');
  const [textVal, setTextVal] = useState('');
  const [colorHex, setColorHex] = useState('#2563EB');
  const [iconVal, setIconVal] = useState('utensils');
  const [bgImageVal, setBgImageVal] = useState<string | undefined>(undefined);

  const openEditor = (
    key: string,
    type: 'bg' | 'title' | 'button',
    fallbackColor: string,
    fallbackText = '',
    fallbackIcon = ''
  ) => {
    const existing = draft[key];
    setEditingKey(key);
    setEditingType(type);
    setColorHex(existing?.colorHex || fallbackColor);
    setTextVal(existing?.text || fallbackText);
    setIconVal((existing?.icon || fallbackIcon).replace(/^fa-/, ''));
    setBgImageVal(existing?.bgImage);
  };

  const applyEdit = () => {
    if (!editingKey) return;
    setDraft((prev) => ({
      ...prev,
      [editingKey]: {
        type: editingType,
        colorHex,
        text: editingType === 'button' ? textVal : undefined,
        icon: editingType === 'button' ? iconVal.replace(/^fa-/, '') : undefined,
        bgImage: editingType === 'bg' ? bgImageVal : undefined,
      },
    }));
    setEditingKey(null);
  };

  const pickBgImage = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.5,
      base64: true,
    });
    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      setBgImageVal(asset.base64 ? `data:image/jpeg;base64,${asset.base64}` : asset.uri);
    }
  };

  const previewBg = draft.lobby_bg?.colorHex || '#111827';
  const previewBgImage = draft.lobby_bg?.bgImage;
  const previewTitleColor = draft.lobby_title?.colorHex || '#FACC15';

  const phoneBody = (
    <View style={styles.phoneInner}>
      <View style={styles.previewTopBtns}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => openEditor('lobby_bg', 'bg', previewBg)}
          style={styles.miniPill}
        >
          <FontAwesome5 name="fill-drip" size={10} color="#FFFFFF" />
          <Text style={styles.miniPillText}>Edit Latar</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={() => openEditor('lobby_title', 'title', previewTitleColor)}
          style={styles.miniPill}
        >
          <FontAwesome5 name="font" size={10} color="#FFFFFF" />
          <Text style={styles.miniPillText}>Edit Judul</Text>
        </TouchableOpacity>
      </View>

      <Text style={[styles.previewTitle, { color: previewTitleColor }]}>PREVIEW LOBI</Text>
      <Text style={styles.previewHint}>Ketuk tombol untuk edit</Text>

      <View style={styles.previewGrid}>
        {PREVIEW_BUTTONS.map((b) => {
          const custom = draft[b.id];
          const bg = custom?.colorHex || b.defaultColor;
          const label = custom?.text || b.defaultLabel;
          const icon = (custom?.icon || b.defaultIcon).replace(/^fa-/, '');
          return (
            <TouchableOpacity
              key={b.id}
              accessibilityRole="button"
              onPress={() => openEditor(b.id, 'button', bg, label, icon)}
              style={[
                styles.previewTile,
                b.wide ? styles.previewWide : styles.previewHalf,
                { backgroundColor: bg },
              ]}
            >
              <FontAwesome5 name={icon} size={18} color="#FFFFFF" />
              <Text style={styles.previewTileText}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" onPress={onBack} style={styles.backBtn}>
          <FontAwesome5 name="arrow-left" size={18} color="#FFFFFF" />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Studio Tampilan</Text>
          <Text style={styles.headerSub}>Ketuk elemen di bawah untuk mengedit warna & icon</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {previewBgImage ? (
          <ImageBackground
            source={{ uri: previewBgImage }}
            style={[styles.phoneFrame, { backgroundColor: previewBg }]}
            resizeMode="cover"
          >
            {phoneBody}
          </ImageBackground>
        ) : (
          <View style={[styles.phoneFrame, { backgroundColor: previewBg }]}>{phoneBody}</View>
        )}

        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Terapkan Tema Permanen"
          onPress={() => onSaveTheme(draft)}
          style={styles.applyAllBtn}
        >
          <FontAwesome5 name="check-circle" size={16} color="#FFFFFF" />
          <Text style={styles.applyAllText}>Terapkan Tema ke Lobi</Text>
        </TouchableOpacity>
      </ScrollView>

      <Modal visible={Boolean(editingKey)} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit Tampilan</Text>
              <TouchableOpacity accessibilityRole="button" onPress={() => setEditingKey(null)}>
                <FontAwesome5 name="times" size={18} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {editingType === 'button' ? (
              <>
                <Text style={styles.fieldLabel}>Nama Teks</Text>
                <TextInput value={textVal} onChangeText={setTextVal} style={styles.input} />
                <Text style={styles.fieldLabel}>Icon FontAwesome (ex: coffee, store, boxes)</Text>
                <TextInput value={iconVal} onChangeText={setIconVal} style={styles.input} />
              </>
            ) : null}

            <Text style={styles.fieldLabel}>Pilih Warna</Text>
            <View style={styles.paletteGrid}>
              {COLOR_PRESETS.map((c) => (
                <TouchableOpacity
                  key={c}
                  accessibilityRole="button"
                  onPress={() => setColorHex(c)}
                  style={[
                    styles.swatch,
                    { backgroundColor: c },
                    colorHex === c ? styles.swatchSelected : undefined,
                  ]}
                />
              ))}
            </View>

            <TextInput
              value={colorHex}
              onChangeText={setColorHex}
              placeholder="#2563EB"
              style={styles.input}
            />

            {editingType === 'bg' ? (
              <TouchableOpacity
                accessibilityRole="button"
                onPress={pickBgImage}
                style={styles.galleryBtn}
              >
                <FontAwesome5 name="images" size={14} color="#2563EB" />
                <Text style={styles.galleryText}>
                  {bgImageVal ? 'Gambar Latar Dipilih (Tap Ganti)' : 'Pilih Gambar Latar dari Galeri'}
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Simpan Preview Tema"
              onPress={applyEdit}
              style={styles.previewSaveBtn}
            >
              <Text style={styles.previewSaveText}>Update Preview</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#F3F4F6' },
  header: {
    backgroundColor: '#3730A3',
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: { padding: 4 },
  headerTitle: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  headerSub: { color: '#C7D2FE', fontSize: 11 },
  content: { padding: 16, alignItems: 'center', paddingBottom: 40 },
  phoneFrame: {
    width: '100%',
    maxWidth: 360,
    borderRadius: 26,
    borderWidth: 4,
    borderColor: '#1F2937',
    overflow: 'hidden',
    padding: 16,
  },
  phoneInner: { alignItems: 'center' },
  previewTopBtns: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  miniPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#374151',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  miniPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '700' },
  previewTitle: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  previewHint: { fontSize: 11, color: '#9CA3AF', marginBottom: 14 },
  previewGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 8,
    width: '100%',
  },
  previewTile: {
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  previewWide: { width: '100%', flexDirection: 'row', justifyContent: 'flex-start', gap: 12 },
  previewHalf: { width: '48.5%' },
  previewTileText: { color: '#FFFFFF', fontWeight: '700', fontSize: 11 },
  applyAllBtn: {
    marginTop: 18,
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#16A34A',
    borderRadius: 12,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  applyAllText: { color: '#FFFFFF', fontWeight: '800', fontSize: 14 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: { width: '100%', maxWidth: 360, backgroundColor: '#FFFFFF', borderRadius: 16, padding: 18 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 16, fontWeight: '800', color: '#111827' },
  fieldLabel: { fontSize: 11, fontWeight: '700', color: '#6B7280', marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    marginBottom: 10,
  },
  paletteGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 },
  swatch: {
    width: 28,
    height: 28,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  swatchSelected: { borderWidth: 3, borderColor: '#111827' },
  galleryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#93C5FD',
    backgroundColor: '#EFF6FF',
    marginBottom: 12,
  },
  galleryText: { fontSize: 12, fontWeight: '700', color: '#2563EB' },
  previewSaveBtn: {
    backgroundColor: '#4F46E5',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  previewSaveText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
});
