#!/bin/bash
# Fabrique « Ma journée.app » (Apple Silicon et Intel). Sur un Mac avec Xcode 26 ou plus : mac/build.sh [dossier de sortie] [ESSAI]
set -euo pipefail
cd "$(dirname "$0")"
S="${1:-dist}"; A="$S/Ma journée.app"; SRC=(main.swift); OPT=()
if [ "${2:-}" = ESSAI ]; then SRC+=(Essai.swift); OPT=(-D ESSAI); fi
rm -rf "$A"; mkdir -p "$A/Contents/MacOS" "$A/Contents/Resources"
T=$(mktemp -d)
for a in arm64 x86_64; do
  xcrun swiftc -O -swift-version 5 ${OPT[@]+"${OPT[@]}"} -target $a-apple-macos14.0 -module-name MaJournee "${SRC[@]}" -o "$T/$a"
done
lipo -create "$T/arm64" "$T/x86_64" -output "$A/Contents/MacOS/MaJournee"
cp Info.plist "$A/Contents/Info.plist"
cp verre.css pont.js "$A/Contents/Resources/"
cp ../index.html "$A/Contents/Resources/page.html"
xcrun actool AppIcon.icon --compile "$A/Contents/Resources" --app-icon AppIcon --platform macosx --target-device mac \
  --minimum-deployment-target 14.0 --output-partial-info-plist "$T/icone.plist" --errors --warnings
# Signature locale : l'appli n'est pas validée par Apple, il faut l'autoriser à la première ouverture.
codesign --force --sign - "$A"
codesign --verify --strict --verbose=2 "$A"
