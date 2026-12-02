#!/usr/bin/env bash
# Usage: scripts/ios-archive.sh <marketingVersion> <buildNumber> <APPLE_TEAM_ID>
# Needs full Xcode (not just Command Line Tools) and an Apple Developer account
# signed in under Xcode > Settings > Accounts. Uploads with automatic signing.
set -euo pipefail
cd "$(dirname "$0")/.."
MV=${1:?marketingVersion}; BN=${2:?buildNumber}; TEAM=${3:?Apple Team ID}
npx cap sync ios
cd ios/App
xcodebuild -project App.xcodeproj -scheme App -configuration Release \
  -destination 'generic/platform=iOS' -archivePath ../../build/All4All.xcarchive \
  MARKETING_VERSION="$MV" CURRENT_PROJECT_VERSION="$BN" DEVELOPMENT_TEAM="$TEAM" \
  CODE_SIGN_STYLE=Automatic -allowProvisioningUpdates archive
sed "s/__TEAM_ID__/$TEAM/" ../../scripts/ExportOptions.plist > ../../build/ExportOptions.plist
xcodebuild -exportArchive -archivePath ../../build/All4All.xcarchive \
  -exportOptionsPlist ../../build/ExportOptions.plist -exportPath ../../build/ios \
  -allowProvisioningUpdates
echo "Uploaded to App Store Connect (destination=upload). Check TestFlight in ~15 min."
