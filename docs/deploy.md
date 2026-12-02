# Deploy บน Google Cloud (Cloud Build -> Cloud Run)

หน้าเว็บ + API อยู่ใน Cloud Run service เดียว (`Dockerfile`) — ภาพรวมระบบดู [`production.md`](production.md)

```
PR -> Squash and merge เข้า main -> Cloud Build trigger (cloudbuild.yaml)
  RequirePR -> Env -> Build -> Test -> Push -> Deploy (candidate, no traffic) -> SmokeTest -> Promote
```

| ขั้น | เงื่อนไข | ไม่ผ่านแล้วเกิดอะไร |
|---|---|---|
| RequirePR | commit ต้องเป็น squash merge ของ PR เข้า `main` (`scripts/require-merged-pr.sh`) | push ตรงเข้า main = ไม่ deploy |
| Env | สร้าง `.env.production` จาก `VITE_*` ใน `cloudbuild.yaml` (URL สาธารณะเท่านั้น) | — |
| Build | `docker build` (ใช้ `:builder` รอบก่อนเป็น cache) — รวม `npm run build` | ไม่ push |
| Test | `npm run lint` ใน image builder | ไม่ push ไม่ deploy |
| Push | image `:SHORT_SHA`, `:latest`, `:builder` ขึ้น Artifact Registry | — |
| Deploy | revision ใหม่ `--no-traffic --tag=candidate` + **startup probe** `GET /api/health` (server ขึ้น + ต่อ Cloud SQL ได้) — ครั้งแรกที่ยังไม่มี service จะรับ traffic ทันที | probe ไม่ผ่าน = revision ไม่พร้อม, deploy fail — ผู้ใช้ยังอยู่ revision เดิม |
| SmokeTest | `scripts/smoke-test.sh` กับ URL ของ candidate — หน้าเว็บ, SPA fallback, bundle, asset 404, `/api/health`, 404/401 ของ API, boundary tile (เตือน) | ไม่ promote — ผู้ใช้ยังอยู่ revision เดิม |
| Promote | traffic 100% -> revision ใหม่ | — |

ทดสอบ smoke test บนเครื่อง: `npm run build` แล้ว `cd server/auth && PORT=8090 STATIC_DIR=../../dist node server.js` และ `bash scripts/smoke-test.sh http://localhost:8090`

## ตั้งค่าครั้งแรก

### สถานะ project `sensorthing-by-pattrawuth` (ณ 2026-11-30)

| รายการ | สถานะ |
|---|---|
| API: Cloud Run, Cloud Build, Artifact Registry, Secret Manager, IAM, Cloud SQL Admin | เปิดแล้ว |
| Artifact Registry `cloud-run-source-deploy` (asia-southeast1) | สร้างแล้ว + cleanup policy: เก็บ 5 image ล่าสุด และ tag `latest`/`builder`, ลบที่เก่ากว่า 7 วัน |
| SA `gistda-eddy-run` | Cloud SQL Client (project) + Secret Accessor (ราย secret) |
| SA `cicd-deployer` | Cloud Run Admin, Logs Writer, Cloud Build Read Token Accessor (project) + Artifact Registry Writer (เฉพาะ repo) + Service Account User (เฉพาะ `gistda-eddy-run`) |
| Secret `EDDY_JWT_ACCESS_SECRET`, `EDDY_JWT_REFRESH_SECRET`, `EDDY_DB_PASSWORD` | สร้างแล้ว |
| Cloud SQL | `sensorthing-by-pattrawuth:asia-southeast3:sensor-thing-db` (กรุงเทพฯ) |
| GitHub connection `eddy-github-conn` (asia-southeast1) | เชื่อมแล้ว — repository `ChatchawanKh-gistda-eddy` |
| Trigger `gistda-eddy-main` (asia-southeast1) | push `^main$` -> `cloudbuild.yaml`, SA `cicd-deployer`, ข้าม `docs/**` และ `*.md` |

ค่าใช้จ่าย: Cloud Build เครื่อง default อยู่ใน free tier · Cloud Run `min-instances=0` คิด CPU เฉพาะตอนมี request · secret 3 ตัวอยู่ใน free tier

คำสั่งที่ใช้ตั้งค่า (ทำไปแล้ว เก็บไว้สำหรับ project ใหม่):

