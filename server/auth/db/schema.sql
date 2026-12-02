-- GISTDA Eddy: ตารางของ backend (ตรงกับ Cloud SQL schema eddy)
-- รันหลัง `SET search_path = eddy;` — schema public เป็นของ FROST ห้ามแตะ
-- roles แยกตาราง เพื่อเพิ่มระดับสิทธิ์ได้ (ข้อ 5.7.3 "อย่างน้อย 2 ระดับ")

CREATE TABLE IF NOT EXISTS roles (
    role_id     SMALLSERIAL PRIMARY KEY,
    role_name   VARCHAR(50) NOT NULL UNIQUE,   -- 'admin' | 'user'
    description VARCHAR(255),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO roles (role_name, description)
VALUES
    ('admin', 'ผู้ดูแลระบบ สามารถบริหารจัดการสิทธิ์ผู้ใช้งานทั้งหมด'),
    ('user',  'ผู้ใช้งานทั่วไป สามารถ login เข้าใช้งานระบบได้')
ON CONFLICT (role_name) DO NOTHING;

CREATE TABLE IF NOT EXISTS users (
    user_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email          VARCHAR(150) NOT NULL UNIQUE,
    password_hash  VARCHAR(255) NOT NULL,
    full_name      VARCHAR(150),
    role_id        SMALLINT NOT NULL REFERENCES roles(role_id) ON DELETE RESTRICT,
    is_active      BOOLEAN NOT NULL DEFAULT TRUE,     -- FALSE = ระงับบัญชี
    last_login_at  TIMESTAMPTZ,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    is_approved    BOOLEAN NOT NULL DEFAULT TRUE      -- สมัครเองได้ FALSE จนกว่า admin อนุมัติ
);

CREATE INDEX IF NOT EXISTS idx_users_role_id ON users(role_id);
CREATE INDEX IF NOT EXISTS idx_users_email   ON users(email);

CREATE OR REPLACE FUNCTION trg_set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at ON users;
CREATE TRIGGER set_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW
    EXECUTE FUNCTION trg_set_updated_at();

-- token ทั้งสองแบบเก็บเป็น hash เท่านั้น
CREATE TABLE IF NOT EXISTS refresh_tokens (
    token_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    revoked     BOOLEAN NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens(user_id);

CREATE TABLE IF NOT EXISTS password_reset_tokens (
    token_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMPTZ NOT NULL,
    used        BOOLEAN NOT NULL DEFAULT FALSE,   -- ใช้ได้ครั้งเดียว
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);

-- บันทึกการกระทำของ admin ในหน้าจัดการผู้ใช้
CREATE TABLE IF NOT EXISTS audit_logs (
    log_id      BIGSERIAL PRIMARY KEY,
    actor_id    UUID REFERENCES users(user_id) ON DELETE SET NULL,
    action      VARCHAR(100) NOT NULL,   -- เช่น 'CREATE_USER', 'CHANGE_ROLE'
    target_id   UUID,
    detail      JSONB,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- admin คนแรก: สร้าง hash ด้วย `node server/auth/utils/password.js "<password>"`
-- INSERT INTO users (email, password_hash, full_name, role_id)
-- VALUES ('admin@gistda.or.th', '<hash>', 'System Administrator',
--         (SELECT role_id FROM roles WHERE role_name = 'admin'));
