// จุดเริ่ม server — dev: port 5000, Cloud Run: PORT=8080 + เสิร์ฟ dist/ (STATIC_DIR)
import 'dotenv/config'; // ต้องมาก่อน import อื่น — โหลด .env ครั้งเดียวให้ทุกโมดูล
import app from './app.js';

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Auth API] running at http://localhost:${PORT}`);
});
