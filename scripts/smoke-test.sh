#!/usr/bin/env bash
# smoke test หลัง deploy: หน้าเว็บขึ้น + API ต่อฐานข้อมูลได้ + secret ถูกผูก
# ใช้: bash scripts/smoke-test.sh <base-url>   (Cloud Build ขั้น SmokeTest / รันเองก็ได้)
# ไม่ผ่าน -> exit 1 (Cloud Build ไม่ promote traffic) / ข้อที่เป็น warn แค่เตือน
set -uo pipefail

BASE="${1:?usage: smoke-test.sh <base-url>}"
BASE="${BASE%/}"
failed=0

# revision ใหม่ที่ยังไม่มี traffic อาจ cold start -> ลองซ้ำก่อนตัดสิน
# พิมพ์ "<status> <content-type>"
probe() {
  local out
  for _ in 1 2 3; do
    out=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' --max-time "${MAX_TIME:-30}" "$@")
    [[ "$out" =~ ^(000|5..) ]] || break
    sleep 5
  done
  echo "$out"
}

# check <ชื่อ> <status> <content-type prefix> <warn|fail> <curl args...>
# เช็ค content-type ด้วย เพราะ path ที่ไม่มี route ตกไป SPA fallback -> 200 text/html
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

# --- หน้าเว็บ ---
check "Web page /"                      200 text/html        fail "$BASE/"
# react-router: เปิด path ของหน้าเว็บตรง ๆ ต้องได้ index.html (ไม่ใช่ 404)
check "SPA route /login"                200 text/html        fail "$BASE/login"
# bundle JS โหลดได้จริง + asset ที่ไม่มีต้อง 404 (ไม่ใช่ index.html จาก SPA fallback -> หน้าขาว)
asset=$(curl -s --max-time 30 "$BASE/" | grep -oE '/assets/[^"]+\.js' | head -n 1)
if [[ -n "$asset" ]]; then
  check "Bundle $asset"                 200 application/javascript fail "$BASE$asset"
else
  printf 'FAIL  %-34s no /assets/*.js in index.html\n' "Bundle"
  failed=1
fi
check "Missing asset = 404 (not SPA)"   404 text/plain       fail "$BASE/assets/__smoke__.js"

# --- API ---
# health ตรวจ SELECT 1 -> ผ่าน = Cloud SQL connection + DB_PASSWORD ถูกต้อง
check "API health + DB"                 200 application/json fail "$BASE/api/health"
check "Unknown API = 404 JSON"          404 application/json fail "$BASE/api/__smoke__"
# ไม่มี cookie -> 401 (route ทำงาน, ไม่ crash)
# ส่ง body ว่างแบบ browser (Content-Length: 0) — POST ที่ไม่มี body เลย Google front end ตอบ 411 ผ่าน HTTP/1.1
check "Refresh without cookie = 401"    401 application/json fail -X POST -H "Content-Type: application/json" --data '' "$BASE/api/auth/refresh"

# --- ขอบเขตการปกครอง ---
# instance ใหม่ต้องดึงข้อมูล GISTDA แล้วสร้างเส้นก่อน (~10–30 วินาที) และ GISTDA อยู่นอกการควบคุมของเรา
# -> แค่เตือน ไม่ block deploy
MAX_TIME=120 check "Boundary tile"      200 application/x-protobuf warn "$BASE/api/boundary-tiles/5/25/14"

exit "$failed"
