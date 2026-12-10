#!/usr/bin/env bash
# index.html 의 APP_VERSION 과 version.txt 를 같은 값으로 올린다.
# 둘이 어긋나면 앱에 "새 버전" 바가 영원히 뜨므로, 배포 전에 반드시 이걸로 올린다.
set -euo pipefail
cd "$(dirname "$0")"
VER="$(date -u +%Y-%m-%d-%H%M)"
perl -pi -e 's/const APP_VERSION = "[^"]*";/const APP_VERSION = "'"$VER"'";/' index.html
printf '%s\n' "$VER" > version.txt
IN_HTML="$(perl -ne 'print $1 if /const APP_VERSION = "([^"]*)"/' index.html)"
IN_TXT="$(tr -d '[:space:]' < version.txt)"
if [ "$IN_HTML" != "$VER" ] || [ "$IN_TXT" != "$VER" ]; then
  echo "버전 갱신 실패: index.html=$IN_HTML version.txt=$IN_TXT" >&2
  exit 1
fi
echo "$VER"
