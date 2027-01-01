"use client"

import { t } from "@/lib/texts"

/** While the editor is on its way. A client component: shown by itself it has no server page that waits for the shop's words */
export const EditorOpening = () => (
  <p role="status" className="grid h-dvh place-items-center bg-stage px-6 text-center font-semibold">{t("editor.opening")}</p>
)
