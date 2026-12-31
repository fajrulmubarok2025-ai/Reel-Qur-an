param(
  [string]$KeystoreFile = "reelquran-release.keystore",
  [string]$KeyAlias = "reelquran"
)

# Membuat keystore rilis permanen di Windows (PowerShell)
# agar setiap APK baru BISA di-update langsung tanpa uninstall.
# JANGAN PERNAH commit file .keystore atau .base64.txt ke GitHub!

if (Test-Path $KeystoreFile) {
  Write-Host "File $KeystoreFile sudah ada. Simpan aman dan jangan ditimpa!" -ForegroundColor Yellow
  exit 0
}

keytool -genkeypair -v `
  -storetype PKCS12 `
  -keystore $KeystoreFile `
  -alias $KeyAlias `
  -keyalg RSA `
  -keysize 2048 `
  -validity 10000 `
  -dname "CN=Reel Quran, OU=Mobile, O=ReelQuran, L=Jakarta, S=ID, C=ID"

if ($LASTEXITCODE -ne 0) {
  Write-Host "Pastikan Java JDK (keytool) sudah terpasang di PATH." -ForegroundColor Red
  exit 1
}

$bytes = [System.IO.File]::ReadAllBytes((Resolve-Path $KeystoreFile))
$base64 = [System.Convert]::ToBase64String($bytes)
$outFile = "$KeystoreFile.base64.txt"
[System.IO.File]::WriteAllText($outFile, $base64)

Write-Host ""
Write-Host "Keystore berhasil dibuat: $KeystoreFile" -ForegroundColor Green
Write-Host "File base64 siap disalin: $outFile (JANGAN commit ke GitHub!)" -ForegroundColor Cyan
Write-Host "Tambahkan 4 GitHub Secrets di Settings -> Secrets and variables -> Actions:"
Write-Host "  1. KEYSTORE_BASE64   : isi seluruh teks dari file $outFile"
Write-Host "  2. KEYSTORE_PASSWORD : password keystore yang baru Anda buat"
Write-Host "  3. KEY_ALIAS         : $KeyAlias"
Write-Host "  4. KEY_PASSWORD      : password key (sama dengan KEYSTORE_PASSWORD)"
