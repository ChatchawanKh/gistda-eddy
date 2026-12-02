#!/usr/bin/env bash
# smoke test หลัง deploy: bash scripts/smoke-test.sh <base-url>
# fail -> exit 1 (ไม่ promote), warn แค่เตือน
set -uo pipefail

BASE="${1:?usage: smoke-test.sh <base-url>}"
BASE="${BASE%/}"
failed=0

# ลองซ้ำเผื่อ cold start — พิมพ์ "<status> <content-type>"
probe() {
  local out
  for _ in 1 2 3; do
    out=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' --max-time "${MAX_TIME:-30}" "$@")
    [[ "$out" =~ ^(000|5..) ]] || break
    sleep 5
  done
  echo "$out"
}

# check <ชื่อ> <status> <content-type> <warn|fail> <curl args...>
# ตรวจ content-type ด้วย เพราะ path ที่ไม่มี route ตกไป SPA fallback ได้ 200 text/html
check() {
  local name=$1 want=$2 type=$3 level=$4 got
  shift 4
  got=$(probe "$@")
  if [[ "$got" == "$want $type"* ]]; then
    printf 'PASS  %-34s %s\n' "$name" "$got"
  elif [[ "$level" == warn ]]; then
    printf 'WARN  %-34s %s (want %s %s) - does not block deploy\n' "$name" "$got" "$want" "$type"
  else
    printf 'FAIL  %-34s %s (want %s %s)\n' "$name" "$got" "$want" "$type"
    failed=1
  fi
}

echo "Smoke test: $BASE"

check "Web page /"                      200 text/html        fail "$BASE/"
check "SPA route /login"                200 text/html        fail "$BASE/login"
asset=$(curl -s --max-time 30 "$BASE/" | grep -oE '/assets/[^"]+\.js' | head -n 1)
if [[ -n "$asset" ]]; then
  check "Bundle $asset"                 200 application/javascript fail "$BASE$asset"
else
  printf 'FAIL  %-34s no /assets/*.js in index.html\n' "Bundle"
  failed=1
fi
check "Missing asset = 404 (not SPA)"   404 text/plain       fail "$BASE/assets/__smoke__.js"

# health = ต่อ Cloud SQL + DB_PASSWORD ถูก
check "API health + DB"                 200 application/json fail "$BASE/api/health"
check "Unknown API = 404 JSON"          404 application/json fail "$BASE/api/__smoke__"
# ส่ง body ว่างแบบ browser — POST ไม่มี body ผ่าน HTTP/1.1 Google front end ตอบ 411
check "Refresh without cookie = 401"    401 application/json fail -X POST -H "Content-Type: application/json" --data '' "$BASE/api/auth/refresh"

# instance ใหม่ต้องดึงข้อมูล GISTDA ก่อน (~10–30 วินาที) — แค่เตือน
MAX_TIME=120 check "Boundary tile"      200 application/x-protobuf warn "$BASE/api/boundary-tiles/5/25/14"

exit "$failed"
