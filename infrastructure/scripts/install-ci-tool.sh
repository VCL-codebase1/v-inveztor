#!/usr/bin/env bash
set -euo pipefail

tool="${1:?Usage: bash infrastructure/scripts/install-ci-tool.sh TOOL DIRECTORY}"
destination="${2:?Specify the tool installation directory}"

case "$(uname -s)/$(uname -m)" in
  Linux/x86_64) platform=linux; arch=amd64; release_arch=x64; trivy_arch=64bit ;;
  Linux/aarch64|Linux/arm64) platform=linux; arch=arm64; release_arch=arm64; trivy_arch=ARM64 ;;
  Darwin/x86_64) platform=darwin; arch=amd64; release_arch=x64; trivy_arch=64bit ;;
  Darwin/arm64) platform=darwin; arch=arm64; release_arch=arm64; trivy_arch=ARM64 ;;
  *) echo 'Unsupported tool platform' >&2; exit 1 ;;
esac

case "$tool" in
  gitleaks)
    repository=gitleaks/gitleaks
    version=8.30.1
    archive="gitleaks_${version}_${platform}_${release_arch}.tar.gz"
    checksums="gitleaks_${version}_checksums.txt"
    ;;
  trivy)
    repository=aquasecurity/trivy
    version=0.77.0
    os=Linux
    if [[ "$platform" == darwin ]]; then os=macOS; fi
    archive="trivy_${version}_${os}-${trivy_arch}.tar.gz"
    checksums="trivy_${version}_checksums.txt"
    ;;
  k6)
    repository=grafana/k6
    version=2.4.0
    archive="k6-v${version}-linux-${arch}.tar.gz"
    if [[ "$platform" == darwin ]]; then archive="k6-v${version}-macos-${arch}.zip"; fi
    checksums="k6-v${version}-checksums.txt"
    ;;
  *) echo "Unsupported CI tool: $tool" >&2; exit 1 ;;
esac

workspace="$(mktemp -d)"
trap 'rm -rf "$workspace"' EXIT
url="https://github.com/$repository/releases/download/v$version"
mkdir -p "$destination"
(
  cd "$workspace"
  curl --fail --silent --show-error --location --remote-name "$url/$archive"
  curl --fail --silent --show-error --location --remote-name "$url/$checksums"
  awk -v name="$archive" '$NF == name { print; count++ } END { if (count != 1) exit 1 }' "$checksums" |
    shasum -a 256 -c
  mkdir extracted
  if [[ "$archive" == *.zip ]]; then
    unzip -q "$archive" -d extracted
  else
    tar -xzf "$archive" -C extracted
  fi
)
binary="$(find "$workspace/extracted" -type f -name "$tool" -print -quit)"
test -n "$binary"
install -m 755 "$binary" "$destination/$tool"
