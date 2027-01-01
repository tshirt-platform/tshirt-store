import type { QuantityTier } from "./tiers"
import type { Discount } from "./view"

/** Every text about discounts, in one place */
export const DISCOUNT_WORDS = {
  label: "Mã giảm giá",
  placeholder: "Nhập mã",
  apply: "Áp dụng",
  remove: (code: string) => `Bỏ mã ${code}`,
  empty: "Hãy nhập mã giảm giá.",
  failed: "Chưa áp dụng được mã, vui lòng thử lại.",
  notRemoved: "Chưa bỏ được mã, vui lòng thử lại.",
  dropped: (code: string) => `Mã ${code} không còn áp dụng cho giỏ hàng này nên đã được bỏ ra.`,
  ranOut: "Mã giảm giá vừa hết lượt dùng hoặc hết hạn. Hãy xem lại số tiền rồi đặt hàng lần nữa.",
  totalChanged: (total: string) => `Tổng tiền của đơn vừa thay đổi thành ${total}. Hãy xem lại rồi đặt hàng lần nữa.`,
  atShipping: "Trừ vào phí vận chuyển ở bước thanh toán.",
  other: "Thuế và điều chỉnh",
  name: (d: Discount, piece = "sản phẩm") => (d.tier_from === null ? `Mã ${d.code}` : `Giảm theo số lượng (từ ${d.tier_from} ${piece})`),
  tiersTitle: "Mua nhiều giảm thêm",
  tier: (t: QuantityTier, piece: string) => `Từ ${t.from} ${piece} giảm ${t.percent}%`,
  tiersNote: "Tính trên cả giỏ hàng, mỗi cái một thiết kế cũng được.",
  reached: (t: QuantityTier) => `Đang được giảm ${t.percent}% theo số lượng.`,
  more: (missing: number, piece: string, t: QuantityTier) => `Thêm ${missing} ${piece} nữa để được giảm ${t.percent}%.`,
  inCart: (count: number, piece: string) => `Đã tính ${count} ${piece} có sẵn trong giỏ.`,
} as const
