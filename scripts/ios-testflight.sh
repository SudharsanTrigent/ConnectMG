#!/bin/bash
# Builds the TestFlight IPA with the settings in .env.release. It does not upload.
# Usage: npm run ios:testflight -- <build number>   (raise the number for every upload)
set -euo pipefail
cd "$(dirname "$0")/.."

BUILD_NUMBER="${1:-}"
if ! [[ "$BUILD_NUMBER" =~ ^[1-9][0-9]*$ ]]; then
  echo "Give a build number, for example: npm run ios:testflight -- 1" >&2
  exit 1
fi

# react-native-config falls back to an empty config when the file is missing,
# so stop here instead of shipping an app that cannot start.
ENV_FILE=".env.release"
if [ ! -f "$ENV_FILE" ]; then
  echo "$ENV_FILE is missing. Copy .env.example to $ENV_FILE and fill it in." >&2
  exit 1
fi
if [ -e /tmp/envfile ]; then
  echo "/tmp/envfile exists and would override $ENV_FILE. Remove it first." >&2
  exit 1
fi
for name in TX_BASE_URL TX_API_LOGIN TX_API_SECRET FL_BASE_URL FL_API_LOGIN FL_API_SECRET; do
  if ! grep -qE "^${name}=.*[^[:space:]]" "$ENV_FILE"; then
    echo "$name is empty in $ENV_FILE." >&2
    exit 1
  fi
done

OUT="ios/build/testflight"
ARCHIVE="$OUT/ConnectMG-$BUILD_NUMBER.xcarchive"

npm run build:map
ENVFILE="$ENV_FILE" xcodebuild archive \
  -workspace ios/ConnectMG.xcworkspace \
  -scheme ConnectMG \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$ARCHIVE" \
  -allowProvisioningUpdates \
  CURRENT_PROJECT_VERSION="$BUILD_NUMBER"
xcodebuild -exportArchive \
  -archivePath "$ARCHIVE" \
  -exportPath "$OUT/ipa-$BUILD_NUMBER" \
  -exportOptionsPlist ios/ExportOptions.plist \
  -allowProvisioningUpdates

echo "IPA folder: $OUT/ipa-$BUILD_NUMBER"
