# GISTDA Eddy — Auth API (server/auth)

Express + PostgreSQL (JWT) สำหรับระบบผู้ใช้ และเสิร์ฟหน้าเว็บ `dist/` บน Cloud Run
ใช้ ES Module (`import`/`export`) — dependency อยู่ที่ `package.json` ของ root

## โครงสร้าง

```
server/auth/
├── server.js               # entry point: โหลด .env แล้ว listen
├── app.js                  # Express app: /api/health, routes, tile ขอบเขต, หน้าเว็บ
├── config/validateEnv.js   # หยุด server ถ้า JWT secret ไม่ปลอดภัย
├── controllers/            # auth (login, refresh, reset ฯลฯ) และ user (admin)
├── middleware/             # verifyToken, checkRole, rateLimit
├── routes/
├── db/
│   ├── pool.js
│   ├── schema.sql          # ตารางทั้งหมด (schema eddy)
│   └── migrations/         # สำหรับ DB ที่สร้างจาก schema.sql รุ่นเก่า
└── utils/                  # token, password, validatePassword, mailer, resetToken,
                            # emailDomain, staticSite, boundaryTiles
```

## เริ่มพัฒนา

```bash
npm install                                   # ที่ root
cp server/auth/.env.example server/auth/.env  # ใส่ DB_PASSWORD และ JWT secret
npm run dev:all                               # Cloud SQL proxy + Vite :5173 + API :5000
```

- ต่อ Cloud SQL ผ่าน Auth Proxy — วิธีตั้งค่าครั้งแรกดู [README ของ root](../../README.md)
- JWT secret ต้องยาว ≥ 32 ตัวและไม่ซ้ำกัน ไม่งั้น server ไม่ start:
  `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"`
- ยังไม่ตั้ง SMTP: ลิงก์ reset password จะพิมพ์ลง console แทนส่งอีเมล

## ฐานข้อมูล

ตารางอยู่ใน schema `eddy` ของ `sensorthings_db` (schema `public` เป็นของ FROST ห้ามแตะ)
สร้างใหม่: รัน `db/schema.sql` หลัง `SET search_path = eddy;`
admin คนแรก: `node server/auth/utils/password.js "<password>"` แล้วใช้ hash กับ INSERT ท้าย `schema.sql`

## นโยบายอีเมล

`ENFORCE_EMAIL_DOMAIN=false` (ปัจจุบัน) รับทุกโดเมน — บัญชีที่สมัครเองต้องรอ admin อนุมัติ
ตั้ง `true` เพื่อรับเฉพาะ `@ALLOWED_EMAIL_DOMAIN` (ตรวจทั้ง register และ createUser)

## API

| Method | Endpoint | สิทธิ์ | คำอธิบาย |
|---|---|---|---|
| GET | /api/health | สาธารณะ | สถานะ server + DB |
| POST | /api/auth/register | สาธารณะ | สมัคร (role user, รออนุมัติ) |
| POST | /api/auth/login | สาธารณะ | คืน accessToken + ตั้ง refreshToken cookie |
| POST | /api/auth/refresh | cookie | ขอ accessToken ใหม่ |
| POST | /api/auth/logout | cookie | revoke refresh token |
| POST | /api/auth/forgot-password | สาธารณะ | ส่งลิงก์ตั้งรหัสใหม่ |
| POST | /api/auth/reset-password | สาธารณะ (token) | ตั้งรหัสใหม่จากลิงก์ |
| GET / PATCH | /api/auth/me | login | ดู / แก้ชื่อของตัวเอง |
| POST | /api/auth/change-password | login | เปลี่ยนรหัส (ต้องใส่รหัสเดิม) |
| GET / POST | /api/users | admin | รายชื่อ / เพิ่มผู้ใช้ |
| PATCH | /api/users/:id/{approve,role,status,reset-password} | admin | จัดการรายคน |
| DELETE | /api/users/:id | admin | ลบผู้ใช้ |
| POST / PATCH | /api/users/bulk-{delete,status,role} | admin | จัดการหลายคน |

endpoint สาธารณะมี rate limit (`middleware/rateLimit.js`)

## Token

- **Access token** 15 นาที เก็บใน `localStorage` แนบ `Authorization: Bearer <token>`
- **Refresh token** 30 วัน (จดจำฉัน) หรือ 1 วัน อยู่ใน httpOnly cookie และเก็บ hash ใน DB เพื่อ revoke ได้

รายละเอียดและข้อสังเกต: [`JWT_LOGIN_FLOW.md`](./JWT_LOGIN_FLOW.md) · Deploy: [`docs/deploy.md`](../../docs/deploy.md)
