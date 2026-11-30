# GISTDA Eddy — หน้าเว็บ (dist/) + Auth API (server/auth) ใน Cloud Run service เดียว (origin เดียวกัน)
# build โดย cloudbuild.yaml — ค่า VITE_* มาจาก .env.production ที่ขั้น Env สร้าง (URL สาธารณะ ไม่มีค่าลับ)
#
# ใช้ Debian (glibc) ไม่ใช่ alpine: bcrypt เป็น native module ใช้ prebuilt binary ของ glibc ได้เลย
# runtime เป็น distroless: มีแค่ Node ไม่มี shell/npm/โปรแกรมของ OS -> ช่องโหว่ high/critical
#   node:24-slim 45 รายการ -> distroless 2 รายการ (QUIC ของ OpenSSL ซึ่งแอปไม่ใช้) — สแกนด้วย Trivy 2026-11-30

# ---------- builder: dependency ครบ + build หน้าเว็บ (ขั้น Test ของ cloudbuild รัน lint ใน stage นี้) ----------
FROM node:24-slim AS builder

WORKDIR /app

# admin-boundary (GitHub) npm โหลดเป็น tarball ผ่าน HTTPS — ไม่ต้องมี git ใน image
COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# ---------- prod-deps: ตัด devDependencies (หน้าเว็บ, eslint, vite ฯลฯ) ออกจาก node_modules ----------
FROM builder AS prod-deps
RUN npm prune --omit=dev --no-audit --no-fund

# ---------- runtime ----------
# :nonroot = รันด้วย uid 65532 (ไม่ใช่ root) · ENTRYPOINT ของ image คือ node อยู่แล้ว
FROM gcr.io/distroless/nodejs24-debian13:nonroot

WORKDIR /app

# PORT ไม่ต้องตั้ง — Cloud Run ส่งให้เอง (8080)
ENV NODE_ENV=production \
    STATIC_DIR=/app/dist \
    BOUNDARY_CACHE_DIR=/tmp/admin-boundary

# ค่าลับมาจาก Secret Manager, ค่าอื่นจาก cloudbuild.yaml ขั้น Deploy — ไม่มีอะไรฝังใน image
COPY --from=prod-deps /app/package.json ./package.json
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server/auth ./server/auth

# ENTRYPOINT = /nodejs/bin/node -> CMD ใส่แค่ไฟล์ที่จะรัน
CMD ["server/auth/server.js"]
