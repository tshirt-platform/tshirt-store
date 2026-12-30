export interface TemplateLine {
  text: string
  /** Label of one of DESIGN_FONTS */
  font: string
  /** "ink" is white on dark shirts and black on light ones */
  color: string
  /** Scene units; the print area is 800 wide and 1143 high */
  width: number
  y: number
  maxHeight?: number
  angle?: number
}

export type DesignTemplate = { id: string; name: string } & (
  | { kind: "picture"; src: string; thumb: string }
  | { kind: "text"; lines: TemplateLine[] }
)

const picture = (id: string, name: string): DesignTemplate => ({
  id,
  name,
  kind: "picture",
  src: `/images/template/${id}.webp`,
  thumb: `/images/template/${id}-thumb.webp`,
})

/** A picture is placed no wider than it prints sharp, so small files make small prints */
export const TEMPLATES: DesignTemplate[] = [
  {
    id: "team",
    name: "Áo đội",
    kind: "text",
    lines: [
      { text: "ĐỘI BÓNG", font: "Áp phích", color: "ink", width: 620, y: 200 },
      { text: "12A", font: "Áp phích", color: "ink", width: 470, y: 470 },
    ],
  },
  {
    id: "name-number",
    name: "Tên và số",
    kind: "text",
    lines: [
      { text: "MINH", font: "Cao", color: "ink", width: 380, y: 130 },
      { text: "07", font: "Khuôn", color: "ink", width: 520, y: 450 },
    ],
  },
  {
    id: "group",
    name: "Nhóm bạn",
    kind: "text",
    lines: [
      { text: "Hội ăn khuya", font: "Bảng hiệu", color: "#FF5FA8", width: 600, y: 260, angle: -5 },
      { text: "CHI NHÁNH QUẬN 3", font: "Gọn", color: "ink", width: 470, y: 400, angle: -5 },
    ],
  },
  {
    id: "shout",
    name: "Nói to",
    kind: "text",
    lines: [{ text: "ĐANG\nBẬN\nNGỦ", font: "Khối", color: "#FFC917", width: 520, y: 400 }],
  },
  picture("t5", "Gấu graffiti"),
  picture("t4", "Gấu Bear Brand"),
  picture("t1", "Thỏ bông"),
]
