#!/bin/bash
set -eu
cd "$(dirname "$0")/.."
mkdir -p build
tmp=$(mktemp -d "$PWD/build/portal42.XXXXXX")
trap 'rm -rf "$tmp"' EXIT
python3 tests/native-fixtures42.py "$tmp" mac
xcrun swiftc -parse-as-library -swift-version 5 -target arm64-apple-macos13.0 "$tmp/Main.swift" "$tmp/Portal.swift" ios/Archive.swift -o "$tmp/portal"
"$tmp/portal" --smoke
