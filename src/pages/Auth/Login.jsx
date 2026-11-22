import { useState } from "react";
import { useNavigate, useLocation, Link as RouterLink } from "react-router-dom";
import Box from "@mui/material/Box";
import TextField from "@mui/material/TextField";
import Button from "@mui/material/Button";
import Alert from "@mui/material/Alert";
import Link from "@mui/material/Link";
import Stack from "@mui/material/Stack";
import Checkbox from "@mui/material/Checkbox";
import FormControlLabel from "@mui/material/FormControlLabel";
import Typography from "@mui/material/Typography";
import Divider from "@mui/material/Divider";

import InputAdornment from "@mui/material/InputAdornment";
import IconButton from "@mui/material/IconButton";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import VisibilityOffRoundedIcon from "@mui/icons-material/VisibilityOffRounded";

import { useAuth } from "../../context/auth-context";
import AuthLayout from "./AuthLayout";

// หัวข้อช่องกรอกที่วางเหนือ input
const fieldLabelSx = {
  display: "block",
  mb: 0.75,
  fontSize: 14,
  fontWeight: 600,
  color: "text.primary",
};

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [showPassword, setShowPassword] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const redirectTo = from?.pathname ? `${from.pathname}${from.search || ""}` : "/dashboard";
  const infoMessage = location.state?.message || "";

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      await login(email, password, rememberMe);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "เข้าสู่ระบบไม่สำเร็จ กรุณาลองใหม่",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="เข้าสู่ระบบ"
      subtitle="กรุณาเข้าสู่ระบบด้วยอีเมลและรหัสผ่านของคุณ"
    >
      <Box component="form" onSubmit={handleSubmit}>
        <Stack spacing={2}>
          {infoMessage && <Alert severity="info">{infoMessage}</Alert>}
          {error && <Alert severity="error">{error}</Alert>}

          {/* label วางเหนือช่อง (ไม่ใช่ label ลอยของ MUI) — ผูกกับ input ด้วย htmlFor/id
              รับอีเมลทุกโดเมน — บัญชีที่สมัครเองยังต้องรอผู้ดูแลอนุมัติก่อนเข้าใช้ได้ */}
          <Box>
            <Typography
              component="label"
              htmlFor="login-email"
              sx={fieldLabelSx}
            >
              อีเมล
            </Typography>
            <TextField
              id="login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              required
              fullWidth
            />
          </Box>

          <Box>
            <Typography
              component="label"
              htmlFor="login-password"
              sx={fieldLabelSx}
            >
              รหัสผ่าน
            </Typography>
            <TextField
              id="login-password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="กรอกรหัสผ่าน"
              autoComplete="current-password"
              required
              fullWidth
              slotProps={{
                input: {
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        tabIndex={-1}
                        onClick={() => setShowPassword((v) => !v)}
                        edge="end"
                      >
                        {showPassword ? (
                          <VisibilityOffRoundedIcon sx={{ fontSize: 18 }} />
                        ) : (
                          <VisibilityRoundedIcon sx={{ fontSize: 18 }} />
                        )}
                      </IconButton>
                    </InputAdornment>
                  ),
                },
              }}
            />
          </Box>

          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              columnGap: 1,
            }}
          >
            <FormControlLabel
              control={
                <Checkbox
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  size="small"
                />
              }
              label={<Typography variant="body2">จดจำการเข้าสู่ระบบ</Typography>}
            />
            <Link component={RouterLink} to="/forgot-password" variant="body2">
              ลืมรหัสผ่าน?
            </Link>
          </Box>

          <Button
            type="submit"
            variant="contained"
            size="large"
            fullWidth
            disabled={submitting}
          >
            {submitting ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </Button>

          <Divider sx={{ my: 0.5 }} />

          <Box sx={{ textAlign: "center" }}>
            <Typography variant="body2" color="text.secondary" component="span">
              ยังไม่มีบัญชี?{" "}
            </Typography>
            <Link component={RouterLink} to="/register" variant="body2">
              สมัครสมาชิก
            </Link>
          </Box>
        </Stack>
      </Box>
    </AuthLayout>
  );
}
