# ISZI Kasir — Android Native

ISZI sedang dimigrasikan dari Expo/React Native ke aplikasi Android native berbasis **Kotlin, Jetpack Compose, Material 3, dan Room**. Proyek baru berada di [`android-native/`](android-native/); kode Expo lama masih disimpan di root sebagai referensi migrasi.

## Fitur native

- Kasir offline-first dengan pencarian/kategori produk, keranjang, tunai, QRIS, dan pencatatan hutang.
- Produk dan stok tersimpan di database lokal Room; transaksi mengurangi stok dalam transaksi database yang sama.
- Ringkasan penjualan, daftar transaksi, berbagi struk teks, dan ekspor laporan CSV melalui Android Sharesheet.
- Profil usaha, preferensi mode gelap, dan daftar staf.
- Akun lokal memakai salt dan PBKDF2; kata sandi tidak disimpan dalam teks biasa.

## Menjalankan

Gunakan Android Studio dengan JDK 17, Android SDK 35, dan perangkat Android 8.0 (API 26) atau lebih baru, lalu buka folder `android-native/` dan jalankan konfigurasi Gradle `app`.

```bash
cd android-native
./gradlew :app:assembleDebug
```

APK debug akan dibuat di `app/build/outputs/apk/debug/`.

## Catatan migrasi

Versi native saat ini menyimpan data secara lokal di perangkat. Google Sign-In, sinkronisasi Firestore, backup/restore JSON, dan migrasi otomatis data dari versi Expo belum dipasang; integrasi Google/Firebase native memerlukan konfigurasi OAuth Android dan proses migrasi data yang aman. Data versi lama tidak otomatis terbawa ke aplikasi ini. Aplikasi native ini tidak menambahkan paket langganan atau paywall.
