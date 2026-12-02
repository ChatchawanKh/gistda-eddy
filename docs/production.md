# Production — GISTDA Eddy

ระบบที่รันจริงและวิธีดูแล (CI/CD และการตั้งค่าครั้งแรกดู [`deploy.md`](deploy.md)) — ห้ามใส่ค่าลับในไฟล์ที่ commit

## ภาพรวม

| | |
|---|---|
| URL | https://gistda-eddy-525761453193.asia-southeast1.run.app (health: `/api/health`) |
| GCP project | `sensorthing-by-pattrawuth` (SensorThing - By Pattrawuth, number 525761453193) |
| Source | GitHub `ChatchawanKh/gistda-eddy` branch `main` — deploy อัตโนมัติเมื่อ Squash and merge PR |

```
Browser ──HTTPS──► Cloud Run gistda-eddy (asia-southeast1)
                    ├─ /*      → หน้าเว็บ React (dist/) + SPA fallback
                    └─ /api/*  → Express (server/auth) — auth, users, boundary tiles
                                   │ unix socket (/cloudsql/…)
                                   ▼
                               Cloud SQL sensor-thing-db (asia-southeast3, กรุงเทพฯ)
                                 database sensorthings_db
                                   ├─ schema eddy   : ผู้ใช้/สิทธิ์ของเว็บนี้
                                   └─ schema public : FROST-Server (ห้ามแตะ)

Browser ──HTTPS──► Cloud Run frost-server (asia-southeast1) — ข้อมูลสถานี/observation (VITE_FROST_URL)
```

หน้าเว็บกับ API อยู่ origin เดียวกัน refresh cookie (`SameSite=Strict`) จึงใช้ได้

## ทรัพยากร

| หน้าที่ | ทรัพยากร | ค่า |
|---|---|---|
| เว็บ + API | Cloud Run `gistda-eddy` | 1 vCPU, 2Gi, min 0 / max 2 instance, CPU เฉพาะตอนมี request |
| ฐานข้อมูล | Cloud SQL `sensor-thing-db` | PostgreSQL 18, db-custom-1-3840 (1 vCPU / 3.75 GB), SSD 100 GB, ZONAL (ไม่มี HA) |
| Backup | Cloud SQL | ทุกวัน 14:00 UTC, PITR ย้อนหลัง 7 วัน, deletion protection เปิด |
| Image | Artifact Registry `cloud-run-source-deploy` | เก็บ 5 image ล่าสุด + tag `latest`/`builder`, ลบที่เก่ากว่า 7 วัน |
| ค่าลับ | Secret Manager | `EDDY_JWT_ACCESS_SECRET`, `EDDY_JWT_REFRESH_SECRET`, `EDDY_DB_PASSWORD` |
| CI/CD | Cloud Build trigger `gistda-eddy-main` | ดู [`deploy.md`](deploy.md) |
| Service account | `gistda-eddy-run` (runtime), `cicd-deployer` (build/deploy) | |

## Environment variables (Cloud Run)

ตั้งโดย `cloudbuild.yaml` ขั้น Deploy ทุกครั้ง — **แก้ที่ `cloudbuild.yaml` แล้ว merge** (แก้ใน Console จะถูกทับรอบ deploy ถัดไป)

| ตัวแปร | ค่า | หมายเหตุ |
|---|---|---|
| `NODE_ENV` | `production` (ตั้งใน `Dockerfile`) | cookie เป็น `Secure` |
| `TRUST_PROXY` | `1` | ให้ rate limit เห็น IP จริงของผู้ใช้ |
| `CLIENT_ORIGIN` | URL ของ Cloud Run | CORS + ลิงก์ในอีเมล reset password |
| `DB_HOST` | `/cloudsql/sensorthing-by-pattrawuth:asia-southeast3:sensor-thing-db` | unix socket |
| `DB_USER` / `DB_NAME` / `DB_SCHEMA` | `postgres` / `sensorthings_db` / `eddy` | |
| `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` / `DB_PASSWORD` | Secret Manager | |
| อื่น ๆ (`DB_SSL`, `DB_PORT`, `JWT_ACCESS_EXPIRES_IN`, `ENFORCE_EMAIL_DOMAIN`) | ค่า default ในโค้ด | ดู `server/auth/.env.example` — ตั้งเพิ่มใน `cloudbuild.yaml` เมื่อต้องการค่าอื่น |
| `STATIC_DIR` / `BOUNDARY_CACHE_DIR` | ตั้งใน `Dockerfile` | `PORT` Cloud Run ส่งให้เอง |
| `VITE_API_URL` / `VITE_FROST_URL` | `/api` / URL ของ FROST | `cloudbuild.yaml` ขั้น Env -> `.env.production` — ฝังลง bundle ตอน build |
| `SMTP_*` | ยังไม่ได้ตั้ง | ลิงก์ reset password จะไปอยู่ใน Logs แทนการส่งอีเมล |

## งานดูแลที่พบบ่อย

### Deploy ใหม่โดยไม่แก้โค้ด (เช่น หลังเปลี่ยนค่าลับ)
Cloud Build > Triggers > `gistda-eddy-main` > **Run** (branch `main`) — secret ใช้ `:latest` จึงได้ค่าใหม่ใน revision ใหม่

### Rollback
`gcloud run services update-traffic gistda-eddy --region=asia-southeast1 --to-revisions=<REVISION เดิม>=100`

### เปลี่ยนรหัสผ่านฐานข้อมูล (`postgres`)
1. Cloud SQL > `sensor-thing-db` > Users > `postgres` > Change password
2. `printf '%s' '<รหัสใหม่>' | gcloud secrets versions add EDDY_DB_PASSWORD --data-file=- --project=sensorthing-by-pattrawuth` แล้ว Run trigger
3. **FROST-Server ใช้ user เดียวกัน** — แก้ env `persistence_db_password` / `auth_db_password` ของ `frost-server` ด้วย
4. `.env` บนเครื่อง dev

