// เลย์เอาต์กลางสำหรับหน้า Login / ForgotPassword / ResetPassword
import Box from "@mui/material/Box";
import Card from "@mui/material/Card";
import CardContent from "@mui/material/CardContent";
import Typography from "@mui/material/Typography";
import { useTheme, alpha } from "@mui/material/styles";
import AuthBackground from "./AuthBackground";
import BrandLogo from "../../components/BrandLogo";

export default function AuthLayout({ title, subtitle, children }) {
  const theme = useTheme();
  const { primary, background, text } = theme.palette;

  return (
    <Box
      sx={{
        position: "relative",
        overflow: "hidden",
        minHeight: "100vh",
        // คอลัมน์: โลโก้ชิดด้านบนของหน้า / การ์ดอยู่กึ่งกลางพื้นที่ที่เหลือ
        // (ไม่ใช้ position absolute — การ์ดยาวบนจอเล็กจะได้ไม่ทับโลโก้)
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        bgcolor: background.default,
        p: 2,
      }}
    >
      <AuthBackground />

      {/* โลโก้ GISTDA ทางซ้าย + ชื่อ 2 บรรทัดทางขวา */}
      <BrandLogo sx={{ pt: { xs: 1, sm: 3 }, mb: 2 }} />

      <Box
        sx={{
          position: "relative",
          flex: 1,
          width: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Card
          sx={{
            position: "relative",
            width: "100%",
            maxWidth: 400,
            bgcolor: alpha(background.paper, 0.82),
            backdropFilter: "blur(18px)",
            border: `1px solid ${alpha("#FFFFFF", 0.8)}`,
            boxShadow: `0 24px 60px ${alpha(primary.main, 0.14)}`,
          }}
        >
          <CardContent sx={{ p: { xs: 2.5, sm: 4 } }}>
            {/* หัวข้อ + คำอธิบายกึ่งกลางการ์ด (textAlign ด้วย — subtitle ยาวตัดบรรทัดแล้วยังอยู่กลาง) */}
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
              }}
            >
              <Typography variant="h5" sx={{ color: text.head, mb: 0.5 }}>
                {title}
              </Typography>
              {subtitle && (
                <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
                  {subtitle}
                </Typography>
              )}
            </Box>

            {children}
          </CardContent>
        </Card>
      </Box>
    </Box>
  );
}
