#!/usr/bin/env bash
set -euo pipefail

# Membuat keystore rilis permanen agar setiap APK baru BISA di-update tanpa uninstall.
# JANGAN PERNAH menghapus atau menimpa file keystore ini setelah APK pertama dirilis!

KEYSTORE_FILE="${1:-reelquran-release.keystore}"
KEY_ALIAS="${2:-reelquran}"

if [ -f "$KEYSTORE_FILE" ]; then
  echo "File $KEYSTORE_FILE sudah ada. Simpan file ini dengan aman dan jangan ditimpa!"
  exit 0
fi

keytool -genkeypair -v \
  -storetype PKCS12 \
  -keystore "$KEYSTORE_FILE" \
  -alias "$KEY_ALIAS" \
  -keyalg RSA \
  -keysize 2048 \
  -validity 10000 \
  -dname "CN=Reel Quran, OU=Mobile, O=ReelQuran, L=Jakarta, S=ID, C=ID"

echo ""
echo "Keystore berhasil dibuat: $KEYSTORE_FILE"
echo "Tambahkan 4 GitHub Secrets di Settings -> Secrets and variables -> Actions:"
echo "  1. KEYSTORE_BASE64   : output perintah 'base64 -w 0 $KEYSTORE_FILE'"
echo "  2. KEYSTORE_PASSWORD : password keystore yang baru Anda buat"
echo "  3. KEY_ALIAS         : $KEY_ALIAS"
echo "  4. KEY_PASSWORD      : password key (biasanya sama dengan KEYSTORE_PASSWORD)"
echo ""
base64 -w 0 "$KEYSTORE_FILE" > "${KEYSTORE_FILE}.base64.txt" 2>/dev/null || base64 "$KEYSTORE_FILE" > "${KEYSTORE_FILE}.base64.txt"
echo "File base64 siap disalin: ${KEYSTORE_FILE}.base64.txt (JANGAN commit ke GitHub!)"
