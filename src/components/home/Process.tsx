const STEPS = [
  ["Soi file", "Hình phải nằm gọn trong vùng in và đủ nét khi lên khổ thật. Sai thì báo bạn trước khi in."],
  ["Ép phẳng", "Áo trơn được ép nóng một lượt. Vải phẳng thì mực mới ăn đều."],
  ["In", "Đầu phun chạy từng đường, đưa mực thẳng vào sợi vải. Áo màu tối được lót một lớp trắng trước."],
  ["Sấy", "Hơi nóng giữ mực lại trên vải. Áo ra khỏi máy được soi lại với bản bạn đã duyệt."],
  ["Gói", "Gấp gọn, bỏ hộp, dán kín."],
  ["Giao", "Lên xe, tới cửa nhà bạn."],
] as const

/** How a shirt will be printed. A plan, and said to be one */
export function Process() {
  return (
    <section id="cach-in" aria-labelledby="process" className="border-y-[2.5px] border-ink bg-leaf px-4 py-20 lg:px-8 lg:py-32">
      <h2 id="process" className="display text-6xl lg:text-[9rem]">Áo được in thế nào</h2>
      <p className="mt-4 text-lg font-semibold">Quy trình dự kiến, áp dụng khi mở bán.</p>
      <ol className="mt-10 lg:mt-16">
        {STEPS.map(([name, text]) => (
          <li key={name} className="grid gap-x-8 gap-y-2 border-t-[2.5px] border-ink py-6 lg:grid-cols-[1fr_1fr] lg:items-baseline">
            <h3 className="display text-5xl lg:text-7xl">{name}</h3>
            <p className="max-w-[34em] text-lg">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
