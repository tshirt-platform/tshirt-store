import { group } from "../define"

export const chrome = [
  group("Đầu trang", {
    "header.nav": ["Chính", "Tên của menu, cho người dùng trình đọc màn hình"],
    "header.home": ["{name}, về trang chủ", "Lời đọc cho logo, dành cho người dùng trình đọc màn hình"],
    "header.products": ["Sản phẩm", "Lối tắt tới trang sản phẩm trên điện thoại. Nên thật ngắn"],
    "header.start": "Bắt đầu thiết kế",
    "header.cart": "Giỏ hàng ({count})",
    "header.openMenu": "Mở menu",
    "header.closeMenu": "Đóng menu",
  }),
  group("Chân trang", {
    "footer.contact": "Liên hệ",
    "footer.social": "Theo dõi",
    "footer.links": "Xem thêm",
    "footer.pages": "Thông tin",
    "footer.phone": "Điện thoại",
    "footer.email": "Email",
    "footer.address": "Địa chỉ",
    "footer.hours": "Giờ làm việc",
    "footer.taxCode": "Mã số thuế: {code}",
  }),
  group("Tên trang trên thẻ trình duyệt", {
    "meta.cart": "Giỏ hàng",
    "meta.checkout": "Thanh toán",
    "meta.orders": "Tra cứu đơn hàng",
    "meta.payment": "Chuyển khoản",
    "meta.design": "Thiết kế",
    "meta.family": "Áo nhóm, mỗi người một hình",
  }),
  group("Băng báo", {
    "announcement.label": ["Thông báo của cửa hàng", "Lời đọc cho người dùng trình đọc màn hình. Chữ trên băng sửa ở Nội dung > Băng báo"],
  }),
  group("Khi tạm ngừng nhận đơn", {
    "closed.notice": ["Cửa hàng đang tạm ngừng nhận đơn.", "Chỉ hiện khi bạn không ghi lời nhắn riêng lúc đóng cửa hàng"],
    "closed.still": "Bạn vẫn thiết kế và lưu lại được.",
    "closed.cart": "Áo trong giỏ vẫn được giữ.",
    "closed.button": "Tạm ngừng nhận đơn",
  }),
  group("Trang lỗi", {
    "notFound.title": "Trang không tồn tại",
    "notFound.advice": "Đường dẫn này không có gì cả, hoặc sản phẩm đã được gỡ. Bạn xem các sản phẩm khác nhé.",
    "notFound.products": "Xem sản phẩm",
    "notFound.home": "Về trang chủ",
    "error.title": "Đã có lỗi xảy ra",
    "error.advice": "Trang không tải được. Bạn thử lại nhé; nếu vẫn lỗi, hãy quay lại sau ít phút.",
    "error.retry": "Thử lại",
    "error.trying": "Đang thử…",
    "error.products.title": "Chưa lấy được sản phẩm",
    "error.products.advice": "Cửa hàng đang không trả lời. Bạn thử lại sau ít phút nhé. Áo trong giỏ và thiết kế đã lưu vẫn còn.",
  }),
] as const
