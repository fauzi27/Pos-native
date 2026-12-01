import React from 'react';
import {
  Image,
  ImageBackground,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import type { AuthSession, BusinessProfile, ThemeConfig, ViewId } from '../types/pos';

interface LobbyScreenProps {
  session: AuthSession;
  profile: BusinessProfile;
  theme: ThemeConfig;
  darkMode: boolean;
  onNavigate: (view: ViewId) => void;
  onToggleDarkMode: () => void;
  onExportBackup: () => void;
  onLogout: () => void;
}

const DEFAULT_TILES: Array<{
  key: string;
  view: ViewId;
  label: string;
  color: string;
  icon: string;
  adminOnly?: boolean;
}> = [
  { key: 'btn_stock', view: 'view-stock', label: 'Stok', color: '#4F46E5', icon: 'boxes', adminOnly: true },
  { key: 'btn_report', view: 'view-database', label: 'Laporan', color: '#9333EA', icon: 'file-invoice' },
  { key: 'btn_table', view: 'view-table', label: 'Tabel Rekap', color: '#059669', icon: 'table', adminOnly: true },
  { key: 'btn_calc', view: 'view-calculator', label: 'Manual', color: '#0D9488', icon: 'calculator' },
  { key: 'btn_admin', view: 'view-admin', label: 'Kelola Menu', color: '#EA580C', icon: 'utensils', adminOnly: true },
  { key: 'btn_setting', view: 'view-settings', label: 'Setting', color: '#4B5563', icon: 'cog', adminOnly: true },
];

export default function LobbyScreen({
  session,
  profile,
  theme,
  darkMode,
  onNavigate,
  onToggleDarkMode,
  onExportBackup,
  onLogout,
}: LobbyScreenProps) {
  const isKasir = session.role === 'kasir';
  const bgColor = theme.lobby_bg?.colorHex || '#111827';
  const bgImage = theme.lobby_bg?.bgImage;
  const titleColor = theme.lobby_title?.colorHex || '#FACC15';

  const cashierTheme = theme.btn_cashier;
  const cashierColor = cashierTheme?.colorHex || '#2563EB';
  const cashierText = cashierTheme?.text || 'Mulai Jualan';
  const cashierIcon = (cashierTheme?.icon || 'cash-register').replace(/^fa-/, '');

  const visibleTiles = DEFAULT_TILES.filter((t) => !(isKasir && t.adminOnly));

  const content = (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.headerBlock}>
        {session.photoUrl ? (
          <Image source={{ uri: session.photoUrl }} style={styles.avatar} />
        ) : null}
        <Text style={[styles.shopTitle, { color: titleColor }]}>
          {profile.name || 'ISZI'}
        </Text>
        <Text style={styles.shopAddress}>
          {profile.address || 'Nusadua Bali'}{' '}
          <Text style={styles.mobileFirstBadge}>• MOBILE-FIRST</Text>
        </Text>
        <Text style={styles.accountBadge}>
          {session.provider === 'google' ? 'Google: ' : ''}
          {session.email} ({session.role.toUpperCase()})
        </Text>
      </View>

      <View style={styles.gridWrap}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel={cashierText}
          onPress={() => onNavigate('view-cashier')}
          style={[styles.heroBtn, { backgroundColor: cashierColor }]}
        >
          <View style={styles.heroIconBox}>
            <FontAwesome5 name={cashierIcon} size={18} color="#FFFFFF" />
          </View>
          <View>
            <Text style={styles.heroTitle}>{cashierText}</Text>
            <Text style={styles.heroSub}>Buka Kasir Menu</Text>
          </View>
        </TouchableOpacity>

        <View style={styles.tileGrid}>
          {visibleTiles.map((tile) => {
            const custom = theme[tile.key];
            const tileBg = custom?.colorHex || tile.color;
            const tileLabel = custom?.text || tile.label;
            const tileIcon = (custom?.icon || tile.icon).replace(/^fa-/, '');

            return (
              <TouchableOpacity
                key={tile.key}
                accessibilityRole="button"
                accessibilityLabel={tileLabel}
                onPress={() => onNavigate(tile.view)}
                style={[styles.tileBtn, { backgroundColor: tileBg }]}
              >
                <FontAwesome5 name={tileIcon} size={22} color="#FFFFFF" />
                <Text style={styles.tileLabel}>{tileLabel}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.actionsRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Mode Gelap"
          onPress={onToggleDarkMode}
          style={[styles.smallActionBtn, { backgroundColor: '#4B5563' }]}
        >
          <Text style={styles.smallActionText}>
            {darkMode ? 'Light Mode' : 'Dark Mode'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Backup Data"
          onPress={onExportBackup}
          style={[styles.smallActionBtn, { backgroundColor: '#16A34A' }]}
        >
          <Text style={styles.smallActionText}>Backup Data</Text>
        </TouchableOpacity>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Logout"
          onPress={onLogout}
          style={[styles.smallActionBtn, { backgroundColor: '#DC2626' }]}
        >
          <Text style={styles.smallActionText}>Logout</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.versionText}>
        ISZI Android (Expo) • Penyimpanan Lokal Mobile-First Aktif
      </Text>
    </ScrollView>
  );

  if (bgImage) {
    return (
      <ImageBackground source={{ uri: bgImage }} style={[styles.root, { backgroundColor: bgColor }]} resizeMode="cover">
        <View style={styles.bgOverlay}>{content}</View>
      </ImageBackground>
    );
  }

  return <View style={[styles.root, { backgroundColor: bgColor }]}>{content}</View>;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  bgOverlay: { flex: 1, backgroundColor: 'rgba(17,24,39,0.55)' },
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 28,
  },
  headerBlock: { alignItems: 'center', marginBottom: 22 },
  avatar: { width: 48, height: 48, borderRadius: 24, marginBottom: 8, borderWidth: 2, borderColor: '#FACC15' },
  shopTitle: { fontSize: 28, fontWeight: '800', textAlign: 'center' },
  shopAddress: { fontSize: 13, color: '#D1D5DB', marginTop: 2, textAlign: 'center' },
  mobileFirstBadge: { color: '#4ADE80', fontWeight: '700' },
  accountBadge: { fontSize: 11, color: '#9CA3AF', marginTop: 4 },
  gridWrap: { width: '100%', maxWidth: 480 },
  heroBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 16,
    borderRadius: 14,
    marginBottom: 12,
    elevation: 4,
  },
  heroIconBox: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(0,0,0,0.22)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroTitle: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  heroSub: { color: '#E5E7EB', fontSize: 11 },
  tileGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 10,
  },
  tileBtn: {
    width: '48.5%',
    paddingVertical: 18,
    paddingHorizontal: 10,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    elevation: 3,
  },
  tileLabel: { color: '#FFFFFF', fontSize: 12, fontWeight: '700', textAlign: 'center' },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 22,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  smallActionBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  smallActionText: { color: '#FFFFFF', fontSize: 12, fontWeight: '600' },
  versionText: { marginTop: 14, fontSize: 11, color: '#9CA3AF', textAlign: 'center' },
});
