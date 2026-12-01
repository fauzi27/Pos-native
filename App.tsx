import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Modal,
  Platform,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import type {
  AuthSession,
  BusinessProfile,
  CartItem,
  CategoryItem,
  ManualSessionItem,
  MenuItem,
  PaymentMethod,
  StaffAccount,
  ThemeConfig,
  TransactionRecord,
  UserRole,
  ViewId,
} from './src/types/pos';
import {
  addStaffAccount,
  clearSession,
  exportMobileDatabaseJson,
  getCurrentSession,
  getDarkMode,
  importMobileDatabaseJson,
  loadShopBundle,
  saveCategories,
  saveDarkMode,
  saveMenus,
  saveProfile,
  saveTheme,
  saveTransactions,
} from './src/storage/mobileStore';
import {
  addItemToCart,
  calculateCartTotal,
  computePaymentResult,
  formatDateId,
  formatRupiah,
  updateCartItemQty,
} from './src/utils/posLogic';
import AuthScreen from './src/components/AuthScreen';
import LobbyScreen from './src/components/LobbyScreen';
import CashierScreen from './src/components/CashierScreen';
import BillModal from './src/components/BillModal';
import StockScreen from './src/components/StockScreen';
import AdminMenuScreen from './src/components/AdminMenuScreen';
import ReportsScreen from './src/components/ReportsScreen';
import TableScreen from './src/components/TableScreen';
import CalculatorScreen from './src/components/CalculatorScreen';
import SettingsScreen from './src/components/SettingsScreen';
import StudioScreen from './src/components/StudioScreen';
import AiAssistantWidget from './src/components/AiAssistantWidget';

interface DialogState {
  title: string;
  message: string;
  confirmLabel?: string;
  onConfirm?: () => void;
}

