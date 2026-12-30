#!/usr/bin/env bash
# Build the existing single-page app. No device or network is needed.
set -euo pipefail
cd "$(dirname "$0")/.."
out=${BUILD_DIR:-"$PWD/build"}
sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-"$HOME/Library/Android/sdk"}}
bt="$sdk/build-tools/${ANDROID_BUILD_TOOLS:-35.0.0}"
jar="$sdk/platforms/android-${ANDROID_PLATFORM:-34}/android.jar"
store=${DEBUG_KEYSTORE:-"$HOME/.android/debug.keystore"}
for f in index.html "$bt/aapt2" "$bt/d8" "$bt/zipalign" "$bt/apksigner" "$jar" "$store"; do
  if [[ ! -r "$f" ]]; then printf '缺少构建文件 %s\n' "$f" >&2; exit 1; fi
done
mkdir -p "$out"
out=$(cd "$out" && pwd)
a=$(mktemp -d "$out/android.XXXXXXXX")
trap 'rm -rf "$a"' EXIT
mkdir -p "$a/assets" "$a/classes" "$a/tmp"
export TMPDIR="$a/tmp"
cp web/Campus41.json index.html "$a/assets/"
cp -R third_party/ocr41 "$a/assets/"
javac -Xlint:-options --release 8 -encoding UTF-8 -cp "$jar" -d "$a/classes" android/src/*.java
"$bt/d8" --lib "$jar" --min-api 28 --output "$a" "$a"/classes/app/weber/ydx/preview/*.class
"$bt/aapt2" compile --dir android/res -o "$a/res.zip"
"$bt/aapt2" link -I "$jar" --manifest android/AndroidManifest.xml -A "$a/assets" -o "$a/app.apk" "$a/res.zip"
(cd "$a" && zip -q app.apk classes.dex)
"$bt/zipalign" -f 4 "$a/app.apk" "$a/aligned.apk"
"$bt/apksigner" sign --ks "$store" --ks-pass pass:android --v4-signing-enabled false --out "$a/YiDingXing.apk" "$a/aligned.apk"
"$bt/apksigner" verify "$a/YiDingXing.apk"
unzip -p "$a/YiDingXing.apk" assets/index.html | cmp index.html -
mv -f "$a/YiDingXing.apk" "$out/YiDingXing.apk"
printf '已生成并验证调试 APK  %s\n' "$out/YiDingXing.apk"
