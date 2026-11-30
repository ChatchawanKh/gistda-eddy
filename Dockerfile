# GISTDA Eddy — หน้าเว็บ (dist/) + Auth API (server/auth) ใน Cloud Run service เดียว (origin เดียวกัน)
# build โดย cloudbuild.yaml — ค่า VITE_* มาจาก .env.production (URL สาธารณะ, commit ไว้ใน repo)
#
# ใช้ Debian (slim) ไม่ใช่ alpine: bcrypt เป็น native module ใช้ prebuilt binary ของ glibc ได้เลย

# ---------- builder: dependency ครบ + lint + build หน้าเว็บ ----------
FROM node:24-slim AS builder

WORKDIR /app

# admin-boundary (GitHub) npm โหลดเป็น tarball ผ่าน HTTPS — ไม่ต้องมี git ใน image
COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
# lint ไม่ผ่าน = build fail -> Cloud Build ไม่ push ไม่ deploy
RUN npm run lint && npm run build

# ---------- prod-deps: ตัด devDependencies (หน้าเว็บ, eslint, vite ฯลฯ) ออกจาก node_modules ----------
FROM builder AS prod-deps
RUN npm prune --omit=dev --no-audit --no-fund

# ---------- runtime ----------
FROM node:24-slim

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

USER node

CMD ["node", "server/auth/server.js"]