export default function App() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<AuthSession | null>(null);
  const [activeView, setActiveView] = useState<ViewId>('view-lobby');

  const [profile, setProfile] = useState<BusinessProfile>({
    ownerId: '',
    name: 'ISZI',
    address: 'Nusadua Bali',
    email: '',
    joinedAt: Date.now(),
  });
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [menus, setMenus] = useState<MenuItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [theme, setTheme] = useState<ThemeConfig>({});
  const [darkMode, setDarkMode] = useState(false);

  const [cart, setCart] = useState<CartItem[]>([]);
  const [buyerName, setBuyerName] = useState('');
  const [editingTrxId, setEditingTrxId] = useState<string | null>(null);

  const [billVisible, setBillVisible] = useState(false);
  const [billMode, setBillMode] = useState<'checkout' | 'view'>('checkout');
  const [viewedTrx, setViewedTrx] = useState<TransactionRecord | null>(null);

  const [toast, setToast] = useState<string | null>(null);
  const [dialog, setDialog] = useState<DialogState | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((curr) => (curr === msg ? null : curr)), 2400);
  }, []);

  const hydrateShop = useCallback(async (sess: AuthSession) => {
    const bundle = await loadShopBundle(sess.ownerId);
    setProfile(bundle.profile);
    setCategories(bundle.categories);
    setMenus(bundle.menus);
    setTransactions(bundle.transactions);
    setStaff(bundle.staff);
    setTheme(bundle.theme);
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const [savedSession, savedDark] = await Promise.all([
          getCurrentSession(),
          getDarkMode(),
        ]);
        setDarkMode(savedDark);
        if (savedSession) {
          setSession(savedSession);
          await hydrateShop(savedSession);
        }
      } finally {
        setBooting(false);
      }
    })();
  }, [hydrateShop]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (billVisible) {
        setBillVisible(false);
        return true;
      }
      if (!session) return false;
      if (activeView === 'view-studio') {
        setActiveView('view-settings');
        return true;
      }
      if (activeView !== 'view-lobby') {
        setActiveView('view-lobby');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [activeView, billVisible, session]);

  const handleAuthenticated = async (sess: AuthSession) => {
    setSession(sess);
    setActiveView('view-lobby');
    await hydrateShop(sess);
    showToast(`Selamat datang, ${sess.displayName}!`);
  };

  const handleLogout = () => {
    setDialog({
      title: 'Keluar Akun?',
      message: 'Data kasir tetap tersimpan aman di penyimpanan lokal HP.',
      confirmLabel: 'Ya, Keluar',
      onConfirm: async () => {
        await clearSession();
        setSession(null);
        setCart([]);
        setBuyerName('');
        setEditingTrxId(null);
        setActiveView('view-lobby');
        setDialog(null);
      },
    });
  };

  const handleToggleDarkMode = async () => {
    const next = !darkMode;
    setDarkMode(next);
    await saveDarkMode(next);
  };

  const handleNavigate = (view: ViewId) => {
    if (
      session?.role === 'kasir' &&
      ['view-stock', 'view-admin', 'view-settings', 'view-studio', 'view-table'].includes(view)
    ) {
      showToast('Akses khusus Admin.');
      return;
    }
    setActiveView(view);
  };

  const handleAddToCart = (menu: MenuItem) => {
    if ((menu.stock ?? 0) <= 0) {
      showToast(`Stok ${menu.name} habis/minus!`);
    }
    setCart((prev) => addItemToCart(prev, menu));
  };

  const handleUpdateQty = (index: number, delta: number) => {
    setCart((prev) => updateCartItemQty(prev, index, delta));
  };

  const handleClearCart = () => {
    if (cart.length === 0) return;
    setDialog({
      title: 'Kosongkan Keranjang?',
      message: 'Semua pesanan di keranjang saat ini akan dihapus.',
      confirmLabel: 'Hapus',
      onConfirm: () => {
        setCart([]);
        setBuyerName('');
        setEditingTrxId(null);
        setDialog(null);
      },
    });
  };

  const cartTotal = useMemo(() => calculateCartTotal(cart), [cart]);

  const handleShowBill = () => {
    if (cart.length === 0) {
      showToast('Keranjang masih kosong.');
      return;
    }
    setBillMode('checkout');
    setViewedTrx(null);
    setBillVisible(true);
  };

  const handleProcessPayment = async (method: PaymentMethod, cashReceived?: number) => {
    if (!session) return;
    const ownerId = session.ownerId;
    const calc = computePaymentResult(cartTotal, method, cashReceived);
    const now = Date.now();
    const buyer = buyerName.trim() || 'Pelanggan';

    if (editingTrxId) {
      const updated = transactions.map((t) =>
        t.id === editingTrxId
          ? {
              ...t,
              buyer,
              items: cart,
              total: cartTotal,
              method: calc.method,
              paid: calc.paid,
              change: calc.change,
              remaining: calc.remaining,
              updatedAt: now,
            }
          : t
      );
      setTransactions(updated);
      await saveTransactions(ownerId, updated);
      setEditingTrxId(null);
      setCart([]);
      setBuyerName('');
      setBillVisible(false);
      showToast('Revisi transaksi disimpan!');
      return;
    }

    const updatedMenus = menus.map((m) => {
      const ordered = cart.find((c) => !c.isManual && c.id === m.id);
      if (!ordered) return m;
      return { ...m, stock: (m.stock ?? 0) - ordered.qty };
    });
    setMenus(updatedMenus);
    await saveMenus(ownerId, updatedMenus);

    const newTrx: TransactionRecord = {
      id: `trx_${now}_${Math.random().toString(36).slice(2, 6)}`,
      buyer,
      items: cart,
      total: cartTotal,
      method: calc.method,
      paid: calc.paid,
      change: calc.change,
      remaining: calc.remaining,
      timestamp: now,
      date: formatDateId(now),
      operatorName: session.displayName || 'Admin',
      operatorUid: session.uid,
      operatorRole: session.role,
    };

    const nextTrx = [newTrx, ...transactions];
    setTransactions(nextTrx);
    await saveTransactions(ownerId, nextTrx);

    setCart([]);
    setBuyerName('');
    setBillVisible(false);

    if (calc.method === 'TUNAI' && calc.change > 0) {
      showToast(`Sukses! Kembali ${formatRupiah(calc.change)}`);
    } else if (calc.remaining > 0) {
      showToast(`Dicatat sebagai Hutang (${formatRupiah(calc.remaining)})`);
    } else {
      showToast('Transaksi berhasil disimpan!');
    }
  };

  const handleSelectTrx = (trx: TransactionRecord) => {
    setViewedTrx(trx);
    setBillMode('view');
    setBillVisible(true);
  };

  const handleEditTrx = (trx: TransactionRecord) => {
    setEditingTrxId(trx.id);
    setCart(trx.items.map((i) => ({ ...i })));
    setBuyerName(trx.buyer);
    setBillVisible(false);
    setActiveView('view-cashier');
    showToast('Mode Edit Transaksi aktif.');
  };

  const handleDeleteTrx = (trx: TransactionRecord) => {
    if (!session) return;
    setDialog({
      title: 'Hapus Transaksi?',
      message: `Hapus transaksi milik ${trx.buyer} (${formatRupiah(trx.total)})?`,
      confirmLabel: 'Hapus',
      onConfirm: async () => {
        const next = transactions.filter((t) => t.id !== trx.id);
        setTransactions(next);
        await saveTransactions(session.ownerId, next);
        setBillVisible(false);
        setDialog(null);
        showToast('Transaksi dihapus.');
      },
    });
  };

  const handleUpdateStock = async (menuId: string, newStock: number) => {
    if (!session) return;
    const next = menus.map((m) => (m.id === menuId ? { ...m, stock: newStock } : m));
    setMenus(next);
    await saveMenus(session.ownerId, next);
    showToast('Stok diperbarui!');
  };

  const handleAddCategory = async (name: string) => {
    if (!session) return;
    const cat: CategoryItem = {
      uid: `cat_${Date.now()}`,
      id: name.toLowerCase(),
      name,
    };
    const next = [...categories, cat];
    setCategories(next);
    await saveCategories(session.ownerId, next);
    showToast(`Kategori "${name}" ditambahkan.`);
  };

  const handleDeleteCategory = async (uid: string) => {
    if (!session) return;
    const next = categories.filter((c) => c.uid !== uid);
    setCategories(next);
    await saveCategories(session.ownerId, next);
    showToast('Kategori dihapus.');
  };

  const handleAddMenu = async (item: Omit<MenuItem, 'id'>) => {
    if (!session) return;
    const created: MenuItem = {
      ...item,
      id: `menu_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    const next = [created, ...menus];
    setMenus(next);
    await saveMenus(session.ownerId, next);
    showToast(`Menu "${created.name}" disimpan!`);
  };

  const handleUpdateMenu = async (id: string, patch: Partial<MenuItem>) => {
    if (!session) return;
    const next = menus.map((m) => (m.id === id ? { ...m, ...patch } : m));
    setMenus(next);
    await saveMenus(session.ownerId, next);
    showToast('Menu diperbarui!');
  };

  const handleDeleteMenu = (id: string) => {
    if (!session) return;
    setDialog({
      title: 'Hapus Menu?',
      message: 'Menu ini akan dihapus permanen dari penyimpanan perangkat.',
      confirmLabel: 'Hapus',
      onConfirm: async () => {
        const next = menus.filter((m) => m.id !== id);
        setMenus(next);
        await saveMenus(session.ownerId, next);
        setDialog(null);
        showToast('Menu terhapus.');
      },
    });
  };

  const handleSeedDefaults = async () => {
    if (!session) return;
    if (categories.length === 0) {
      const defCats: CategoryItem[] = [
        { uid: 'cat_makanan', id: 'makanan', name: 'Makanan' },
        { uid: 'cat_minuman', id: 'minuman', name: 'Minuman' },
        { uid: 'cat_camilan', id: 'camilan', name: 'Camilan' },
      ];
      setCategories(defCats);
      await saveCategories(session.ownerId, defCats);
    }
    if (menus.length === 0) {
      const defMenus: MenuItem[] = [
        { id: 'def_1', name: 'Nasi Goreng Spesial', price: 18000, category: 'makanan', icon: 'utensils', color: '#FFFFFF', stock: 50, favorite: true },
        { id: 'def_2', name: 'Mie Goreng', price: 15000, category: 'makanan', icon: 'utensils', color: '#FFFFFF', stock: 50, favorite: false },
        { id: 'def_3', name: 'Kopi Susu Gula Aren', price: 12000, category: 'minuman', icon: 'coffee', color: '#EFF6FF', stock: 40, favorite: true },
        { id: 'def_4', name: 'Es Teh Manis', price: 5000, category: 'minuman', icon: 'glass-whiskey', color: '#EFF6FF', stock: 100, favorite: false },
        { id: 'def_5', name: 'Kentang Goreng', price: 10000, category: 'camilan', icon: 'bread-slice', color: '#FEFCE8', stock: 30, favorite: false },
      ];
      setMenus(defMenus);
      await saveMenus(session.ownerId, defMenus);
      showToast('Kategori & Menu default berhasil diisi!');
    } else {
      showToast('Menu sudah tersedia.');
    }
  };

  const handleFinishManual = (manualItems: ManualSessionItem[]) => {
    const newEntries: CartItem[] = manualItems.map((m) => ({
      id: `manual_${m.id}`,
      name: m.name,
      price: m.price,
      qty: 1,
      isManual: true,
    }));
    setCart((prev) => [...prev, ...newEntries]);
    setActiveView('view-cashier');
    showToast(`${manualItems.length} item manual masuk keranjang.`);
  };

  const handleUpdateProfile = async (name: string, address: string) => {
    if (!session || !name.trim()) {
      showToast('Nama usaha wajib diisi.');
      return;
    }
    const next: BusinessProfile = {
      ...profile,
      name: name.trim(),
      address: address.trim() || 'Indonesia',
    };
    setProfile(next);
    await saveProfile(session.ownerId, next);
    showToast('Profil usaha diperbarui!');
  };

  const handleAddStaff = async (params: {
    name: string;
    username: string;
    password: string;
    role: UserRole;
  }) => {
    if (!session) return;
    try {
      const created = await addStaffAccount({ ownerId: session.ownerId, ...params });
      setStaff((prev) => [created, ...prev]);
      showToast(`Kasir ${created.name} ditambahkan (ID: ${created.username})`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal tambah karyawan.');
    }
  };

  const handleSaveTheme = async (nextTheme: ThemeConfig) => {
    if (!session) return;
    setTheme(nextTheme);
    await saveTheme(session.ownerId, nextTheme);
    setActiveView('view-lobby');
    showToast('Tema diterapkan permanen!');
  };

  const triggerDownloadOrShare = async (content: string, filename: string, title: string) => {
    if (Platform.OS === 'web' && typeof document !== 'undefined') {
      const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`${filename} diunduh.`);
    } else {
      await Share.share({ message: content, title });
    }
  };

  const handleExportBackup = async () => {
    if (!session) return;
    const json = await exportMobileDatabaseJson(session.ownerId);
    await triggerDownloadOrShare(json, `iszi_backup_${Date.now()}.json`, 'Backup Data ISZI');
  };

  const handleExportCsv = async () => {
    let csv = 'Tanggal,Pelanggan,Metode,Total,SisaHutang\n';
    transactions.forEach((t) => {
      csv += `"${t.date}","${t.buyer}",${t.method},${t.total},${t.remaining}\n`;
    });
    await triggerDownloadOrShare(csv, `laporan_iszi_${Date.now()}.csv`, 'Laporan Transaksi ISZI');
  };

  const handleImportBackup = async (rawJson: string) => {
    if (!session) return;
    try {
      await importMobileDatabaseJson(session.ownerId, rawJson);
      await hydrateShop(session);
      showToast('Data berhasil di-restore!');
    } catch {
      showToast('Format JSON backup tidak valid.');
    }
  };

  if (booting) {
    return (
      <SafeAreaProvider>
        <View style={styles.bootWrap}>
          <ActivityIndicator size="large" color="#FACC15" />
          <Text style={styles.bootText}>Memuat ISZI Mobile-First...</Text>
        </View>
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safeArea} edges={['top', 'left', 'right']}>
        <StatusBar style={activeView === 'view-lobby' ? 'light' : darkMode ? 'light' : 'dark'} />

        {!session ? (
          <AuthScreen onAuthenticated={handleAuthenticated} />
        ) : (
          <View style={styles.mainWrap}>
            {activeView === 'view-lobby' ? (
              <LobbyScreen
                session={session}
                profile={profile}
                theme={theme}
                darkMode={darkMode}
                onNavigate={handleNavigate}
                onToggleDarkMode={handleToggleDarkMode}
                onExportBackup={handleExportBackup}
                onLogout={handleLogout}
              />
            ) : null}

            {activeView === 'view-cashier' ? (
              <CashierScreen
                menus={menus}
                categories={categories}
                cart={cart}
                buyerName={buyerName}
                editingTransactionId={editingTrxId}
                darkMode={darkMode}
                onChangeBuyerName={setBuyerName}
                onAddToCart={handleAddToCart}
                onUpdateQty={handleUpdateQty}
                onClearCart={handleClearCart}
                onShowBill={handleShowBill}
                onNavigate={handleNavigate}
              />
            ) : null}

            {activeView === 'view-stock' ? (
              <StockScreen
                menus={menus}
                categories={categories}
                darkMode={darkMode}
                onUpdateStock={handleUpdateStock}
                onBack={() => setActiveView('view-lobby')}
              />
            ) : null}

            {activeView === 'view-admin' ? (
              <AdminMenuScreen
                menus={menus}
                categories={categories}
                darkMode={darkMode}
                onAddCategory={handleAddCategory}
                onDeleteCategory={handleDeleteCategory}
                onAddMenu={handleAddMenu}
                onUpdateMenu={handleUpdateMenu}
                onDeleteMenu={handleDeleteMenu}
                onSeedDefaults={handleSeedDefaults}
                onBack={() => setActiveView('view-lobby')}
              />
            ) : null}

            {activeView === 'view-database' ? (
              <ReportsScreen
                transactions={transactions}
                shopName={profile.name}
                darkMode={darkMode}
                onSelectTrx={handleSelectTrx}
                onBack={() => setActiveView('view-lobby')}
              />
            ) : null}

            {activeView === 'view-table' ? (
              <TableScreen
                transactions={transactions}
                darkMode={darkMode}
                onSelectTrx={handleSelectTrx}
                onExportCsv={handleExportCsv}
                onBack={() => setActiveView('view-lobby')}
              />
            ) : null}

            {activeView === 'view-calculator' ? (
              <CalculatorScreen
                darkMode={darkMode}
                onFinishToCart={handleFinishManual}
                onBack={() => setActiveView('view-lobby')}
              />
            ) : null}

            {activeView === 'view-settings' ? (
              <SettingsScreen
                session={session}
                profile={profile}
                staff={staff}
                darkMode={darkMode}
                onUpdateProfile={handleUpdateProfile}
                onAddStaff={handleAddStaff}
                onExportBackup={handleExportBackup}
                onImportBackup={handleImportBackup}
                onNavigate={handleNavigate}
                onBack={() => setActiveView('view-lobby')}
              />
            ) : null}

            {activeView === 'view-studio' ? (
              <StudioScreen
                theme={theme}
                onSaveTheme={handleSaveTheme}
                onBack={() => setActiveView('view-settings')}
              />
            ) : null}

            {activeView !== 'view-calculator' ? (
              <AiAssistantWidget transactions={transactions} menus={menus} />
            ) : null}

            <BillModal
              visible={billVisible}
              mode={billMode}
              shopName={profile.name}
              shopAddress={profile.address}
              buyerName={buyerName}
              items={cart}
              total={cartTotal}
              viewedTrx={viewedTrx}
              userRole={session.role}
              isEditing={Boolean(editingTrxId)}
              onClose={() => setBillVisible(false)}
              onProcessPayment={handleProcessPayment}
              onEditTrx={handleEditTrx}
              onDeleteTrx={handleDeleteTrx}
              onNotify={(title, msg) => setDialog({ title, message: msg })}
            />
          </View>
        )}

        {toast ? (
          <View style={styles.toastWrap} pointerEvents="none">
            <Text style={styles.toastText}>{toast}</Text>
          </View>
        ) : null}

        <Modal visible={Boolean(dialog)} transparent animationType="fade">
          <View style={styles.dialogBackdrop}>
            <View style={styles.dialogCard}>
              <Text style={styles.dialogTitle}>{dialog?.title}</Text>
              <Text style={styles.dialogMsg}>{dialog?.message}</Text>
              <View style={styles.dialogBtns}>
                <TouchableOpacity
                  accessibilityRole="button"
                  onPress={() => setDialog(null)}
                  style={[styles.dialogBtn, { backgroundColor: '#E5E7EB' }]}
                >
                  <Text style={{ fontWeight: '700', color: '#374151' }}>
                    {dialog?.onConfirm ? 'Batal' : 'OK'}
                  </Text>
                </TouchableOpacity>
                {dialog?.onConfirm ? (
                  <TouchableOpacity
                    accessibilityRole="button"
                    onPress={dialog.onConfirm}
                    style={[styles.dialogBtn, { backgroundColor: '#DC2626' }]}
                  >
                    <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>
                      {dialog.confirmLabel || 'Ya'}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            </View>
          </View>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: '#111827' },
  mainWrap: { flex: 1 },
  bootWrap: {
    flex: 1,
    backgroundColor: '#111827',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  bootText: { color: '#E5E7EB', fontSize: 13, fontWeight: '600' },
  toastWrap: {
    position: 'absolute',
    top: 62,
    alignSelf: 'center',
    backgroundColor: '#111827',
    borderWidth: 1,
    borderColor: '#374151',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 999,
    elevation: 10,
  },
  toastText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },
  dialogBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  dialogCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
  },
  dialogTitle: { fontSize: 16, fontWeight: '800', color: '#111827', marginBottom: 6 },
  dialogMsg: { fontSize: 13, color: '#4B5563', marginBottom: 16, lineHeight: 19 },
  dialogBtns: { flexDirection: 'row', gap: 8 },
  dialogBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
});