ระหว่างข้อ 1–3 ทั้งเว็บนี้และ FROST ต่อฐานข้อมูลไม่ได้

### เปลี่ยน JWT secret
`node -e "process.stdout.write(require('crypto').randomBytes(64).toString('hex'))" | gcloud secrets versions add EDDY_JWT_ACCESS_SECRET --data-file=- --project=sensorthing-by-pattrawuth`
(ทำซ้ำกับ `EDDY_JWT_REFRESH_SECRET` — ห้ามใช้ค่าเดียวกัน) แล้ว Run trigger — ผู้ใช้ทุกคนต้อง login ใหม่

### บัญชีถูกล็อก (HTTP 429)
ใส่รหัสผิดเกิน 5 ครั้ง/15 นาทีต่ออีเมล หรือ 20 ครั้ง/15 นาทีต่อ IP -> รอ 15 นาที
(ตัวนับอยู่ใน memory ของ instance — instance ใหม่/deploy ใหม่ล้างตัวนับ)

### รัน migration / SQL (pipeline ไม่รันให้)
รัน `npm run db:proxy` แล้วให้ pgAdmin ต่อ `127.0.0.1:5433` (Cloud SQL Auth Proxy — ไม่ต้องเพิ่ม IP ใน Authorized networks)
หรือต่อตรง `34.15.167.211` (IP เครื่องต้องอยู่ใน Cloud SQL > Connections > Authorized networks, SSL required)
ใส่ `SET search_path = eddy;` ก่อนทุกคำสั่ง — ห้ามสร้าง/แก้ตารางใน `public` (ของ FROST)

### Backup เฉพาะข้อมูลของเว็บนี้
`pg_dump -h 127.0.0.1 -p 5433 -U postgres -d sensorthings_db -n eddy -Fc -f eddy.dump` (ขณะ `npm run db:proxy` เปิดอยู่)
(backup ทั้ง instance ทำอัตโนมัติทุกวันอยู่แล้ว — restore ทั้ง instance จะกระทบ FROST ด้วย)

### ดู log / error
Cloud Run > `gistda-eddy` > Logs — env ไม่ครบจะเห็น `[Config] ค่า environment ไม่ปลอดภัย` และ revision ไม่ขึ้น
ลิงก์ reset password (ตอนยังไม่ตั้ง SMTP) ค้นคำว่า `reset` ใน Logs

### ตรวจช่องโหว่
- dependency ที่อยู่ใน image: `npm audit --omit=dev` (ณ 2026-11-30: 0 รายการ)
- base image: `trivy image --severity HIGH,CRITICAL gcr.io/distroless/nodejs24-debian13:nonroot`
  (ณ 2026-11-30: 2 รายการใน libssl ส่วน QUIC ซึ่งแอปไม่ใช้ — ยังไม่มี fix จาก Debian)
- runtime เป็น distroless (ไม่มี shell/npm) — debug ด้วย Logs ไม่ใช่การเข้าไปใน container

## ข้อจำกัด

- **ขอบเขตการปกครองบนแผนที่**: ข้อมูล GISTDA (~146 MB) ดึงใส่ image ตอน build แล้ว (`scripts/prefetch-boundary.mjs`) แต่ instance ใหม่ยังต้องสร้างเส้นก่อนตอบ tile แรก (~8–15 วินาที, ~750 MB) จึงต้องใช้ 2Gi — แผนที่แสดง "กำลังโหลดขอบเขตการปกครอง…" ระหว่างนั้น ลดได้เมื่อ `admin-boundary` สร้าง index ตอน build ได้ · ถ้า GISTDA ล่มตอน build, image จะไม่มีข้อมูลและ runtime ดาวน์โหลดเอง (~30 วินาที)
- **Rate limit** นับใน memory ต่อ instance -> max 2 instance
- **Cold start**: ไม่มีคนใช้นาน instance ลงเหลือ 0 — request แรกช้ากว่าปกติ
- **Cloud Run (สิงคโปร์) ↔ Cloud SQL (กรุงเทพฯ)** ข้ามประเทศทุก query — ย้าย Cloud Run ไป asia-southeast3 ได้ถ้าต้องการ latency ต่ำลง
- **`admin-boundary` ติดตั้งจาก GitHub** — lockfile เขียน `git+ssh://` แต่ npm โหลด repo public เป็น tarball ผ่าน HTTPS จึงไม่ต้องมี git/SSH key ตอน build

## สิ่งที่ยังค้าง / ควรทำ

- [ ] ตั้ง SMTP เพื่อส่งอีเมล reset password จริง (`SMTP_*` ใน `--set-env-vars` และ `SMTP_PASS` ใน `--set-secrets` ของ `cloudbuild.yaml`)
- [ ] เปลี่ยนรหัสผ่านบัญชี `superadmin@example.com` (รหัสเคยถูกส่งในแชต) และล้างข้อมูล mockup ก่อนเปิดให้ผู้ใช้จริง
- [ ] รหัสผ่าน `postgres` สั้น (9 ตัวอักษร) — เปลี่ยนเป็นค่ายาว; พิจารณาแยก DB user ของเว็บนี้ออกจาก FROST
- [ ] ตั้ง Budget alert (Billing > Budgets & alerts)
- [ ] ปิด/ลบ project บน Vercel (`gistda-eddy`) และ Neon (`gistda-eddy`) — ระบบเดิมก่อนย้ายมา GCP
