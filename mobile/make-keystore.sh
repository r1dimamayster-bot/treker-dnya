#!/bin/bash
# Створення релізного keystore для підпису AAB (одноразово!)
set -e
cd /mnt/f/1127/treker-dnya/mobile
export PATH="$HOME/tools/jdk-21/bin:$PATH"
if [ -f treker-release.keystore ]; then echo "keystore вже існує — не перезаписую"; exit 0; fi
KS_PASS=$(openssl rand -hex 16)
printf '%s' "$KS_PASS" > keystore-pass.txt
chmod 600 keystore-pass.txt
keytool -genkeypair -v -keystore treker-release.keystore -alias treker \
  -keyalg RSA -keysize 2048 -validity 10950 \
  -storepass "$KS_PASS" -keypass "$KS_PASS" \
  -dname "CN=Treker Dnya, OU=Mobile, O=Treker Dnya, L=Kyiv, ST=Kyiv, C=UA" 2>&1 | tail -2
ls -la treker-release.keystore
echo "OK: пароль у keystore-pass.txt (не комітити!)"
