#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
out="${BUILD_DIR:-$PWD/build}"
app="$out/医定行.app"
dest="$app/Contents"
mkdir -p "$dest/MacOS" "$dest/Resources"
tmp=$(mktemp -d "$out/mac.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
mkdir "$tmp/AppIcon.iconset"
for n in 16 32 128 256 512; do
  for s in 1 2; do
    label="icon_${n}x${n}"; if [ "$s" = 2 ]; then label="${label}@2x"; fi
    sips -z "$((n*s))" "$((n*s))" ios/Assets.xcassets/AppIcon.appiconset/AppIcon.png --out "$tmp/AppIcon.iconset/$label.png" >/dev/null
  done
done
iconutil -c icns "$tmp/AppIcon.iconset" -o "$dest/Resources/AppIcon.icns"
cp web/Campus41.json "$dest/Resources/"
cp index.html "$dest/Resources/index.html"
python3 - "$dest" <<'PY'
from pathlib import Path
import sys,plistlib
p=Path(sys.argv[1])/'Info.plist'
p.write_bytes(plistlib.dumps(dict(CFBundleName='医定行',CFBundleDisplayName='医定行',CFBundleDevelopmentRegion='zh_CN',CFBundleIdentifier='app.weber.ydx.mac',CFBundleExecutable='YiDingXing',CFBundleIconFile='AppIcon',CFBundleVersion='49',CFBundleShortVersionString='4.8',CFBundlePackageType='APPL',LSMinimumSystemVersion='13.0',NSHighResolutionCapable=True,NSPrincipalClass='NSApplication',NSLocalNetworkUsageDescription='在本地网络内与选定设备同步学习数据。')))
PY
xcrun swiftc -parse-as-library -O -swift-version 5 -target arm64-apple-macos13.0 mac/Main.swift ios/Archive.swift ios/Portal.swift -o "$dest/MacOS/YiDingXing"
codesign --force --sign - --timestamp=none "$app"
codesign --verify --strict --deep --verbose=2 "$app"
if [ "${SMOKE:-0}" = 1 ]; then "$dest/MacOS/YiDingXing" --smoke; fi
