#!/bin/sh
set -eu

# The base image pins Debian snapshot repos; refresh from current repos so
# security fixes are available, then install only pinned fixed package versions.
printf '%s\n' \
  'Types: deb' \
  'URIs: http://deb.debian.org/debian' \
  'Suites: trixie trixie-updates' \
  'Components: main' \
  'Signed-By: /usr/share/keyrings/debian-archive-keyring.pgp' \
  '' \
  'Types: deb' \
  'URIs: http://deb.debian.org/debian-security' \
  'Suites: trixie-security' \
  'Components: main' \
  'Signed-By: /usr/share/keyrings/debian-archive-keyring.pgp' \
  > /etc/apt/sources.list.d/debian.sources

apt-get update
apt-get install -y --no-install-recommends --only-upgrade \
  'libc-bin=2.41-12+deb13u6' \
  'libc6=2.41-12+deb13u6' \
  'libssl3t64=3.5.10-1~deb13u1' \
  'login.defs=1:4.17.5-0+deb13u1' \
  'openssl-provider-legacy=3.5.10-1~deb13u1' \
  'passwd=1:4.17.5-0+deb13u1' \
  'libzstd1=1.5.7+dfsg-1+deb13u1'
rm -rf /var/lib/apt/lists/*

# Runtime entry points call Node directly. Package managers are only needed during builds.
rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
  /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack
