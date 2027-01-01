import { group } from "../define"

export const home = [
  group("Trang chủ", {
    "home.hero.continue": "Sửa tiếp chiếc này",
    "home.hero.shirt": ["Áo thun mang câu của bạn. Kéo để xoay", "Lời tả chiếc áo 3D, cho người dùng trình đọc màn hình"],
    "home.products.all": "Xem trang sản phẩm",
    "home.products.allCount": "Xem cả {count} sản phẩm",
    "home.onPeople.button": "Thêm hình, đổi phông, soi gần",
    "home.onPeople.photo": ["{name} mặc áo mang câu của bạn", "Lời tả ảnh, cho người dùng trình đọc màn hình"],
    "home.onPeople.loading": "Đang tải ảnh",
    "home.process.steps": ["Các bước", "Tên của hàng nút 1 đến 6, cho người dùng trình đọc màn hình"],
    "home.process.step": "Bước {number}: {name}",
    "price.from": ["từ", "Đứng trước giá thấp nhất: từ 149.000 ₫"],
  }),
] as const
