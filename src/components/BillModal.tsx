import React, { useState } from 'react';
import {
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { FontAwesome5 } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import type { CartItem, PaymentMethod, TransactionRecord, UserRole } from '../types/pos';
import { formatRupiah, generateReceiptHtml, generateReceiptText } from '../utils/posLogic';

interface BillModalProps {
  visible: boolean;
  mode: 'checkout' | 'view';
  shopName: string;
  shopAddress: string;
  buyerName: string;
  items: CartItem[];
  total: number;
  viewedTrx: TransactionRecord | null;
  userRole: UserRole;
  isEditing: boolean;
  onClose: () => void;
  onProcessPayment: (method: PaymentMethod, cashReceived?: number) => void;
  onEditTrx: (trx: TransactionRecord) => void;
  onDeleteTrx: (trx: TransactionRecord) => void;
  onNotify: (title: string, msg: string) => void;
}

export default function BillModal({
  visible,
  mode,
  shopName,
  shopAddress,
  buyerName,
  items,
  total,
  viewedTrx,
  userRole,
  isEditing,
  onClose,
  onProcessPayment,
  onEditTrx,
  onDeleteTrx,
  onNotify,
}: BillModalProps) {
  const [cashPromptOpen, setCashPromptOpen] = useState(false);
  const [cashInput, setCashInput] = useState('');
  const [waNumber, setWaNumber] = useState('');

  if (!visible) return null;

  const activeBuyer = mode === 'view' && viewedTrx ? viewedTrx.buyer : buyerName || 'Pelanggan';
  const activeItems = mode === 'view' && viewedTrx ? viewedTrx.items : items;
  const activeTotal = mode === 'view' && viewedTrx ? viewedTrx.total : total;
  const activeDate = mode === 'view' && viewedTrx ? viewedTrx.date : new Date().toLocaleString('id-ID');
  const activeMethod = mode === 'view' && viewedTrx ? viewedTrx.method : 'DRAFT';
  const activePaid = mode === 'view' && viewedTrx ? viewedTrx.paid : 0;
  const activeChange = mode === 'view' && viewedTrx ? viewedTrx.change : 0;
  const activeRemaining = mode === 'view' && viewedTrx ? viewedTrx.remaining : 0;
  const activeOperator = mode === 'view' && viewedTrx ? viewedTrx.operatorName : 'Admin';

  const handleSendWA = async () => {
    if (!viewedTrx) return;
    let cleanWa = waNumber.trim().replace(/\D/g, '');
    if (cleanWa.startsWith('0')) cleanWa = '62' + cleanWa.slice(1);
    const text = generateReceiptText(viewedTrx, shopName);
    const url = cleanWa
      ? `https://wa.me/${cleanWa}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    await Linking.openURL(url);
  };

  const handlePrintOrSavePdf = async () => {
    if (!viewedTrx) return;
    const html = generateReceiptHtml(viewedTrx, shopName, shopAddress);
    try {
      if (Platform.OS === 'web') {
        await Print.printAsync({ html });
      } else {
        const { uri } = await Print.printToFileAsync({ html });
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, { mimeType: 'application/pdf' });
        } else {
          onNotify('PDF Disimpan', `Struk disimpan di ${uri}`);
        }
      }
    } catch {
      onNotify('Info', 'Gagal membuat struk PDF.');
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade">
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.header}>
            <Text style={styles.title}>
              {mode === 'checkout' && isEditing ? 'Konfirmasi Revisi' : 'Detail Transaksi'}
            </Text>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Tutup Struk"
              onPress={onClose}
              style={styles.closeBtn}
            >
              <FontAwesome5 name="times" size={18} color="#4B5563" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.receiptPaper}>
            <Text style={styles.shopName}>{shopName || 'ISZI'}</Text>
            <Text style={styles.shopAddr}>{shopAddress || 'Nusadua Bali'}</Text>
            <Text style={styles.dateText}>{activeDate}</Text>

            <View style={styles.dashedBox}>
              <View style={styles.metaRow}>
                <Text style={styles.metaBold}>Plg: {activeBuyer}</Text>
                <Text style={styles.metaBold}>Kasir: {activeOperator}</Text>
              </View>
              <Text style={styles.methodLabel}>{activeMethod}</Text>
              {activeItems.map((item, idx) => (
                <View key={`${item.id}_${idx}`} style={styles.itemRow}>
                  <Text style={styles.itemName}>
                    {item.name} x{item.qty}
                  </Text>
                  <Text style={styles.itemPrice}>
                    {formatRupiah(item.price * item.qty)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalText}>TOTAL</Text>
              <Text style={styles.totalText}>{formatRupiah(activeTotal)}</Text>
            </View>

            {activeMethod === 'TUNAI' && activePaid > 0 ? (
              <View style={styles.extraBox}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemName}>Bayar:</Text>
                  <Text style={styles.itemPrice}>{formatRupiah(activePaid)}</Text>
                </View>
                <View style={styles.itemRow}>
                  <Text style={styles.itemName}>Kembali:</Text>
                  <Text style={styles.itemPrice}>{formatRupiah(activeChange)}</Text>
                </View>
              </View>
            ) : null}

            {activeRemaining > 0 ? (
              <View style={styles.extraBox}>
                <View style={styles.itemRow}>
                  <Text style={styles.itemName}>Dibayar:</Text>
                  <Text style={styles.itemPrice}>{formatRupiah(activePaid)}</Text>
                </View>
                <View style={styles.itemRow}>
                  <Text style={[styles.itemName, styles.debtText]}>Sisa Hutang:</Text>
                  <Text style={[styles.itemPrice, styles.debtText]}>
                    {formatRupiah(activeRemaining)}
                  </Text>
                </View>
              </View>
            ) : null}

            <Text style={styles.thanks}>
              Terima Kasih - Semoga sehat selalu dan dilancarkan usahanya
            </Text>
          </ScrollView>

          {mode === 'checkout' ? (
            <View style={styles.payActions}>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Bayar Tunai"
                onPress={() => {
                  setCashInput(String(activeTotal));
                  setCashPromptOpen(true);
                }}
                style={[styles.methodBtn, styles.tunaiBtn]}
              >
                <Text style={styles.tunaiTitle}>TUNAI</Text>
                <Text style={styles.methodSub}>Cash</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Catat Hutang"
                onPress={() => onProcessPayment('HUTANG')}
                style={[styles.methodBtn, styles.hutangBtn]}
              >
                <Text style={styles.hutangTitle}>HUTANG</Text>
                <Text style={styles.methodSub}>Bon/Credit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Bayar QRIS"
                onPress={() => onProcessPayment('QRIS')}
                style={[styles.methodBtn, styles.qrisBtn]}
              >
                <Text style={styles.qrisTitle}>QRIS</Text>
                <Text style={styles.methodSub}>Scan/Digital</Text>
              </TouchableOpacity>
            </View>
          ) : viewedTrx ? (
            <View style={styles.viewActions}>
              <TextInput
                accessibilityLabel="No WA Pelanggan"
                placeholder="No. WA Pelanggan (Cth: 0812...)"
                placeholderTextColor="#9CA3AF"
                keyboardType="phone-pad"
                value={waNumber}
                onChangeText={setWaNumber}
                style={styles.waInput}
              />
              <View style={styles.actionGrid}>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Kirim WA"
                  onPress={handleSendWA}
                  style={[styles.actionBtn, { backgroundColor: '#16A34A' }]}
                >
                  <FontAwesome5 name="whatsapp" size={16} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>Kirim WA</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Simpan PDF"
                  onPress={handlePrintOrSavePdf}
                  style={[styles.actionBtn, { backgroundColor: '#2563EB' }]}
                >
                  <FontAwesome5 name="file-pdf" size={15} color="#FFFFFF" />
                  <Text style={styles.actionBtnText}>PDF / Cetak</Text>
                </TouchableOpacity>
              </View>
              {userRole !== 'kasir' ? (
                <View style={styles.actionGrid}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Edit Transaksi"
                    onPress={() => onEditTrx(viewedTrx)}
                    style={[styles.actionBtn, styles.editBtn]}
                  >
                    <FontAwesome5 name="edit" size={14} color="#CA8A04" />
                    <Text style={[styles.actionBtnText, { color: '#CA8A04' }]}>
                      Edit / Revisi
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel="Hapus Transaksi"
                    onPress={() => onDeleteTrx(viewedTrx)}
                    style={[styles.actionBtn, styles.delBtn]}
                  >
                    <FontAwesome5 name="trash-alt" size={14} color="#DC2626" />
                    <Text style={[styles.actionBtnText, { color: '#DC2626' }]}>Hapus</Text>
                  </TouchableOpacity>
                </View>
              ) : null}
            </View>
          ) : null}
        </View>
      </View>

      <Modal visible={cashPromptOpen} transparent animationType="fade">
        <View style={styles.backdrop}>
          <View style={styles.cashCard}>
            <Text style={styles.cashTitle}>Total: {formatRupiah(activeTotal)}</Text>
            <Text style={styles.cashLabel}>Masukkan Jumlah Uang Diterima</Text>
            <TextInput
              accessibilityLabel="Nominal Uang Tunai"
              keyboardType="numeric"
              value={cashInput}
              onChangeText={setCashInput}
              style={styles.cashInput}
            />
            <View style={styles.cashActions}>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => setCashPromptOpen(false)}
                style={[styles.cashBtn, { backgroundColor: '#E5E7EB' }]}
              >
                <Text style={{ fontWeight: '700', color: '#374151' }}>Batal</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                onPress={() => {
                  setCashPromptOpen(false);
                  onProcessPayment('TUNAI', activeTotal);
                }}
                style={[styles.cashBtn, { backgroundColor: '#0EA5E9' }]}
              >
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>Uang Pas</Text>
              </TouchableOpacity>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Proses Pembayaran Tunai"
                onPress={() => {
                  const val = parseInt(cashInput, 10);
                  if (Number.isNaN(val)) return;
                  setCashPromptOpen(false);
                  onProcessPayment('TUNAI', val);
                }}
                style={[styles.cashBtn, { backgroundColor: '#16A34A' }]}
              >
                <Text style={{ fontWeight: '700', color: '#FFFFFF' }}>Proses</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    width: '100%',
    maxWidth: 390,
    maxHeight: '90%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: { fontWeight: '700', fontSize: 15, color: '#374151' },
  closeBtn: { padding: 4 },
  receiptPaper: { padding: 18, backgroundColor: '#FFFFFF' },
  shopName: { fontWeight: '800', fontSize: 16, textAlign: 'center', color: '#111827' },
  shopAddr: { fontSize: 11, textAlign: 'center', color: '#6B7280', marginBottom: 2 },
  dateText: { fontSize: 11, textAlign: 'center', color: '#6B7280', marginBottom: 10 },
  dashedBox: {
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    paddingVertical: 10,
    marginVertical: 8,
  },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  metaBold: { fontSize: 12, fontWeight: '700', color: '#111827' },
  methodLabel: { fontSize: 11, color: '#6B7280', textAlign: 'right', marginBottom: 6 },
  itemRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 2 },
  itemName: { fontSize: 12, color: '#1F2937' },
  itemPrice: { fontSize: 12, color: '#1F2937', fontWeight: '600' },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  totalText: { fontSize: 17, fontWeight: '800', color: '#111827' },
  extraBox: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#CBD5E1',
    marginTop: 8,
    paddingTop: 8,
  },
  debtText: { color: '#DC2626', fontWeight: '700' },
  thanks: { fontSize: 11, color: '#9CA3AF', textAlign: 'center', marginTop: 18, marginBottom: 6 },
  payActions: {
    flexDirection: 'row',
    gap: 8,
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  methodBtn: {
    flex: 1,
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  tunaiBtn: { backgroundColor: '#DCFCE7', borderColor: '#22C55E' },
  hutangBtn: { backgroundColor: '#FEE2E2', borderColor: '#EF4444' },
  qrisBtn: { backgroundColor: '#F3E8FF', borderColor: '#A855F7' },
  tunaiTitle: { fontWeight: '800', color: '#15803D', fontSize: 13 },
  hutangTitle: { fontWeight: '800', color: '#B91C1C', fontSize: 13 },
  qrisTitle: { fontWeight: '800', color: '#7E22CE', fontSize: 13 },
  methodSub: { fontSize: 10, color: '#4B5563' },
  viewActions: {
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    gap: 8,
  },
  waInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    backgroundColor: '#FFFFFF',
    color: '#111827',
  },
  actionGrid: { flexDirection: 'row', gap: 8 },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 8,
  },
  actionBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 13 },
  editBtn: { backgroundColor: '#FEFCE8', borderWidth: 1, borderColor: '#FEF08A' },
  delBtn: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  cashCard: {
    width: '100%',
    maxWidth: 340,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    padding: 18,
  },
  cashTitle: { fontSize: 18, fontWeight: '800', color: '#111827', marginBottom: 4 },
  cashLabel: { fontSize: 12, color: '#6B7280', marginBottom: 10 },
  cashInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 14,
    color: '#111827',
  },
  cashActions: { flexDirection: 'row', gap: 8 },
  cashBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
});
