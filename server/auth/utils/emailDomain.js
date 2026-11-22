// server/auth/utils/emailDomain.js
// ตรวจสอบว่าอีเมลอยู่ในโดเมนที่อนุญาตหรือไม่
// นโยบายปัจจุบัน: ENFORCE_EMAIL_DOMAIN=false = รับทุกโดเมน (บัญชีที่สมัครเองต้องรอผู้ดูแลอนุมัติ)
// ตั้ง true เพื่อจำกัดเฉพาะ @<ALLOWED_EMAIL_DOMAIN>
import dotenv from 'dotenv';
dotenv.config();

export function isAllowedEmail(email) {
  const enforce = String(process.env.ENFORCE_EMAIL_DOMAIN).toLowerCase() === 'true';
  if (!enforce) return true; // ไม่จำกัดโดเมน

  const allowedDomain = (process.env.ALLOWED_EMAIL_DOMAIN || 'gistda.or.th').toLowerCase();
  const domain = String(email).split('@')[1]?.toLowerCase();
  return domain === allowedDomain;
}
