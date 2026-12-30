#!/bin/bash
# Run python3 build.py first. This packages the existing index.html.
# BUILD_DIR=/path/to/build bash tools/ipa.sh
# The local ad hoc signature is for repackaging. AltStore signs for the device.
set -euo pipefail
umask 022
root="$(cd "$(dirname "$0")/.." && pwd -P)"
out="${BUILD_DIR:-$root/build}"
unset BUILD_DIR
mkdir -p "$out"
out="$(cd "$out" && pwd -P)"
cd "$root"
test -s index.html || { echo "缺少 index.html，请先运行 python3 build.py。" >&2; exit 1; }

if ! xcodebuild -project YiDingXing.xcodeproj -scheme YiDingXing \
  -configuration Release -sdk iphoneos -destination 'generic/platform=iOS' \
  -derivedDataPath "$out/DerivedData" \
  CODE_SIGNING_ALLOWED=NO CODE_SIGNING_REQUIRED=NO CODE_SIGN_IDENTITY="" DEVELOPMENT_TEAM="" \
  ARCHS=arm64 ONLY_ACTIVE_ARCH=NO SWIFT_OPTIMIZATION_LEVEL=-O ENABLE_DEBUG_DYLIB=NO \
  build >"$out/ipa-build.log" 2>&1; then
  tail -n 40 "$out/ipa-build.log" >&2
  exit 1
fi

stage="$(mktemp -d "$out/.ipa.XXXXXX")"
trap 'rm -rf "$stage"' EXIT
app="Payload/YiDingXing.app"
built="$out/DerivedData/Build/Products/Release-iphoneos/YiDingXing.app"
mkdir -p "$stage/Payload"
ditto --norsrc --noextattr "$built" "$stage/$app"
cd "$stage"
test ! -e "$app/embedded.mobileprovision"
chmod 755 "$app/YiDingXing"
# This target uses only system frameworks, with no app extensions or special entitlements.
printf '%s\n' '<?xml version="1.0" encoding="UTF-8"?><plist version="1.0"><dict/></plist>' > empty.plist
codesign --force --sign - --timestamp=none --generate-entitlement-der --entitlements empty.plist "$app"
zip -q -X -9 -r YiDingXing.ipa Payload
unzip -q YiDingXing.ipa -d verify

# Verify the extracted archive as delivered, including UNIX executable permissions.
cd verify
test -x "$app/YiDingXing"
plutil -lint "$app/Info.plist"
cmp "$root/index.html" "$app/index.html"
codesign --verify --strict --verbose=2 "$app"
codesign -dvv "$app" 2>&1 | grep -Fx 'Signature=adhoc'
test "$(xcrun lipo -archs "$app/YiDingXing")" = arm64
xcrun vtool -show-build "$app/YiDingXing" > ../platform.txt
grep -E '^[[:space:]]*platform IOS$' ../platform.txt
python3 - <<'PY'
import plistlib, re, stat, zipfile
from pathlib import Path

app = Path("Payload/YiDingXing.app")
plist = plistlib.loads((app / "Info.plist").read_bytes())
def check(ok, msg):
    if not ok:
        raise SystemExit("IPA 检查失败，" + msg)
check(plist.get("CFBundleExecutable") == "YiDingXing" and plist.get("CFBundlePackageType") == "APPL", "主程序类型不符")
check(plist.get("CFBundleSupportedPlatforms") == ["iPhoneOS"] and plist.get("DTPlatformName") == "iphoneos", "目标平台不符")
check(1 in plist.get("UIDeviceFamily", []) and plist.get("LSRequiresIPhoneOS"), "缺少 iPhone 支持")
check(plist.get("CFBundleIcons", {}).get("CFBundlePrimaryIcon"), "缺少图标声明")
for key in ("CFBundleIdentifier", "CFBundleShortVersionString", "CFBundleVersion", "MinimumOSVersion"):
    check(plist.get(key), "缺少 " + key)
minimum = re.search(r"\bminos\s+(\S+)", Path("../platform.txt").read_text())
check(minimum and minimum[1] == plist["MinimumOSVersion"], "系统版本与二进制不符")
for name in ("Assets.car", "index.html", "_CodeSignature/CodeResources"):
    check((app / name).stat().st_size > 0, "缺少 " + name)
with zipfile.ZipFile("../YiDingXing.ipa") as z:
    for entry in z.infolist():
        name = entry.filename
        check(name == "Payload/" or name.startswith(str(app) + "/"), "包结构异常 " + name)
        check(not name.endswith((".mobileprovision", ".p12", ".key", ".pem", ".DS_Store")), "额外文件 " + name)
        check(not stat.S_ISLNK(entry.external_attr >> 16), "不应包含软链接")
    mode = stat.S_IMODE(z.getinfo(str(app / "YiDingXing")).external_attr >> 16)
    check(mode == 0o755, "主程序权限错误")
print("{CFBundleIdentifier}  {CFBundleShortVersionString} ({CFBundleVersion})  iPhone arm64  iOS {MinimumOSVersion}+".format(**plist))
PY
mv "$stage/YiDingXing.ipa" "$out/YiDingXing.ipa"
shasum -a 256 "$out/YiDingXing.ipa"
