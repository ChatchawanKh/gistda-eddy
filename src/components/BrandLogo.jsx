// โลโก้ GISTDA + ชื่อระบบ — ใช้ร่วมกันที่หน้า Auth (AuthLayout) และหน้า 404 (NotFound)
// วางไว้ด้านบนของหน้า นอกการ์ด
import Box from "@mui/material/Box";
import Typography from "@mui/material/Typography";
import { useTheme } from "@mui/material/styles";
// ตัดขอบโปร่งใสจาก gistda-logo.png และย่อเหลือสูง 144px (แสดงจริง 24px — คมบนจอความละเอียดสูง)
import gistdaLogo from "../assets/img/logo/gistda-logo-trimmed.png";

export default function BrandLogo({ sx }) {
  const { text } = useTheme().palette;

  return (
    <Box
      sx={{
        position: "relative", // ให้อยู่เหนือพื้นหลังที่ position absolute
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 1.5,
        ...sx,
      }}
    >
      <Box
        component="img"
        src={gistdaLogo}
        alt=""
        aria-hidden
        sx={{
          pr: "8px",
          height: 24,
          width: "auto",
          display: "block",
          flexShrink: 0,
        }}
      />
      <Box sx={{ minWidth: 0, textAlign: "start" }}>
        <Typography variant="h6" sx={{ color: text.head, lineHeight: 1.1 }}>
          GISTDA
        </Typography>
        <Typography
          variant="caption"
          sx={{ display: "block", lineHeight: 1.2, color: text.secondary }}
        >
          Eddy
        </Typography>
      </Box>
    </Box>
  );
}
