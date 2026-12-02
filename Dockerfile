# หน้าเว็บ (dist/) + API (server/auth) ใน Cloud Run service เดียว — build โดย cloudbuild.yaml
# Debian (glibc) เพื่อใช้ prebuilt bcrypt; runtime distroless ลดช่องโหว่ (Trivy 45 -> 2, 2026-11-30)

# builder: build หน้าเว็บ (ขั้น Test รัน lint ใน stage นี้)
FROM node:24-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# prod-deps: ตัด devDependencies
FROM builder AS prod-deps
RUN npm prune --omit=dev --no-audit --no-fund

# boundary: ดึงข้อมูล GISTDA ใส่ image (stage แยก ไม่ให้ :builder ใหญ่ขึ้น) — ดึงใหม่ทุก deploy
FROM builder AS boundary
RUN node scripts/prefetch-boundary.mjs /app/boundary-cache

# runtime: nonroot (uid 65532), ENTRYPOINT = node
FROM gcr.io/distroless/nodejs24-debian13:nonroot

WORKDIR /app

ENV NODE_ENV=production \
    STATIC_DIR=/app/dist \
    BOUNDARY_CACHE_DIR=/app/boundary-cache

# env/secret มาจากขั้น Deploy — ไม่มีค่าลับใน image
COPY --from=prod-deps /app/package.json ./package.json
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/server/auth ./server/auth
# nonroot ต้องเขียนได้ เผื่อ cache หมดอายุ (30 วัน) แล้วดาวน์โหลดใหม่
COPY --from=boundary --chown=65532:65532 /app/boundary-cache ./boundary-cache

CMD ["server/auth/server.js"]
