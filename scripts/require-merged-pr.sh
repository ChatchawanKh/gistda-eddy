#!/usr/bin/env bash
# ขั้น RequirePR ของ cloudbuild.yaml — deploy ได้เฉพาะ commit ที่เกิดจากการ Squash and merge PR เข้า main
# (ตั้ง repo ให้ merge ได้แบบ squash อย่างเดียว) · push ตรงเข้า main -> exit 1 ก่อน build ทุกขั้น
# repo private บน GitHub Free ตั้ง branch protection ไม่ได้ จึงกันที่นี่แทน
# ใช้: bash scripts/require-merged-pr.sh <commit-sha> <owner/repo> <cloud build repository resource>
#
# token อ่าน repo อายุสั้นมาจาก GitHub App ของ Cloud Build connection (ไม่ต้องมี PAT) —
# SA ของ trigger ต้องมี roles/cloudbuild.readTokenAccessor บน connection
# (ดัดแปลงจาก gistda-gidea/air-quality-web)
set -euo pipefail

SHA="${1:?usage: require-merged-pr.sh <commit-sha> <owner/repo> <repository resource>}"
REPO="${2:?owner/repo}"
RESOURCE="${3:?repository resource}"

TOKEN=$(curl -sf -X POST -H "Authorization: Bearer $(gcloud auth print-access-token)" \
  -H "Content-Type: application/json" -d '{}' \
  "https://cloudbuild.googleapis.com/v2/$RESOURCE:accessReadToken" \
  | python3 -c 'import json, sys; print(json.load(sys.stdin)["token"])') || {
  echo "FAIL  ขอ token อ่าน repo จาก Cloud Build connection ไม่ได้ (SA ขาด roles/cloudbuild.readTokenAccessor?)"
  exit 1
}

# PR ที่ merge เข้า main แล้ว และ merge commit คือ commit นี้พอดี (commit ใน branch ของ PR ไม่นับ)
# GitHub ผูก commit กับ PR ช้ากว่า push ได้หลายวินาที -> ลองซ้ำ
for _ in 1 2 3 4 5 6; do
  PR=$(curl -sf -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/$REPO/commits/$SHA/pulls" | python3 -c '
import json, sys
sha = sys.argv[1]
print(next((str(p["number"]) for p in json.load(sys.stdin)
            if p.get("merged_at") and p["base"]["ref"] == "main" and p.get("merge_commit_sha") == sha), ""))
' "$SHA") || PR=""
  if [[ -n "$PR" ]]; then
    echo "PASS  ${SHA:0:7} = squash merge ของ PR #$PR"
    exit 0
  fi
  sleep 10
done

echo "FAIL  ${SHA:0:7} ไม่ได้มาจาก PR ที่ merge เข้า main — ห้าม push เข้า main ตรง: เปิด PR แล้ว Squash and merge"
exit 1
