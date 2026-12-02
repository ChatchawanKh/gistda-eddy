// Highcharts instance กลางของทุกกราฟ + module ที่ใช้:
//   more (polar ของ WindRose — ไม่โหลดจะวาดเป็นแท่งเงียบ ๆ), exporting/export-data/
//   offline-exporting (PNG/CSV ผ่าน ChartCardMenu), full-screen, heatmap, accessibility
import Highcharts from "highcharts";
import * as HighchartsReactModule from "highcharts-react-official";
import HighchartsMore from "highcharts/highcharts-more";
import HighchartsExporting from "highcharts/modules/exporting";
import HighchartsExportData from "highcharts/modules/export-data";
import HighchartsOfflineExporting from "highcharts/modules/offline-exporting";
import HighchartsFullScreen from "highcharts/modules/full-screen";
import HighchartsHeatmap from "highcharts/modules/heatmap";
import HighchartsAccessibility from "highcharts/modules/accessibility";

// module เป็น UMD — Vite/Rolldown บางเวอร์ชัน interop default ซ้อนกัน จึงแกะเอง
const unwrapDefault = (mod) => mod?.default?.default || mod?.default || mod;

function initModule(mod) {
  const fn = unwrapDefault(mod);
  if (typeof fn === "function") fn(Highcharts);
}

export const HighchartsReact = unwrapDefault(HighchartsReactModule);

initModule(HighchartsMore);
initModule(HighchartsExporting);
initModule(HighchartsExportData);
initModule(HighchartsOfflineExporting);
initModule(HighchartsFullScreen);
initModule(HighchartsHeatmap);
initModule(HighchartsAccessibility);

// สีจาก src/style/Theme.jsx (ไฟล์นี้อยู่นอก React tree ใช้ useTheme ไม่ได้) — แก้ธีมต้องแก้ที่นี่ด้วย
const MENU_COLORS = {
  grayText: "#46423C", // GRAY[700]
  graySubtle: "#8A8378", // GRAY[500]
  grayHover: "#F1EFEA", // GRAY[100]
  grayBorder: "#E6E2DA", // GRAY[200]
  blueHoverBg: "#EAF2FF", // BLUE[50]
  blueHoverText: "#0038AD", // BLUE[700]
};

// จอสัมผัส: ปิด followTouchMove ไม่งั้นนิ้วแตะกราฟแล้วเลื่อนหน้าไม่ได้
const IS_TOUCH =
  typeof window !== "undefined" &&
  Boolean(window.matchMedia?.("(pointer: coarse)").matches);

Highcharts.setOptions({
  tooltip: { followTouchMove: !IS_TOUCH },
  lang: {
    contextButtonTitle: "ตัวเลือกเพิ่มเติม",
    downloadPNG: "ดาวน์โหลดรูปภาพ (PNG)",
    downloadCSV: "ดาวน์โหลดข้อมูล (CSV)",
    viewFullscreen: "ดูแบบเต็มจอ",
    exitFullscreen: "ออกจากโหมดเต็มจอ",
    resetZoom: "รีเซ็ตการซูม",
    resetZoomTitle: "ยกเลิกการซูม กลับไปมุมมองเต็ม",
  },
  chart: {
    // ลากเพื่อซูมแกน X — ปิด mouse wheel ไม่ให้แย่ง scroll หน้า
    zooming: {
      type: "x",
      mouseWheel: { enabled: false },
      resetButton: {
        relativeTo: "plot",
        position: { align: "right", x: -6, y: 4 },
        theme: {
          fill: "#FFFFFF",
          stroke: MENU_COLORS.grayBorder,
          "stroke-width": 1,
          r: 8,
          padding: 7,
          style: {
            color: MENU_COLORS.grayText,
            fontSize: "11.5px",
            fontWeight: "500",
            fontFamily: '"Kanit", "Noto Sans Thai", sans-serif',
          },
          states: {
            hover: {
              fill: MENU_COLORS.blueHoverBg,
              stroke: MENU_COLORS.blueHoverText,
              style: { color: MENU_COLORS.blueHoverText },
            },
          },
        },
      },
    },
    events: {
      // เต็มจอใช้พื้นขาว (ปกติโปร่งใส browser จะเทดำ) — คู่กับ :fullscreen ใน Theme.jsx
      fullscreenOpen() {
        this.update({ chart: { backgroundColor: "#FFFFFF" } }, true, false, false);
      },
      fullscreenClose() {
        this.update(
          { chart: { backgroundColor: "transparent" } },
          true,
          false,
          false,
        );
      },
    },
  },
  navigation: {
    buttonOptions: {
      symbolStroke: MENU_COLORS.graySubtle,
      symbolStrokeWidth: 1.75,
      theme: {
        fill: "transparent",
        stroke: "none",
        r: 8,
        padding: 6,
        states: {
          hover: { fill: MENU_COLORS.grayHover },
          select: { fill: MENU_COLORS.grayBorder },
        },
      },
    },
    menuStyle: {
      background: "#FFFFFF",
      border: `1px solid ${MENU_COLORS.grayBorder}`,
      borderRadius: "12px",
      boxShadow: "0 12px 28px rgba(15, 23, 42, 0.12), 0 4px 10px rgba(15, 23, 42, 0.06)",
      padding: "6px",
    },
    menuItemStyle: {
      color: MENU_COLORS.grayText,
      fontSize: "12.5px",
      fontFamily: '"Kanit", "Noto Sans Thai", sans-serif',
      fontWeight: "500",
      padding: "8px 12px",
      margin: "1px 0",
      borderRadius: "8px",
      transition: "background-color 120ms ease, color 120ms ease",
    },
    menuItemHoverStyle: {
      background: MENU_COLORS.blueHoverBg,
      color: MENU_COLORS.blueHoverText,
    },
  },
});

// เปิด export engine แต่ซ่อนปุ่มของ Highcharts — ใช้ ChartCardMenu แทน
// ไม่ส่งข้อมูลกราฟไป export server ภายนอก; libURL ใช้เฉพาะ PDF ซึ่งเมนูไม่มี (ตั้งไว้ให้ไม่เตือน)
export const EXPORTING_DEFAULTS = {
  enabled: true,
  fallbackToExportServer: false,
  libURL: `https://code.highcharts.com/${Highcharts.version}/lib`,
  buttons: {
    contextButton: { enabled: false },
  },
};

export default Highcharts;