```bash
PROJECT=sensorthing-by-pattrawuth
REGION=asia-southeast1
RUN_SA=gistda-eddy-run@$PROJECT.iam.gserviceaccount.com      # SA ที่ Cloud Run ใช้รัน
BUILD_SA=cicd-deployer@$PROJECT.iam.gserviceaccount.com      # SA ที่ trigger ใช้ build/deploy

gcloud config set project $PROJECT
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com \
  secretmanager.googleapis.com sqladmin.googleapis.com

# 1) Artifact Registry (ข้ามได้ถ้ามี cloud-run-source-deploy อยู่แล้ว)
gcloud artifacts repositories create cloud-run-source-deploy --repository-format=docker --location=$REGION

# 2) SA ของ Cloud Run + สิทธิ์ต่อ Cloud SQL (ถ้า Cloud SQL อยู่คนละ project ให้ bind ที่ project ของ Cloud SQL)
gcloud iam service-accounts create gistda-eddy-run --display-name="GISTDA Eddy (Cloud Run)"
gcloud projects add-iam-policy-binding $PROJECT --member=serviceAccount:$RUN_SA --role=roles/cloudsql.client

# 3) Secret Manager — ค่าลับไม่อยู่ใน repo/image
node -e "process.stdout.write(require('crypto').randomBytes(64).toString('hex'))" | gcloud secrets create EDDY_JWT_ACCESS_SECRET --data-file=-
node -e "process.stdout.write(require('crypto').randomBytes(64).toString('hex'))" | gcloud secrets create EDDY_JWT_REFRESH_SECRET --data-file=-
printf '%s' '<รหัสผ่าน DB_USER>' | gcloud secrets create EDDY_DB_PASSWORD --data-file=-
for s in EDDY_JWT_ACCESS_SECRET EDDY_JWT_REFRESH_SECRET EDDY_DB_PASSWORD; do
  gcloud secrets add-iam-policy-binding $s --member=serviceAccount:$RUN_SA --role=roles/secretmanager.secretAccessor
done

# 4) สิทธิ์ของ SA ที่ trigger ใช้
for r in roles/run.admin roles/artifactregistry.writer roles/logging.logWriter roles/cloudbuild.readTokenAccessor; do
  gcloud projects add-iam-policy-binding $PROJECT --member=serviceAccount:$BUILD_SA --role=$r
done
gcloud iam service-accounts add-iam-policy-binding $RUN_SA --member=serviceAccount:$BUILD_SA --role=roles/iam.serviceAccountUser
```

5) **เชื่อม GitHub** — Cloud Build > Repositories (2nd gen) > Create host connection: GitHub, region `asia-southeast1`
   (ติดตั้ง GitHub App บนบัญชี ChatchawanKh เฉพาะ repo `gistda-eddy`) > Link repository
   ชื่อ repository ที่ Console ตั้งให้ (`ChatchawanKh-gistda-eddy`) ต้องตรงกับ `_GH_REPO`

6) **สร้าง trigger**

```bash
gcloud builds triggers create github --name=gistda-eddy-main --region=$REGION \
  --repository=projects/$PROJECT/locations/$REGION/connections/eddy-github-conn/repositories/ChatchawanKh-gistda-eddy \
  --branch-pattern='^main$' --build-config=cloudbuild.yaml \
  --ignored-files='docs/**,*.md,**/*.md' \
  --service-account=projects/$PROJECT/serviceAccounts/$BUILD_SA
```

ค่าทั้งหมด (`_CONNECTION`, `_RUNTIME_SA`, `_CLOUDSQL_INSTANCE`, `_MEMORY`, `_MAX_INSTANCES`, `_DB_*`) อยู่ใน `cloudbuild.yaml` — override ใน trigger ได้
`_CLIENT_ORIGIN` ว่าง = `https://gistda-eddy-<project number>.asia-southeast1.run.app` — ใช้ custom domain เมื่อไรให้ตั้งค่านี้

7) **GitHub** — Settings > General > Pull Requests: เปิด *Allow squash merging* อย่างเดียว (ปิด merge commit / rebase)
   และ (repo public) Settings > Rules: บังคับให้ `main` merge ผ่าน PR เท่านั้น

## งานดูแล

Rollback, เปลี่ยนค่าลับ, migration, log และข้อจำกัดของระบบ ดู [`production.md`](production.md)
