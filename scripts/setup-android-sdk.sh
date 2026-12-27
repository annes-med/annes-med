#!/usr/bin/env bash
# Install the Android SDK needed to build an APK from an Expo / React Native app.
# Needs network access to dl.google.com. Safe to run again.
# Usage: bash scripts/setup-android-sdk.sh && export ANDROID_HOME=/opt/android-sdk
set -euo pipefail
export ANDROID_HOME="${ANDROID_HOME:-/opt/android-sdk}"
BASE=https://dl.google.com/android/repository
SM="$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager"

# React Native's Gradle plugin asks for a Java 17 toolchain
if [ ! -x /usr/lib/jvm/java-17-openjdk-amd64/bin/javac ]; then
  apt-get update -qq
  DEBIAN_FRONTEND=noninteractive apt-get install -y -qq openjdk-17-jdk-headless >/dev/null
fi

if [ ! -x "$SM" ]; then
  tmp=$(mktemp -d)
  trap 'rm -rf "$tmp"' EXIT
  curl -fsSL "$BASE/repository2-3.xml" -o "$tmp/repo.xml"
  zip=$(grep -oE 'commandlinetools-linux-[0-9]+_latest\.zip' "$tmp/repo.xml" | sort -t- -k3 -n | tail -1)
  curl -fsSL "$BASE/$zip" -o "$tmp/tools.zip"
  unzip -q "$tmp/tools.zip" -d "$tmp"
  mkdir -p "$ANDROID_HOME/cmdline-tools"
  mv "$tmp/cmdline-tools" "$ANDROID_HOME/cmdline-tools/latest"
fi

# "yes" ends with SIGPIPE once every licence is accepted
(yes 2>/dev/null || true) | "$SM" --licenses >/dev/null 2>&1 || true

# Versions used by Expo SDK 58 / React Native 0.88
"$SM" "platform-tools" "platforms;android-37.0" "platforms;android-36" \
  "build-tools;37.0.0" "ndk;27.1.12297006" "cmake;3.22.1" >/dev/null

for p in platform-tools/adb platforms/android-37.0/android.jar build-tools/37.0.0/aapt2 \
         ndk/27.1.12297006/source.properties cmake/3.22.1/bin/cmake; do
  [ -e "$ANDROID_HOME/$p" ] || { echo "Missing: $p" >&2; exit 1; }
done
echo "Android SDK ready in $ANDROID_HOME"
