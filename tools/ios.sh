#!/usr/bin/env bash
# Compile a simulator-only .app. No installation, signing identity or device required.
set -euo pipefail
cd "$(dirname "$0")/.."
out=${BUILD_DIR:-"$PWD/build"}
unset BUILD_DIR
mkdir -p "$out"
out=$(cd "$out" && pwd)
[[ -f index.html ]] || { echo '请先运行 python3 build.py' >&2; exit 1; }
# The generated project ships with the source. Only regeneration needs XcodeGen.
if [[ ! -f YiDingXing.xcodeproj/project.pbxproj || ${REGENERATE_PROJECT:-0} == 1 ]]; then
  xcodegen generate
fi
if ! xcodebuild -project YiDingXing.xcodeproj -scheme YiDingXing -configuration Debug \
  -destination 'generic/platform=iOS Simulator' -derivedDataPath "$out/ios" \
  CODE_SIGNING_ALLOWED=NO build > "$out/ios.log" 2>&1; then
  tail -80 "$out/ios.log" >&2
  exit 1
fi
app="$out/ios/Build/Products/Debug-iphonesimulator/YiDingXing.app"
test -x "$app/YiDingXing"
cmp index.html "$app/index.html"
printf '已生成模拟器应用  %s\n' "$app"
