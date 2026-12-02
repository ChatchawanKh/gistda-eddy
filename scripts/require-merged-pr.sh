#!/usr/bin/env bash
# ขั้น RequirePR: deploy เฉพาะ merge commit ของ PR เข้า main (GitHub Free ตั้ง branch protection ไม่ได้)
# ใช้: bash scripts/require-merged-pr.sh <commit-sha> <owner/repo> <cloud build repository resource>
# token มาจาก Cloud Build connection — SA ต้องมี roles/cloudbuild.readTokenAccessor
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

# หา PR ที่ merge เข้า main แล้วมี merge_commit_sha = commit นี้ จากรายการ PR ที่ปิดล่าสุด
# ไม่ใช้ /commits/{sha}/pulls — index นั้นช้าหลายนาที (2026-12-02 ทำ build fail 2 ครั้ง)
# ลองซ้ำเผื่อ merge_commit_sha ยังไม่ถูกตั้งในไม่กี่วินาทีแรก
for _ in $(seq 1 6); do
  PR=$(curl -sf -H "Authorization: Bearer $TOKEN" -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/$REPO/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=30" | python3 -c '
import json, sys
sha = sys.argv[1]
print(next((str(p["number"]) for p in json.load(sys.stdin)
            if p.get("merged_at") and p["base"]["ref"] == "main" and p.get("merge_commit_sha") == sha), ""))
' "$SHA") || PR=""
  if [[ -n "$PR" ]]; then
    echo "PASS  ${SHA:0:7} = merge ของ PR #$PR"
    exit 0
  fi
  sleep 10
done

echo "FAIL  ${SHA:0:7} ไม่ได้มาจาก PR ที่ merge เข้า main — ห้าม push เข้า main ตรง: เปิด PR แล้ว Squash and merge"
exit 1
