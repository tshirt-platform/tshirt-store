import type { MouseEvent } from "react"
import { toast } from "sonner"
import { useAiPictures } from "@/lib/store/ai-pictures.store"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { t } from "@/lib/texts"
import { WIDE } from "./useEditorCamera"
import { selectObject } from "./useSelection"

/** From the notice, which outlives the panel, the preview and the page it came from */
export function openPanel(click: Pick<MouseEvent, "preventDefault">): void {
  const { editor, saving } = useEditorUi.getState()
  // Hints have ids of their own: the notice that was clicked is about to go, and would take one with the same id along
  if (!editor) {
    toast(t("ai.elsewhere", { tool: t("tool.ai") }), { id: "ai-pictures-where" })
    return
  }
  if (saving || editor.busy || useDesignStore.getState().exporting) {
    // Changes made from here on would be missing from what is being saved. The notice stays for another try
    click.preventDefault()
    toast(t("ai.wait"), { id: "ai-pictures-wait" })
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
  toast(found ? t("ai.ready") : (message ?? t("ai.noPicture")), {
    id: "ai-pictures",
    duration: 15_000,
    action: { label: t("ai.show"), onClick: openPanel },
  })
}

/** While Cloudflare waits for a tick that the preview hides. Returns how to take the notice away */
export function askToTick(): () => void {
  toast(t("ai.tickNeeded"), {
    id: "ai-pictures-tick",
    duration: Infinity,
    action: { label: t("ai.toTick"), onClick: openPanel },
  })
  return () => void toast.dismiss("ai-pictures-tick")
}
