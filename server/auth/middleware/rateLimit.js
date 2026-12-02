// rate limit endpoint สาธารณะ — memory store นับแยกต่อ instance
import { rateLimit, ipKeyGenerator } from 'express-rate-limit';

const FIFTEEN_MINUTES = 15 * 60 * 1000;
const ONE_HOUR = 60 * 60 * 1000;

function limiter({ windowMs, limit, message, ...rest }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message },
    ...rest,
  });
}

// ต่อ IP: รวมทุกบัญชี กันการไล่เดารหัสผ่านจากเครื่องเดียว
export const loginIpLimiter = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 20,
  message: 'มีการพยายามเข้าสู่ระบบมากเกินไป กรุณารอ 15 นาทีแล้วลองใหม่',
});

// ต่ออีเมล: นับเฉพาะครั้งที่ล้มเหลว
export const loginAccountLimiter = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    return email ? `email:${email}` : `ip:${ipKeyGenerator(req.ip)}`;
  },
  message: 'ใส่รหัสผ่านผิดหลายครั้งเกินไป บัญชีนี้ถูกล็อกชั่วคราว กรุณารอ 15 นาทีแล้วลองใหม่',
});

export const forgotPasswordLimiter = limiter({
  windowMs: ONE_HOUR,
  limit: 5,
  message: 'ขอลิงก์ตั้งรหัสผ่านใหม่บ่อยเกินไป กรุณารอสักครู่แล้วลองใหม่',
});

export const resetPasswordLimiter = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  message: 'มีการพยายามตั้งรหัสผ่านใหม่มากเกินไป กรุณารอสักครู่แล้วลองใหม่',
});

export const registerLimiter = limiter({
  windowMs: ONE_HOUR,
  limit: 10,
  message: 'มีการสมัครสมาชิกจากเครื่องนี้มากเกินไป กรุณารอสักครู่แล้วลองใหม่',
});

// กันเดารหัสปัจจุบันถ้า token หลุด
export const changePasswordLimiter = limiter({
  windowMs: FIFTEEN_MINUTES,
  limit: 10,
  message: 'มีการพยายามเปลี่ยนรหัสผ่านมากเกินไป กรุณารอสักครู่แล้วลองใหม่',
});
