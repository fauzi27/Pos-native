# ISZI — Aplikasi Kasir Android (Expo / React Native)

Aplikasi Kasir (POS) **mobile-first** berbasis **Expo (React Native + TypeScript)** dengan dukungan **Login Google / Gmail** dan penyimpanan lokal perangkat (`@react-native-async-storage/async-storage`) sehingga tetap berjalan 100% offline.

## Fitur Utama
- **Login Google / Gmail & Akun Lokal**: Masuk menggunakan akun Google/Gmail (via `expo-auth-session`), atau daftar usaha & akun kasir lokal.
- **Penyimpanan Mobile-First (Offline-First)**: Semua menu, kategori, stok, transaksi, profil usaha, dan tema tersimpan langsung di penyimpanan HP (`AsyncStorage`), serta mendukung Backup/Restore JSON & Export CSV/PDF.
- **Kasir Menu & Kalkulator Manual**: Pencarian cepat, filter kategori, favorit, keranjang pelanggan, dan input harga manual.
- **Pembayaran Fleksibel**: Mendukung **TUNAI** (hitung kembalian otomatis / catat sisa sebagai hutang), **QRIS**, dan **HUTANG**.
- **Struk Digital & Cetak**: Kirim struk via WhatsApp atau simpan/cetak PDF.
- **Manajemen Stok, Laporan Analitik & Tabel Rekap**: Filter periode, menu terlaris, hutang terbanyak, pelanggan setia, dan edit/revisi transaksi.
- **Studio Tampilan & Asisten AI**: Kustomisasi warna/icon lobi dan asisten bisnis pintar.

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

## Konfigurasi Google OAuth (Opsional untuk Login Google Popup)
Salin `.env.example` menjadi `.env` lalu isi `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` dan `EXPO_PUBLIC_GOOGLE_ANDROID_CLIENT_ID` dari Google Cloud Console (`scheme: "iszi"`).
