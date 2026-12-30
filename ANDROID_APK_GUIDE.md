# Panduan Build APK Reel Quran di GitHub & Update Tanpa Uninstall

Repository ini sudah dilengkapi konfigurasi **Capacitor Android** (`id.reelquran.app`), **GitHub Actions CI/CD** (`.github/workflows/build-apk.yml`), serta **pemeriksa pembaruan otomatis di dalam aplikasi**.

## Mengapa APK Bisa Update Tanpa Uninstall?

Android mengizinkan instalasi APK baru langsung menimpa versi lama (tanpa menghapus data bookmark, catatan, atau riwayat baca) jika **3 syarat ini terpenuhi**:

1. **`applicationId` selalu sama**: `id.reelquran.app` (terkunci di `capacitor.config.ts` dan workflow).
2. **`versionCode` selalu meningkat**: Workflow otomatis menghitung `base versionCode + GITHUB_RUN_NUMBER`.
3. **Kunci tanda tangan (keystore) selalu sama**: Menggunakan GitHub Secrets permanen, bukan kunci sementara.

---

## Langkah 1 — Buat Keystore Permanen (Cukup 1 Kali Seumur Hidup)

Di komputer/terminal lokal yang memiliki Java (`keytool`), jalankan:

```bash
chmod +x scripts/setup-signing.sh
./scripts/setup-signing.sh
```

> Simpan `reelquran-release.keystore` di tempat aman pribadi (misalnya Google Drive pribadi terenkripsi). **Jangan pernah commit file `.keystore` atau `.base64.txt` ke GitHub!**

---

## Langkah 2 — Isi GitHub Secrets

Buka repository GitHub Anda → **Settings** → **Secrets and variables** → **Actions** → **New repository secret**, lalu tambahkan 4 secret berikut:

| Nama Secret | Isi |
| --- | --- |
| `KEYSTORE_BASE64` | Isi teks dari file `reelquran-release.keystore.base64.txt` |
| `KEYSTORE_PASSWORD` | Password keystore yang Anda buat |
| `KEY_ALIAS` | `reelquran` (atau alias yang Anda pakai) |
| `KEY_PASSWORD` | Password key |

---

## Langkah 3 — Push ke GitHub & Unduh APK Pertama

Setiap kali Anda melakukan `git push` ke branch `main`, membuat tag `v1.1.0`, atau menekan **Run workflow** di tab **Actions**:

1. GitHub Actions otomatis menjalankan `npm run build`, sinkronisasi Capacitor Android, menandatangani APK dengan keystore permanen Anda, dan meningkatkan `versionCode`.
2. APK hasil build langsung tersedia di:
   - Tab **Releases** (unduh `ReelQuran.apk`), atau
   - Link tetap rilis terbaru:
     `https://github.com/USERNAME/REPO/releases/latest/download/ReelQuran.apk`

---

## Langkah 4 — Aktifkan Cek Pembaruan di Dalam Aplikasi

Buka menu **Setelan → Pembaruan Aplikasi & APK** di dalam Reel Quran:

1. Masukkan alamat repository GitHub Anda (contoh: `username/reel-quran`).
2. Tekan **Simpan & Periksa**.
3. Setiap ada rilis baru di GitHub Releases, aplikasi akan otomatis menampilkan pemberitahuan versi terbaru beserta tombol **Unduh APK Terbaru**.
4. Instal APK langsung di atas versi lama — **tidak perlu uninstall**, seluruh bookmark, catatan pribadi, riwayat baca, dan target harian tetap utuh!

---

## Menaikkan Versi Semantik (Opsional)

Edit `public/version.json`:

```json
{
  "version": "1.1.0",
  "versionCode": 10001
}
```

Atau buat Git tag saat rilis:

```bash
git tag v1.1.0
git push origin v1.1.0
```
