import type { DesignSettings } from "./design"

/** As in a shop that never changed it (tshirt-backend, lib/site/design-defaults.ts) */
export const DEFAULT_DESIGN: DesignSettings = {
  inks: [
    { name: "Trắng", hex: "#FFFFFF" },
    { name: "Đen", hex: "#141414" },
    { name: "Đỏ", hex: "#C8102E" },
    { name: "Cam", hex: "#F26B1D" },
    { name: "Vàng", hex: "#FFC917" },
    { name: "Xanh lá", hex: "#00A878" },
    { name: "Xanh dương", hex: "#1D4F91" },
    { name: "Hồng", hex: "#FF5FA8" },
  ],
  fonts: ["Áp phích", "Cao", "Gọn", "Tròn", "Khối", "Khuôn", "Cổ điển", "Bảng hiệu", "Cọ", "Viết tay"].map((id) => ({ id, name: id, on: true })),
  defaultFont: "Áp phích",
  productId: null,
  homeColors: 7,
}
