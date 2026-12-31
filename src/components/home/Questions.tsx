/** Only what the site does today. Delivery times and returns wait until there is a workshop to keep them */
const QUESTIONS = [
  ["Đã mua được chưa?", "Chưa. Xưởng in đang được chuẩn bị. Bạn thiết kế thử và lưu lại trước được, giá trên trang là giá dự kiến."],
  ["Không biết thiết kế thì sao?", "Gõ một câu là có áo. Hoặc lấy một mẫu có sẵn rồi thay chữ của bạn vào."],
  ["Gửi được ảnh loại nào?", "JPG, PNG hoặc SVG, tối đa 10 MB. Trình thiết kế cho biết ảnh của bạn in nét đến bao nhiêu cm."],
  ["Hình in to cỡ nào?", "Mỗi sản phẩm có khung in riêng, vẽ sẵn trong trang thiết kế. Hình của bạn rộng, cao bao nhiêu cm thì hiện ở bước xem thử."],
  ["Lưu rồi sửa tiếp được không?", "Được. Bấm Lưu, lần sau mở lại cùng loại áo trên máy này là thấy. Áo trong giỏ cũng sửa được."],
] as const

export function Questions() {
  return (
    <section id="faq" aria-labelledby="questions" className="grid gap-10 px-4 py-20 lg:grid-cols-2 lg:px-8 lg:py-32">
      <h2 id="questions" className="display text-6xl lg:text-8xl">Hỏi trước khi thử</h2>
      <dl>
        {QUESTIONS.map(([question, answer]) => (
          <div key={question} className="mb-9">
            <dt className="text-xl font-semibold">{question}</dt>
            <dd className="mt-2 max-w-[52ch] text-[17px] leading-relaxed">{answer}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
