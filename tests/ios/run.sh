#!/usr/bin/env bash
# Exercise the six sample questions in a disposable simulator.
set -euo pipefail
cd "$(dirname "$0")/../.."
root="$PWD"
mkdir -p build
tmp=$(mktemp -d "$root/build/ios-qa.XXXXXX")
cp -R ios index.html web/Campus41.json tests/ios/Smoke tests/ios/project.yml "$tmp/"
cd "$tmp"
xcodegen generate
dev=$(xcrun simctl create Ydx-Test com.apple.CoreSimulator.SimDeviceType.iPhone-14-Pro-Max "${1:?请指定已安装的 iOS Simulator runtime 标识}")
cleanup() {
  if [[ -n "$dev" ]]; then
    xcrun simctl shutdown "$dev" || true
    xcrun simctl delete "$dev"
  fi
}
trap cleanup EXIT
xcrun simctl boot "$dev"
xcrun simctl bootstatus "$dev"
xcodebuild -only-testing:Smoke/Smoke -scheme Check -destination "platform=iOS Simulator,id=$dev" -parallel-testing-enabled NO -collect-test-diagnostics never -derivedDataPath "$tmp/derived" -resultBundlePath "$tmp/Smoke.xcresult" test
xcrun xcresulttool export attachments --path "$tmp/Smoke.xcresult" --output-path "$tmp/shots"
printf '截图和测试记录位于 %s\n' "$tmp"
