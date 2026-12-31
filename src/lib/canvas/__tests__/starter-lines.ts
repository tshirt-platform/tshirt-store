import type { TemplateLine } from "@/lib/canvas/templates"

/** Lettering of the templates every shop starts with, as src/lib/design-templates/starters.ts in tshirt-backend has them */
export const STARTER_LINES: TemplateLine[] = [
  { text: "12A", font: "Áp phích", color: "ink", outline: "paper", block: "#FFC917", width: 430, y: 452 },
  { text: "ĐỘI BÓNG", font: "Áp phích", color: "ink", curve: 42, spacing: 40, width: 690, y: 200 },
  { text: "MÙA GIẢI 2026", font: "Áp phích", color: "#141414", band: "#FFC917", spacing: 110, width: 480, y: 660 },
  { text: "MINH", font: "Khuôn", color: "ink", curve: 26, spacing: 90, width: 540, y: 165 },
  { text: "07", font: "Khuôn", color: "ink", outline: "paper", block: "#E4372B", width: 560, y: 440 },
  { text: "CHI NHÁNH QUẬN 3", font: "Áp phích", color: "#141414", band: "#FF5FA8", curve: 12, spacing: 110, width: 640, y: 384, angle: -7, worn: true },
  { text: "Hội ăn khuya", font: "Bảng hiệu", color: "#F6EAD2", outline: "#141414", block: "#FF5FA8", width: 740, y: 235, angle: -7, worn: true },
  { text: "ĐANG", font: "Khối", color: "#FFC917", outline: "#141414", block: "#E4372B", width: 500, y: 175 },
  { text: "BẬN", font: "Khối", color: "#FFC917", outline: "#141414", block: "#E4372B", width: 500, y: 378 },
  { text: "NGỦ", font: "Khối", color: "#FFC917", outline: "#141414", block: "#E4372B", width: 500, y: 618 },
]
