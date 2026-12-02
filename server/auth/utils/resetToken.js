// token ลืมรหัสผ่าน: random bytes ใช้ครั้งเดียว เก็บเป็น sha256 ใน DB (ไม่ใช้ JWT)
import crypto from 'crypto';

const RESET_TOKEN_BYTES = 32;
export const RESET_TOKEN_TTL_MINUTES = 30;

export function generateResetToken() {
  return crypto.randomBytes(RESET_TOKEN_BYTES).toString('hex');
}

export function hashResetToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
