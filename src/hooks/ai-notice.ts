import type { MouseEvent } from "react"
import { toast } from "sonner"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { WIDE } from "./useEditorCamera"
import { selectObject } from "./useSelection"

/** From the notice, which outlives the panel, the preview and the page it came from */
export function openPanel(click: Pick<MouseEvent, "preventDefault">): void {
  const { editor, saving } = useEditorUi.getState()
  // Hints have ids of their own: the notice that was clicked is about to go, and would take one with the same id along
  if (!editor) {
    toast("Ảnh vẫn còn đó. Mở lại trang thiết kế rồi bấm Vẽ AI.", { id: "ai-pictures-where" })
    return
  }
  if (saving || editor.busy || useDesignStore.getState().exporting) {
    // Changes made from here on would be missing from what is being saved. The notice stays for another try
    click.preventDefault()
    toast("Thiết kế đang được xử lý. Đợi vài giây rồi bấm lại.", { id: "ai-pictures-wait" })
    return
  }
  if (editor.hidden) editor.show()
  // On a phone the controls of what is selected would lie over the panel
  if (window.innerWidth < WIDE) selectObject(null)
  useEditorUi.setState({ panel: "ai" })
}

/** Drawing takes a while, and the customer may have gone on working on the shirt */
export async function tell(work: Promise<boolean>): Promise<void> {
  const found = await work
  const { phase, message } = useAiPictures.getState()
  const { panel, editor } = useEditorUi.getState()
  if (phase === "idle" || (panel === "ai" && editor && !editor.hidden)) return
  toast(found ? "Ảnh vẽ xong rồi" : (message ?? "Chưa tạo được ảnh"), {
    id: "ai-pictures",
    duration: 15_000,
    action: { label: "Xem", onClick: openPanel },
  })
}

/** While Cloudflare waits for a tick that the preview hides. Returns how to take the notice away */
export function askToTick(): () => void {
  toast("Cần bạn tick một ô xác nhận thì mới vẽ được", {
    id: "ai-pictures-tick",
    duration: Infinity,
    action: { label: "Tới ô đó", onClick: openPanel },
  })
  return () => void toast.dismiss("ai-pictures-tick")
}
