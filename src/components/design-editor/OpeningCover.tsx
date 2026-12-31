import Link from "next/link"

interface Props {
  failed: boolean
  onRetry: () => void
}

/**
 * Over the editor until the design from the cart is on the canvas. Saved before that, the line would lose
 * its old design and could take on another colour.
 */
export default function OpeningCover({ failed, onRetry }: Props) {
  return (
    <div role="status" className="fixed inset-0 z-50 grid place-items-center bg-stage/85 px-6 text-center">
      {failed ? (
        <div className="grid max-w-sm justify-items-center gap-4">
          <p className="text-xl font-semibold">Không mở được thiết kế đã lưu</p>
          <p className="text-ink-2">Thiết kế trong giỏ hàng vẫn còn nguyên. Hãy kiểm tra mạng rồi thử lại.</p>
          <button type="button" onClick={onRetry} className="h-12 bg-ink px-8 font-semibold text-white">
            Thử lại
          </button>
          <Link href="/cart" className="underline underline-offset-4">Về giỏ hàng</Link>
        </div>
      ) : (
        <p className="text-xl font-semibold">Đang mở thiết kế trong giỏ hàng…</p>
      )}
    </div>
  )
}
