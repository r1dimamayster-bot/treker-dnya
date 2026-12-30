#!/bin/bash
# Встановлення Node+JDK+Android SDK у WSL (без sudo, у ~/tools)
set -e
mkdir -p ~/tools ~/tmp-dl
cd ~/tools

if [ ! -x ~/tools/node/bin/node ]; then
  echo "== node =="
  curl -sL -o ~/tmp-dl/node.tar.xz https://nodejs.org/dist/v26.15.1/node-v26.15.1-linux-x64.tar.xz
  mkdir -p ~/tools/node && tar -xJf ~/tmp-dl/node.tar.xz -C ~/tools/node --strip-components=1
fi
echo "node: $(~/tools/node/bin/node --version)"

if [ ! -x ~/tools/jdk-17/bin/java ]; then
  echo "== jdk =="
  curl -sL -o ~/tmp-dl/jdk.tar.gz "https://aka.ms/download-jdk/microsoft-jdk-17-linux-x64.tar.gz"
  mkdir -p ~/tools/jdk-17 && tar -xzf ~/tmp-dl/jdk.tar.gz -C ~/tools/jdk-17 --strip-components=1
fi
echo "java: $(~/tools/jdk-17/bin/java -version 2>&1 | head -1)"

if [ ! -x ~/tools/android-sdk/cmdline-tools/latest/bin/sdkmanager ]; then
  echo "== android cmdline-tools =="
  curl -sL -o ~/tmp-dl/cmdtools.zip https://dl.google.com/android/repository/commandlinetools-linux-11076708_latest.zip
  mkdir -p ~/tools/android-sdk/cmdline-tools
  cd ~/tmp-dl && unzip -q -o cmdtools.zip -d ct-tmp
  mkdir -p ~/tools/android-sdk/cmdline-tools/latest
  cp -r ct-tmp/cmdline-tools/* ~/tools/android-sdk/cmdline-tools/latest/
  rm -rf ct-tmp
fi
echo "sdkmanager ready"

export ANDROID_HOME=~/tools/android-sdk
export JAVA_HOME=~/tools/jdk-17
export PATH=$JAVA_HOME/bin:$PATH

if [ ! -d ~/tools/android-sdk/platforms/android-35 ]; then
  echo "== sdk packages (цей крок качає ~200МБ) =="
  yes | ~/tools/android-sdk/cmdline-tools/latest/bin/sdkmanager --sdk_root=$ANDROID_HOME --licenses > /dev/null 2>&1 || true
  ~/tools/android-sdk/cmdline-tools/latest/bin/sdkmanager --sdk_root=$ANDROID_HOME "platform-tools" "platforms;android-35" "build-tools;35.0.0" 2>&1 | tail -2
fi
echo "== DONE =="
ls ~/tools/android-sdk/
