import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import type { AuthSession, BusinessProfile, StaffAccount, UserRole, ViewId } from '../types/pos';

interface SettingsScreenProps {
  session: AuthSession;
  profile: BusinessProfile;
  staff: StaffAccount[];
  darkMode: boolean;
  syncingCloud?: boolean;
  onUpdateProfile: (name: string, address: string) => void;
  onAddStaff: (params: { name: string; username: string; password: string; role: UserRole }) => void;
  onExportBackup: () => void;
  onImportBackup: (rawJson: string) => void;
  onSyncCloud?: () => void;
  onNavigate: (view: ViewId) => void;
  onBack: () => void;
}

export default function SettingsScreen({
  session,
  profile,
  staff,
  darkMode,
  syncingCloud,
  onUpdateProfile,
  onAddStaff,
  onExportBackup,
  onImportBackup,
  onSyncCloud,
  onNavigate,
  onBack,
}: SettingsScreenProps) {
  const [bizName, setBizName] = useState(profile.name || '');
  const [bizAddr, setBizAddr] = useState(profile.address || '');

  const [empName, setEmpName] = useState('');
  const [empUser, setEmpUser] = useState('');
  const [empPass, setEmpPass] = useState('');
  const [empRole, setEmpRole] = useState<UserRole>('kasir');

  const [restoreText, setRestoreText] = useState('');

  const bg = darkMode ? '#1F2937' : '#F3F4F6';
  const cardBg = darkMode ? '#374151' : '#FFFFFF';
  const textPrimary = darkMode ? '#F9FAFB' : '#1F2937';
  const borderCol = darkMode ? '#4B5563' : '#E5E7EB';

  return (
    <View style={[styles.root, { backgroundColor: bg }]}>
      <View style={[styles.topBar, { backgroundColor: cardBg, borderBottomColor: borderCol }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Kembali"
          onPress={onBack}
          style={styles.backBtn}
        >
          <FontAwesome5 name="arrow-left" size={18} color={textPrimary} />
        </TouchableOpacity>
        <Text style={[styles.topTitle, { color: textPrimary }]}>Pengaturan</Text>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textPrimary }]}>Akun & Sinkronisasi Cloud</Text>
          <Text style={styles.infoText}>
            Login via: {session.provider === 'google' ? 'Google / Gmail' : 'Email / Password'} ({session.email})
          </Text>
          <Text style={[styles.infoSub, { marginBottom: 10 }]}>
            {session.cloudSynced
              ? 'Terhubung ke Cloud Firestore (posnative2026) + Cache Lokal HP. Login dengan akun Google yang sama di HP baru untuk memulihkan seluruh data otomatis.'
              : 'Mode Penyimpanan Lokal HP (AsyncStorage). Masuk dengan Google untuk sinkronisasi Firestore otomatis saat ganti HP.'}
          </Text>
          {session.cloudSynced && onSyncCloud ? (
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Sinkronkan ke Cloud Firestore"
              disabled={syncingCloud}
              onPress={onSyncCloud}
              style={[styles.btn, { backgroundColor: '#2563EB' }]}
            >
              <FontAwesome5 name="cloud-upload-alt" size={14} color="#FFFFFF" />
              <Text style={styles.btnText}>
                {syncingCloud ? 'Menyinkronkan...' : 'Sinkronkan Data ke Cloud'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textPrimary }]}>Edit Profil Usaha</Text>
          <TextInput
            accessibilityLabel="Edit Nama Usaha"
            placeholder="Nama Usaha"
            placeholderTextColor="#9CA3AF"
            value={bizName}
            onChangeText={setBizName}
            style={[styles.input, { color: textPrimary, borderColor: borderCol }]}
          />
          <TextInput
            accessibilityLabel="Edit Alamat Usaha"
            placeholder="Alamat Usaha"
            placeholderTextColor="#9CA3AF"
            value={bizAddr}
            onChangeText={setBizAddr}
            style={[styles.input, { color: textPrimary, borderColor: borderCol }]}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Simpan Profil Usaha"
            onPress={() => onUpdateProfile(bizName, bizAddr)}
            style={[styles.btn, { backgroundColor: '#2563EB' }]}
          >
            <FontAwesome5 name="save" size={14} color="#FFFFFF" />
            <Text style={styles.btnText}>Simpan Perubahan</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textPrimary }]}>Tambah Karyawan</Text>
          <TextInput
            accessibilityLabel="Nama Karyawan"
            placeholder="Nama Karyawan"
            placeholderTextColor="#9CA3AF"
            value={empName}
            onChangeText={setEmpName}
            style={[styles.input, { color: textPrimary, borderColor: borderCol }]}
          />
          <TextInput
            accessibilityLabel="Username Karyawan"
            placeholder="User ID Karyawan (ex: kasir1)"
            placeholderTextColor="#9CA3AF"
            autoCapitalize="none"
            value={empUser}
            onChangeText={setEmpUser}
            style={[styles.input, { color: textPrimary, borderColor: borderCol }]}
          />
          <TextInput
            accessibilityLabel="Password Karyawan"
            placeholder="Password Karyawan (Min 6 Karakter)"
            placeholderTextColor="#9CA3AF"
            secureTextEntry
            value={empPass}
            onChangeText={setEmpPass}
            style={[styles.input, { color: textPrimary, borderColor: borderCol }]}
          />
          <View style={styles.roleRow}>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setEmpRole('kasir')}
              style={[styles.rolePill, empRole === 'kasir' && styles.roleActive]}
            >
              <Text style={[styles.roleText, empRole === 'kasir' && styles.roleTextActive]}>
                Role: Kasir
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              accessibilityRole="button"
              onPress={() => setEmpRole('admin')}
              style={[styles.rolePill, empRole === 'admin' && styles.roleActive]}
            >
              <Text style={[styles.roleText, empRole === 'admin' && styles.roleTextActive]}>
                Role: Admin
              </Text>
            </TouchableOpacity>
          </View>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Tambah Karyawan"
            onPress={() => {
              onAddStaff({ name: empName, username: empUser, password: empPass, role: empRole });
              setEmpName('');
              setEmpUser('');
              setEmpPass('');
            }}
            style={[styles.btn, { backgroundColor: '#16A34A' }]}
          >
            <FontAwesome5 name="user-plus" size={14} color="#FFFFFF" />
            <Text style={styles.btnText}>Tambah Karyawan</Text>
          </TouchableOpacity>

          {staff.length > 0 ? (
            <View style={styles.staffList}>
              <Text style={styles.staffLabel}>Daftar Karyawan ({staff.length})</Text>
              {staff.map((s) => (
                <Text key={s.uid} style={[styles.staffItem, { color: textPrimary }]}>
                  • {s.name} ({s.username}) — {s.role.toUpperCase()}
                </Text>
              ))}
            </View>
          ) : null}
        </View>

        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textPrimary }]}>Desain Aplikasi (Theme)</Text>
          <Text style={styles.infoSub}>
            Kustomisasi warna dan icon tombol halaman utama khusus untuk kasir Anda.
          </Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Buka Studio Tampilan"
            onPress={() => onNavigate('view-studio')}
            style={[styles.btn, { backgroundColor: '#6D28D9', marginTop: 10 }]}
          >
            <FontAwesome5 name="paint-roller" size={14} color="#FFFFFF" />
            <Text style={styles.btnText}>Buka Studio Tampilan</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: cardBg, borderColor: borderCol }]}>
          <Text style={[styles.cardTitle, { color: textPrimary }]}>Backup & Restore JSON</Text>
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Ekspor Backup JSON"
            onPress={onExportBackup}
            style={[styles.btn, { backgroundColor: '#0D9488', marginBottom: 10 }]}
          >
            <FontAwesome5 name="download" size={14} color="#FFFFFF" />
            <Text style={styles.btnText}>Export Backup Data HP</Text>
          </TouchableOpacity>
          <TextInput
            accessibilityLabel="Tempel JSON Backup"
            placeholder="Tempel JSON backup di sini untuk restore..."
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={3}
            value={restoreText}
            onChangeText={setRestoreText}
            style={[styles.input, { minHeight: 70, color: textPrimary, borderColor: borderCol }]}
          />
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Restore Backup JSON"
            onPress={() => {
              if (restoreText.trim()) {
                onImportBackup(restoreText);
                setRestoreText('');
              }
            }}
            style={[styles.btn, { backgroundColor: '#4B5563' }]}
          >
            <FontAwesome5 name="upload" size={14} color="#FFFFFF" />
            <Text style={styles.btnText}>Restore Data</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderBottomWidth: 1,
  },
  backBtn: { padding: 4 },
  topTitle: { fontSize: 18, fontWeight: '700' },
  content: { padding: 14, gap: 14, paddingBottom: 40 },
  card: { borderRadius: 14, borderWidth: 1, padding: 14 },
  cardTitle: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  infoText: { fontSize: 12, fontWeight: '700', color: '#2563EB', marginBottom: 4 },
  infoSub: { fontSize: 12, color: '#6B7280', lineHeight: 18 },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    fontSize: 13,
    marginBottom: 8,
  },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  rolePill: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingVertical: 8,
    alignItems: 'center',
  },
  roleActive: { backgroundColor: '#2563EB', borderColor: '#2563EB' },
  roleText: { fontSize: 12, fontWeight: '700', color: '#4B5563' },
  roleTextActive: { color: '#FFFFFF' },
  btn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 11,
    borderRadius: 10,
  },
  btnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  staffList: { marginTop: 12, borderTopWidth: 1, borderTopColor: '#E5E7EB', paddingTop: 8 },
  staffLabel: { fontSize: 11, fontWeight: '700', color: '#6B7280', marginBottom: 4 },
  staffItem: { fontSize: 12, marginBottom: 2 },
});
