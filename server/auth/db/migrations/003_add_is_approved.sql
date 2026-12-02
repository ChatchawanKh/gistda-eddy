-- สำหรับ DB ที่สร้างจาก schema.sql รุ่นก่อนมีคอลัมน์นี้ — บัญชีเดิมได้ TRUE ทั้งหมด

ALTER TABLE users
  ADD COLUMN IF NOT EXISTS is_approved BOOLEAN NOT NULL DEFAULT TRUE;
