const BLACKLIST = [
  'password',
  'password123',
  'admin',
  'administrator',
  'qwerty',
  '123456',
  '12345678',
  '111111',
  'abcdef',
];

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// จับเป็นคำ (word boundary): "my-admin-pass" โดน แต่ "superadmin" ไม่โดน
function containsBlacklistedWord(password) {
  return BLACKLIST.some((word) => {
    const pattern = new RegExp(`\\b${escapeRegExp(word)}\\b`, 'i');
    return pattern.test(password);
  });
}

// ส่วนหน้า @ ของอีเมล และคำย่อยที่ยาว ≥ 4 ตัว (somchai.k -> somchai.k, somchai)
function emailParts(email) {
  const local = String(email || '').split('@')[0].toLowerCase();
  if (local.length < 3) return [];
  const words = local.split(/[._+-]+/).filter((w) => w.length >= 4);
  return [...new Set([local, ...words])];
}

// คืน array ข้อผิดพลาด — ส่ง email มาด้วยเพื่อตรวจกฎ "ห้ามมีชื่ออีเมลในรหัสผ่าน"
export function validatePassword(password, email = '') {
  const errors = [];

  if (!password) {
    errors.push('กรุณากรอกรหัสผ่าน');
    return errors;
  }

  if (password.length < 10) {
    errors.push('รหัสผ่านต้องมีความยาว 10 ตัวอักษร ขึ้นไป');
  }
  if (!/[A-Z]/.test(password)) {
    errors.push('ต้องมีตัวอักษรภาษาอังกฤษตัวพิมพ์ใหญ่');
  }
  if (!/[a-z]/.test(password)) {
    errors.push('ต้องมีตัวอักษรภาษาอังกฤษตัวพิมพ์เล็ก');
  }
  if (!/[0-9]/.test(password)) {
    errors.push('ต้องมีตัวเลขอย่างน้อย 1 ตัว');
  }
  if (!/[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?]/.test(password)) {
    errors.push('ต้องมีอักขระพิเศษอย่างน้อย 1 ตัว');
  }
  if (/\s/.test(password)) {
    errors.push('ห้ามมีช่องว่างในรหัสผ่าน');
  }
  if (/(.)\1{2,}/.test(password)) {
    errors.push('ห้ามใช้ตัวอักษรซ้ำติดกัน เช่น aaa หรือ 111');
  }

  if (containsBlacklistedWord(password)) {
    errors.push('รหัสผ่านง่ายเกินไป');
  }
  const lower = password.toLowerCase();
  if (emailParts(email).some((part) => lower.includes(part))) {
    errors.push('ห้ามมีชื่ออีเมลอยู่ในรหัสผ่าน');
  }

  return errors;
}
