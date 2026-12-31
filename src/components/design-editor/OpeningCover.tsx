import type { ReactNode } from "react"
import Link from "next/link"
import type { Failure } from "@/hooks/useLoadSavedDesign"
import type { DraftPhase } from "@/hooks/useRestoreDraft"

/** Over the editor until a saved design is on the canvas. Anything drawn or saved before that would be mixed up with it */
function Cover({ title, advice, onRetry, children }: { title: string; advice?: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-stage/85 px-6 text-center">
      <div className="grid max-w-sm justify-items-center gap-4">
        <div role="status">
          <p className="text-xl font-semibold">{title}</p>
          {advice && <p className="mt-3 text-ink-2">{advice}</p>}
        </div>
        {onRetry && (
          <button type="button" autoFocus onClick={onRetry} className="h-12 bg-ink px-8 font-semibold text-white">
            Thử lại
          </button>
        )}
        {children}
      </div>
    </div>
  )
}

const LINE_TEXT: Record<Failure, { title: string; advice: string }> = {
  gone: { title: "Thiết kế này không còn trong giỏ hàng", advice: "Sản phẩm đã được xoá khỏi giỏ, nên không sửa được nữa." },
  unreachable: {
    title: "Không mở được thiết kế đã lưu",
    advice: "Hãy kiểm tra mạng rồi thử lại. Nếu bạn đã đặt đơn này thì không sửa được nữa.",
  },
}

export function LineCover({ failed, onRetry }: { failed: Failure | null; onRetry: () => void }) {
  const text = failed ? LINE_TEXT[failed] : { title: "Đang mở thiết kế trong giỏ hàng…" }
  return (
    <Cover {...text} onRetry={failed === "unreachable" ? onRetry : undefined}>
      <Link href="/cart" className="underline underline-offset-4">Về giỏ hàng</Link>
    </Cover>
  )
}

export function DraftCover({ phase, onRetry, onSkip }: { phase: DraftPhase; onRetry: () => void; onSkip: () => void }) {
  const failed = phase === "failed"
  return (
    <Cover
      title={failed ? "Chưa mở được thiết kế bạn đã lưu" : "Đang mở thiết kế bạn đã lưu…"}
      advice={failed ? "Bản đã lưu vẫn còn. Hãy kiểm tra mạng rồi thử lại, hoặc vẽ một thiết kế mới." : undefined}
      onRetry={failed ? onRetry : undefined}
    >
      {phase !== "drawing" && (
        <button type="button" onClick={onSkip} className="underline underline-offset-4">Vẽ mới</button>
      )}
    </Cover>
  )
}
