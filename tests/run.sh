#!/usr/bin/env bash
# 테스트 전부 돌린다.  ./run.sh          — 서버만 쓰는 것들(기본)
#                      ./run.sh live    — 진짜 Firebase 까지 (프로젝트에 테스트 자료가 남는다)
set -u
cd "$(dirname "$0")"
PORT=${PORT:-8099}
python3 serve.py "$PORT" "$(cd .. && pwd)" & SRV=$!
trap 'kill $SRV 2>/dev/null' EXIT
sleep 1.2

SUITES="catch1 catch3 src1 del1 full1 loc3 back1 backkey4 sort1 wide1 order1 cam1 hold1 thumb2 sync1"
[ "${1:-}" = "live" ] && SUITES="$SUITES live1"

fail=0
for t in $SUITES; do
  printf '%-10s ' "$t"
  out=$(node "$t.js" 2>&1)
  if echo "$out" | grep -q 'ERRS \[\]'; then echo OK; else echo FAIL; echo "$out" | tail -8; fail=1; fi
done
exit $fail
