"use client"

import { repair } from "@/hooks/useSelection"
import { firstProblem, surfaceOf } from "@/lib/design/problems"
import type { GarmentContext } from "@/lib/print/garment"
import { PRINT_BROKEN_MESSAGE } from "@/lib/print/garment-words"
import { useDesignStore } from "@/lib/store/design.store"
import { useEditorUi } from "@/lib/store/editor-ui.store"
import { t } from "@/lib/texts"

/** One warning at a time, with a button that puts it right */
export default function EditorNote({ garment }: { garment: GarmentContext }) {
  const layout = useDesignStore((s) => s.layout)
  const objects = useDesignStore((s) => s.objects)
  const moving = useDesignStore((s) => s.moving)
  const problem = moving ? null : firstProblem(objects, garment.color, layout ? surfaceOf(garment, layout) : undefined)
  const sheetHeight = useEditorUi((s) => s.sheetHeight)
  const text = problem?.message ?? (garment.printBroken ? PRINT_BROKEN_MESSAGE : garment.configError ? t("note.defaultSizes") : null)
  return (
    <div
      role="status"
      className="pointer-events-none absolute inset-x-3 z-20 flex justify-center max-lg:bottom-(--above) lg:top-3"
      style={{ "--above": `${Math.max(sheetHeight, 128) + 8}px` } as React.CSSProperties}
    >
      {text && (
        <p key={text} className="animate-in fade-in slide-in-from-bottom-2 pointer-events-auto flex min-h-11 items-center gap-3 bg-sun pl-4 last:*:pr-4 text-sm font-semibold inked">
          <span className="min-w-0 py-1.5 wrap-anywhere">{text}</span>
          {problem?.repair && (
            <button type="button" onClick={() => repair(problem)} className="min-h-11 shrink-0 bg-ink px-3 text-white max-lg:max-w-2/5">
              {problem.repair}
            </button>
          )}
        </p>
      )}
    </div>
  )
}
