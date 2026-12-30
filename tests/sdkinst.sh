#!/bin/bash
source ~/wsl-env.sh
( yes || true ) | "$HOME/tools/android-sdk/cmdline-tools/latest/bin/sdkmanager" --sdk_root="$ANDROID_HOME" "platform-tools" "platforms;android-35" "build-tools;35.0.0" 2>&1 | tail -6
echo "== licenses:"
ls "$ANDROID_HOME/licenses/" 2>/dev/null | wc -l
echo "== sdk dirs:"
ls "$ANDROID_HOME/"
