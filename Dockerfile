# GISTDA Eddy — หน้าเว็บ (dist/) + Auth API (server/auth) ใน Cloud Run service เดียว (origin เดียวกัน)
# build โดย cloudbuild.yaml — ค่า VITE_* มาจาก .env.production ที่ Cloud Build สร้าง (ไม่มีค่าลับ)
#
# ใช้ Debian (slim) ไม่ใช่ alpine: bcrypt เป็น native module ใช้ prebuilt binary ของ glibc ได้เลย

# ---------- builder: dependency ครบ + build หน้าเว็บ (ขั้น Test ของ cloudbuild รัน lint ใน stage นี้) ----------
FROM node:24-slim AS builder

WORKDIR /app

# admin-boundary ติดตั้งจาก GitHub: npm โหลดเป็น tarball ผ่าน HTTPS อยู่แล้ว (แม้ lockfile เขียน git+ssh)
# git + insteadOf เป็นทางสำรองเผื่อ npm ต้อง clone — เครื่อง build ไม่มี SSH key จึงให้ใช้ HTTPS แทน
RUN apt-get update \
    && apt-get install -y --no-install-recommends git ca-certificates \
    && git config --global url."https://github.com/".insteadOf "ssh://git@github.com/" \
    && rm -rf /var/lib/apt/lists/*

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# ---------- prod-deps: ตัด devDependencies (eslint, vite ฯลฯ) ออกจาก node_modules ----------
FROM builder AS prod-deps
RUN npm prune --omit=dev --no-audit --no-fund

# ---------- runtime ----------
FROM node:24-slim

WORKDIR /app

ENV NODE_ENV=production \
    PORT=8080 \
    STATIC_DIR=/app/dist \
    BOUNDARY_CACHE_DIR=/tmp/admin-boundary

# ค่าลับ (JWT_*, DB_PASSWORD, SMTP_PASS) ไม่ฝังใน image — Cloud Run inject จาก Secret Manager ตอน runtime
# ค่าอื่น (DB_HOST, CLIENT_ORIGIN ฯลฯ) ตั้งตอน deploy — ดู cloudbuild.yaml ขั้น Deploy

COPY --from=prod-deps /app/package.json ./package.json
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server/auth ./server/auth

USER node

EXPOSE 8080

CMD ["node", "server/auth/server.js"]
