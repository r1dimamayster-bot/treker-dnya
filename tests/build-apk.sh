#!/bin/bash
# Повна збірка debug-APK Трекера дня у WSL.
# Канонічні файли проєкту — в репо F:\1127\treker-dnya\mobile\
# Робоча кімната збірки — ~/treker-mobile (швидка ext4)
source ~/wsl-env.sh
set -e

cp /mnt/f/1127/treker-dnya/mobile/package.json ~/treker-mobile/
cp /mnt/f/1127/treker-dnya/mobile/capacitor.config.json ~/treker-mobile/
cp /mnt/f/1127/treker-dnya/mobile/sync-web.mjs ~/treker-mobile/
cp /mnt/f/1127/treker-dnya/mobile/mobile.js ~/treker-mobile/
cd ~/treker-mobile

echo "== 1/5 sync web assets =="
WEB_SRC=/mnt/f/1127/treker-dnya node sync-web.mjs

echo "== 2/5 cap sync =="
npx cap sync android 2>&1 | tail -2

cp /mnt/f/1127/treker-dnya/mobile/patch-android.mjs ~/treker-mobile/
node ~/treker-mobile/patch-android.mjs

echo "== 3/5 icons+splash =="
cp -r /mnt/f/1127/treker-dnya/mobile/android-res/* ~/treker-mobile/android/app/src/main/res/

echo "sdk.dir=$ANDROID_HOME" > android/local.properties

echo "== 4/5 gradle assembleDebug (перший раз качає ~400МБ) =="
cd android
./gradlew assembleDebug --no-daemon 2>&1 | tail -8

APK=app/build/outputs/apk/debug/app-debug.apk
if [ -f "$APK" ]; then
  echo "== 5/5 copy out =="
  mkdir -p /mnt/f/1127/treker-dnya/mobile/dist
  cp "$APK" /mnt/f/1127/treker-dnya/mobile/dist/treker-dnya-debug.apk
  ls -la /mnt/f/1127/treker-dnya/mobile/dist/
  echo "== APK ГОТОВИЙ: F:\\1127\\treker-dnya\\mobile\\dist\\treker-dnya-debug.apk =="
else
  echo "!! APK не знайдено"
  exit 1
fi
