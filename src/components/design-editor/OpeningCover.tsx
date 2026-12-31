import Link from "next/link"
import type { Failure } from "@/hooks/useLoadSavedDesign"

interface Props {
  failed: Failure | null
  onRetry: () => void
}

const TEXT: Record<Failure, { title: string; advice: string }> = {
  gone: { title: "Thiết kế này không còn trong giỏ hàng", advice: "Sản phẩm đã được xoá khỏi giỏ, nên không sửa được nữa." },
  unreachable: {
    title: "Không mở được thiết kế đã lưu",
    advice: "Hãy kiểm tra mạng rồi thử lại. Nếu bạn đã đặt đơn này thì không sửa được nữa.",
  },
}

/**
 * Over the editor until the design from the cart is on the canvas. Saved before that, the line would lose
 * its old design and could take on another colour.
 */
export default function OpeningCover({ failed, onRetry }: Props) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-stage/85 px-6 text-center">
      <div className="grid max-w-sm justify-items-center gap-4">
        <div role="status">
          <p className="text-xl font-semibold">{failed ? TEXT[failed].title : "Đang mở thiết kế trong giỏ hàng…"}</p>
          {failed && <p className="mt-3 text-ink-2">{TEXT[failed].advice}</p>}
        </div>
        {failed === "unreachable" && (
          <button type="button" autoFocus onClick={onRetry} className="h-12 bg-ink px-8 font-semibold text-white">
            Thử lại
          </button>
        )}
        <Link href="/cart" className="underline underline-offset-4">Về giỏ hàng</Link>
      </div>
    </div>
  )
}
