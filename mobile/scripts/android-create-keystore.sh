#!/usr/bin/env bash
# One-time: creates the Play upload key and android/keystore.properties.
# Back up all4all-upload.jks and the passwords somewhere safe (password manager).
# Losing them means asking Google Play support for an upload key reset.
set -euo pipefail
cd "$(dirname "$0")/../android"
[ -f all4all-upload.jks ] && { echo "all4all-upload.jks already exists"; exit 1; }
read -rsp "Choose a keystore password (min 6 chars): " PW; echo
keytool -genkeypair -v -keystore all4all-upload.jks -alias all4all-upload \
  -keyalg RSA -keysize 2048 -validity 10000 -storepass "$PW" -keypass "$PW" \
  -dname "CN=All4All, O=All4All, C=PT"
cat > keystore.properties <<PROPS
storeFile=all4all-upload.jks
storePassword=$PW
keyAlias=all4all-upload
keyPassword=$PW
PROPS
chmod 600 keystore.properties all4all-upload.jks
echo "Created android/all4all-upload.jks and android/keystore.properties (both gitignored)."
