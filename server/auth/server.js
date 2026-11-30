// server/auth/server.js
// จุดเริ่มต้นของ server
//   dev       : npm run server (port 5000 แยกจาก Vite) — อ่านค่าจาก server/auth/.env
//   Cloud Run : CMD ใน Dockerfile (PORT=8080, STATIC_DIR=dist -> เสิร์ฟหน้าเว็บด้วย)
import app from './app.js';

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`[Auth API] running at http://localhost:${PORT}`);
});
