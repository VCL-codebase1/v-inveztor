#!/bin/sh
set -eu

# Use the fixed versions already published by Debian's trixie-security repository.
apt-get update
apt-get install -y --no-install-recommends --only-upgrade \
  'libc-bin=2.41-12+deb13u6' \
  'libc6=2.41-12+deb13u6' \
  'libssl3t64=3.5.10-1~deb13u1' \
  'openssl-provider-legacy=3.5.10-1~deb13u1' \
  'libzstd1=1.5.7+dfsg-1+deb13u1'
rm -rf /var/lib/apt/lists/*

# Runtime entry points call Node directly. Package managers are only needed during builds.
rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
  /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
