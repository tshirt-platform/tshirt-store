import { group } from "../define"

/** Words that sentences all over the shop are made with */
export const words = [
  group("Từ dùng chung", {
    "noun.shirt": ["áo", "Tên gọi chung của áo thun, polo, hoodie. Viết thường, vì nó đứng giữa câu: Màu áo, Thêm 3 áo nữa"],
    "noun.bag": ["túi", "Tên gọi của túi vải, đứng giữa câu"],
    "noun.product": ["sản phẩm", "Tên gọi của món không phải áo hay túi, hoặc khi có nhiều loại khác nhau"],
    "side.both": ["{first} và {second}", "Nối hai mặt: mặt trước và mặt sau"],
    "size.named": ["size {size}", "Giữa câu, như: Trắng, size M"],
    "size.one": ["Một cỡ", "Dùng cho sản phẩm không chia size"],
    "price.none": "Chưa có giá",
    "price.under": ["Dưới {price}", "Khoảng giá thấp nhất trong bộ lọc"],
    "order.number": ["#{number}", "Cách viết mã đơn trên trang cửa hàng, ví dụ DH-{number}. Trong trang quản trị, mã đơn vẫn là #12"],
    "dialog.close": ["Đóng", "Nút đóng cửa sổ, cho người dùng trình đọc màn hình"],
  }),
  group("Bảng tính tiền", {
    "money.subtotal": "Tạm tính",
    "money.delivery": "Phí vận chuyển",
    "money.total": "Tổng cộng",
    "money.other": ["Thuế và điều chỉnh", "Chỉ hiện khi tổng tiền còn khoản khác ngoài tiền hàng, phí giao và giảm giá"],
  }),
] as const
