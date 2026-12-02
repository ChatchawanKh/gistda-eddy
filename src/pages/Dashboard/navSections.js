// เมนูด้านข้าง — key = path ระดับบนสุด; จัดการผู้ใช้อยู่ใน /settings/manage-user
import DashboardRoundedIcon from "@mui/icons-material/DashboardRounded";
import NotificationsActiveRoundedIcon from "@mui/icons-material/NotificationsActiveRounded";
import SettingsRoundedIcon from "@mui/icons-material/SettingsRounded";

// alertCount = badge จำนวนสถานีที่มีปัญหาบนเมนูแจ้งเตือน
export function buildNavSections(alertCount = 0) {
  return [
    {
      label: "ภาพรวม",
      items: [
        { key: "dashboard", label: "Dashboard", icon: DashboardRoundedIcon },
      ],
    },
    {
      label: "ข้อมูลตรวจวัด",
      items: [
        { key: "alerts", label: "แจ้งเตือนคุณภาพข้อมูล", icon: NotificationsActiveRoundedIcon, badge: alertCount },
      ],
    },
    {
      label: "จัดการระบบ",
      items: [
        { key: "settings", label: "การตั้งค่า", icon: SettingsRoundedIcon },
      ],
    },
  ];
}
