# ISZI — Aplikasi Kasir Android (Expo / React Native)

Aplikasi Kasir (POS) berbasis **Expo (React Native + TypeScript)** dengan sinkronisasi **Cloud Firestore & Firebase Auth (`posnative2026`)** serta penyimpanan cache lokal (`@react-native-async-storage/async-storage`) agar tetap cepat dan bisa dipakai offline maupun saat ganti HP.

## Fitur Utama
- **Login Google (Cloud Sync) & Akun Lokal**: Masuk dengan Google untuk sinkronisasi otomatis ke Firestore saat ganti HP, atau gunakan akun kasir lokal di perangkat.
- **Penyimpanan Hybrid (Firestore + Offline-First)**: Menu, kategori, stok, transaksi, profil usaha, karyawan, dan tema tersimpan di cache lokal HP sekaligus disinkronkan ke Cloud Firestore.
- **Kasir Menu & Kalkulator Manual**: Pencarian cepat, filter kategori, favorit, keranjang pelanggan, dan input harga manual.
- **Pembayaran Fleksibel**: Mendukung **TUNAI** (hitung kembalian otomatis / catat sisa sebagai hutang), **QRIS**, dan **HUTANG**.
- **Struk Digital & Cetak**: Kirim struk via WhatsApp atau simpan/cetak PDF.
- **Manajemen Stok, Laporan Analitik & Tabel Rekap**: Filter periode, menu terlaris, hutang terbanyak, pelanggan setia, export CSV/JSON, dan edit transaksi.
- **Studio Tampilan**: Kustomisasi warna/icon lobi kasir.

## Cara Menjalankan di Termux (Android + Expo Go)

```bash
npm install
npx expo start
```

Buka aplikasi **Expo Go** di HP Anda lalu scan QR code atau masukkan URL Metro yang muncul di Termux.

## Build APK Android (EAS Build)

```bash
npm install -g eas-cli
eas login
eas build -p android --profile preview
```
