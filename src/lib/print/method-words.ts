import type { PrintMethod, PrintSetup } from "@tshirt-platform/shared"
import { formatCm } from "@/lib/design/problems"

/** How each way of printing works, for someone who has never seen it done. True of the method, whatever the shop */
const METHOD_WORDS: Record<PrintMethod, { name: string; how: string }> = {
  dtf: { name: "In phim ép nhiệt", how: "Hình được in lên một lớp phim mỏng, rồi ép nóng cho dính chặt vào vải. In được ảnh chụp, chữ nhỏ và bao nhiêu màu cũng được." },
  dtg: { name: "In thẳng lên vải", how: "Máy phun mực thẳng vào sợi vải như in lên giấy, nên hình mềm, sờ gần như không thấy cộm. In được ảnh chụp và nhiều màu." },
  screen: { name: "In lụa", how: "Mỗi màu mực được kéo qua một khuôn riêng, lớp mực dày và đậm. Hợp với chữ và hình ít màu, không hợp với ảnh chụp." },
  sublimation: { name: "In chuyển nhiệt", how: "Mực gặp nóng thì ngấm hẳn vào sợi vải, nên hình không cộm và không bong. In được ảnh chụp và nhiều màu." },
  vinyl: { name: "Decal ép nhiệt", how: "Chữ và hình được cắt ra từ miếng decal màu rồi ép nóng lên vải. Hợp với tên, số áo và hình đơn giản, không in được ảnh chụp." },
}

export function methodWords(setup: PrintSetup, lightClothOnly: boolean): { name: string; how: string; limits: string[] } {
  const { name, how } = METHOD_WORDS[setup.method]
  return {
    name,
    how,
    limits: [
      ...(setup.max_colors === null ? [] : [`Một hình dùng nhiều nhất ${setup.max_colors} màu.`]),
      ...(setup.min_line_mm > 0 ? [`Nét mảnh hơn ${formatCm(setup.min_line_mm)} mm dễ bị đứt. Trang thiết kế sẽ nhắc bạn.`] : []),
      ...(lightClothOnly ? ["Chỉ hiện rõ trên vải sáng màu."] : []),
    ],
  }
}
