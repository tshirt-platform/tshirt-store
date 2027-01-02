import { DEFAULT_COLORS } from "./colors"
import { DEFAULT_DESIGN } from "./design-defaults"
import { DEFAULT_SELLING } from "./selling"
import type { HomeSection, Site } from "./types"

const SECTIONS: HomeSection[] = [
  { id: "hero", type: "hero", visible: true, title: "Nói bằng áo", label: "Bạn muốn áo nói gì?", example: "Sài Gòn không ngủ", button: "In thử" },
  { id: "on_people", type: "on_people", visible: true, title: "Mặc lên trông thế này", note: "Ảnh minh họa. Hình in được ghép lên ảnh, chưa phải áo thật." },
  { id: "products", type: "products", visible: true, title: "In lên món nào?", note: "" },
  { id: "templates", type: "templates", visible: true, title: "Lấy một mẫu có sẵn", note: "" },
  {
    id: "process",
    type: "process",
    visible: true,
    title: "Áo được in thế nào",
    note: "",
    steps: [
      { title: "Soi file", text: "Hình phải nằm gọn trong vùng in và đủ nét khi lên khổ thật. Sai thì báo bạn trước khi in." },
      { title: "Ép phẳng", text: "Áo trơn được ép nóng một lượt. Vải phẳng thì mực mới ăn đều." },
      { title: "In", text: "Đầu phun chạy từng đường, đưa mực thẳng vào sợi vải. Áo màu tối được lót một lớp trắng trước." },
      { title: "Sấy", text: "Hơi nóng giữ mực lại trên vải. Áo ra khỏi máy được soi lại với bản bạn đã duyệt." },
      { title: "Gói", text: "Gấp gọn, bỏ hộp, dán kín." },
      { title: "Giao", text: "Lên xe, tới cửa nhà bạn." },
    ],
  },
  { id: "prices", type: "prices", visible: true, title: "Giá", note: "Đã gồm hình in." },
  {
    id: "questions",
    type: "questions",
    visible: true,
    title: "Hỏi trước khi thử",
    items: [
      { question: "Không biết thiết kế thì sao?", answer: "Gõ một câu là có áo. Hoặc lấy một mẫu có sẵn rồi thay chữ của bạn vào." },
      { question: "Gửi được ảnh loại nào?", answer: "JPG, PNG hoặc SVG, tối đa 10 MB. Trình thiết kế cho biết ảnh của bạn in nét đến bao nhiêu cm." },
      { question: "Hình in to cỡ nào?", answer: "Mỗi sản phẩm có khung in riêng, vẽ sẵn trong trang thiết kế. Hình của bạn rộng, cao bao nhiêu cm thì hiện ở bước xem thử." },
      { question: "Lưu rồi sửa tiếp được không?", answer: "Được. Bấm Lưu, lần sau mở lại cùng loại áo trên máy này là thấy. Áo trong giỏ cũng sửa được." },
    ],
  },
  { id: "closing", type: "closing", visible: true, title: "Tới lượt bạn", button: "Chọn áo để thiết kế" },
]

/** What the site says when the backend has never answered: complete, and true of any shop */
export const DEFAULT_SITE: Site = {
  brand: { name: "Cửa hàng áo in", tagline: "", logo: null, favicon: null, shareImage: null, colors: DEFAULT_COLORS, headingFont: "big-shoulders" },
  status: { open: true, notice: "" },
  announcement: null,
  contact: { phone: "", email: "", zalo: "", facebook: "", instagram: "", tiktok: "", address: "", hours: "", company: "", tax_code: "" },
  seo: {
    title: "Tự thiết kế áo theo ý bạn",
    description: "Tự thiết kế áo thun, polo, hoodie, túi vải ngay trên trình duyệt và xem thử trước khi đặt.",
  },
  menus: {
    header: [
      { href: "/products", label: "Sản phẩm" },
      { href: "/#mau", label: "Mẫu" },
      { href: "/#cach-in", label: "Cách in" },
      { href: "/#gia", label: "Giá" },
      { href: "/orders", label: "Tra cứu đơn" },
    ],
    footer: [
      { href: "/products", label: "Sản phẩm" },
      { href: "/#mau", label: "Mẫu có sẵn" },
      { href: "/#gia", label: "Giá" },
      { href: "/#faq", label: "Hỏi đáp" },
      { href: "/orders", label: "Tra cứu đơn" },
    ],
  },
  delivery: null,
  selling: { ...DEFAULT_SELLING, perPage: 12 },
  sections: SECTIONS,
  design: DEFAULT_DESIGN,
  texts: {},
  pages: [],
}
