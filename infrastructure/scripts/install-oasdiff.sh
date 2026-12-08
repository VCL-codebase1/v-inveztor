#!/usr/bin/env bash
set -euo pipefail

version=1.42.0
case "$(uname -s)/$(uname -m)" in
  Darwin/*) platform=darwin_all ;;
  Linux/x86_64) platform=linux_amd64 ;;
  Linux/aarch64) platform=linux_arm64 ;;
  *) echo 'Unsupported oasdiff platform' >&2; exit 1 ;;
esac

destination="${1:?Usage: bash infrastructure/scripts/install-oasdiff.sh DESTINATION}"
archive="oasdiff_${version}_${platform}.tar.gz"
release="https://github.com/oasdiff/oasdiff/releases/download/v${version}"
temp="$(mktemp -d)"
trap 'rm -rf "$temp"' EXIT
mkdir -p "$destination"
(
  cd "$temp"
  curl --fail --silent --show-error --location --remote-name "$release/$archive"
  curl --fail --silent --show-error --location --remote-name "$release/checksums.txt"
  awk -v wanted="$archive" '$NF == wanted { print; count++ } END { if (count != 1) exit 1 }' checksums.txt |
    shasum -a 256 -c
  tar -xzf "$archive" oasdiff
)
install -m 755 "$temp/oasdiff" "$destination/oasdiff"
