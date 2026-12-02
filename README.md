# GISTDA Eddy

เว็บติดตามข้อมูลสถานีตรวจวัด (SensorThings / FROST-Server) พร้อมระบบผู้ใช้ — React (Vite) + Express

| ส่วน | ที่อยู่ |
|---|---|
| หน้าเว็บ | `src/` (React, MUI, Leaflet/MapLibre, Highcharts) |
| Auth API + เสิร์ฟหน้าเว็บบน production | `server/auth/` — ดู [`server/auth/README.md`](server/auth/README.md) |
| ฐานข้อมูล | Cloud SQL `sensorthings_db` schema `eddy` (`server/auth/db/schema.sql`) |
| Deploy / CI/CD | Cloud Build -> Cloud Run — ดู [`docs/deploy.md`](docs/deploy.md) |
| Production | [`docs/production.md`](docs/production.md) |

## พัฒนาบนเครื่อง

```bash
npm install
cp server/auth/.env.example server/auth/.env   # ตั้งค่า DB / JWT secret
npm run dev:all                                # Cloud SQL proxy :5433 + Vite :5173 + API :5000
```

### ต่อ Cloud SQL ผ่าน Auth Proxy (ครั้งแรก)

`dev:all` เปิด [Cloud SQL Auth Proxy](https://cloud.google.com/sql/docs/postgres/sql-proxy) ที่ `127.0.0.1:5433` ให้ — ยืนยันตัวตนด้วยบัญชี Google แทนการเปิด IP ใน Authorized networks (IP บ้านเปลี่ยนก็ยังต่อได้)

```bash
gcloud components install cloud-sql-proxy   # ติดตั้ง proxy (ครั้งเดียว)
gcloud auth login                           # ถ้ายังไม่ได้ login gcloud
```

- บัญชีต้องมี role **Cloud SQL Client** ใน project `sensorthing-by-pattrawuth`
- `server/auth/.env`: `DB_HOST=127.0.0.1`, `DB_PORT=5433`, `DB_SSL=false`
- pgAdmin / `psql` ต่อ `127.0.0.1:5433` ได้เหมือนกันขณะ proxy เปิดอยู่ (หรือรัน `npm run db:proxy` อย่างเดียว)

ไฟล์ `.env` ที่ root ใช้กับ Vite: `VITE_API_URL=http://localhost:5000/api`, `VITE_FROST_URL=<URL ของ FROST-Server>`

ก่อนเปิด PR: `npm run lint` และ `npm run build` ต้องผ่าน — merge เข้า `main` ได้เฉพาะ **Squash and merge** (pipeline ไม่ deploy commit ที่ push ตรง)
