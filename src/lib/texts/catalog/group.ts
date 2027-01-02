import { group } from "../define"

const SPOKEN = "Lời đọc cho người dùng trình đọc màn hình, không hiện trên trang"

/** Several pieces ordered as one: many sizes, a family, a team */
export const groupOrder = [
  group("Đặt nhiều áo một lần", {
    "group.sizes.start": ["Đặt nhiều size một lúc", "Nút ở bước xem thử, dưới các ô size"],
    "group.sizes.stop": ["Chỉ đặt một size", "Nút quay lại, khi đang chọn nhiều size"],
    "group.sizes.title": "Mỗi size mấy cái?",
    "group.sizes.total": ["Tổng cộng {count} {noun}", "Ví dụ: Tổng cộng 12 áo"],
    "group.sizes.count": ["Số lượng {noun} {size}", SPOKEN],
    "group.sizes.fewer": ["Bớt một {noun} {size}", SPOKEN],
    "group.sizes.more": ["Thêm một {noun} {size}", SPOKEN],
    "group.sizes.none": ["Nhập số lượng trước", "Nút đặt hàng khi khách chưa nhập số lượng của size nào"],
    "group.secondSide": ["Giá đã gồm {price} mỗi cái cho mặt in thứ hai.", "Dưới phần Hình in ở bước xem thử. Mức thu đặt ở Nội dung > Mở bán, giao hàng"],
    "group.number": ["số {number}", "Số in trên áo, trong giỏ hàng và đơn hàng. Ví dụ: số 07"],
    "group.payAhead": ["Nhóm từ {from} cái trở lên cần đặt cọc hoặc chuyển khoản trước, vì áo in riêng theo đơn của bạn.", "Ở bước thanh toán, khi không có lựa chọn trả tiền lúc nhận. Số lượng đặt ở Nội dung > Mở bán, giao hàng"],
  }),
  group("Nhóm áo trong giỏ hàng", {
    "group.cart.sizes": ["{product}, nhiều size", "Tên khối trong giỏ khi một thiết kế đặt nhiều size"],
    "group.cart.names": ["{product}, in tên từng người", "Tên khối trong giỏ khi khách chưa đặt tên cho nhóm"],
    "group.cart.pictures": ["Nhóm áo, mỗi người một hình", "Tên khối trong giỏ khi khách chưa đặt tên cho nhóm"],
    "group.cart.count": ["{count} cái", "Cạnh tên nhóm"],
    "group.cart.all": ["Xem cả {count} dòng", "Nút mở rộng một nhóm dài trong giỏ"],
    "group.cart.fold": "Thu gọn",
    "group.cart.edit": ["Sửa cả nhóm", "Khi mỗi người một hình hoặc một tên"],
    "group.cart.remove": ["Xoá cả nhóm", "Nút, và tiêu đề hộp hỏi lại"],
    "group.cart.removeText": "{count} cái trong nhóm này sẽ bị bỏ khỏi giỏ cùng thiết kế của chúng.",
    "group.cart.removeOne": ["{count} cái sẽ bị bỏ khỏi nhóm.", "Hộp hỏi lại khi xoá một dòng của nhóm làm mất mức giảm theo số lượng"],
    "group.cart.losesTier": ["Giỏ hàng cũng sẽ không còn được giảm {percent}% theo số lượng.", "Thêm vào hộp hỏi lại khi xoá nhóm làm mất mức giảm đang có"],
    "group.cart.keep": "Giữ lại",
  }),
  group("Lỗi khi đặt nhóm", {
    "group.error.broken": "Có áo trong nhóm bị thiếu thiết kế hoặc thông tin. Hãy mở lại nhóm áo và lưu lần nữa.",
    "group.error.tooLarge": ["Một nhóm đặt được tối đa {most} cái. Cần nhiều hơn, hãy liên hệ cửa hàng.", "{most} đặt ở Nội dung > Mở bán, giao hàng"],
    "group.error.price": ["Giá của một món trong giỏ vừa thay đổi. Hãy xem lại giỏ hàng rồi đặt lại.", "Khi bạn đổi tiền in mặt thứ hai hoặc in tên lúc khách đang đặt"],
  }),
] as const
