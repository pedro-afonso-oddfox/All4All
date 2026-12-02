#!/usr/bin/env bash
# Usage: scripts/android-release.sh <versionName> <versionCode>
# e.g.   scripts/android-release.sh 1.0.0 1   (versionCode must increase every upload)
set -euo pipefail
cd "$(dirname "$0")/.."
VN=${1:?versionName}; VC=${2:?versionCode}
[ -f android/keystore.properties ] || { echo "Run scripts/android-create-keystore.sh first"; exit 1; }
npx cap sync android
(cd android && ./gradlew --no-daemon bundleRelease -PversionName="$VN" -PversionCode="$VC")
echo "Upload: android/app/build/outputs/bundle/release/app-release.aab"
