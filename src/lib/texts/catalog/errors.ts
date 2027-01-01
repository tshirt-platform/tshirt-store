import { group } from "../define"

export const errors = [
  group("Lỗi chung", {
    "fault.network": "Không thể kết nối tới máy chủ. Vui lòng kiểm tra mạng và thử lại.",
    "fault.tooMany": "Thử quá nhiều lần, vui lòng đợi ít phút rồi thử lại",
    "fault.stock": ["Sản phẩm vừa hết hàng hoặc không còn đủ số lượng này.", "Khi khách thêm vào giỏ hoặc đặt nhiều hơn số còn trong kho"],
  }),
] as const
