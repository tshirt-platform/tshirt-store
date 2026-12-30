"use client"

import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useSaveDraft } from "@/hooks/useDesignDraft"

interface Props {
  onContinue: () => void
}

/** The two ways out of editing (save it, or go on to the preview) */
export default function EditorActions({ onContinue }: Props) {
  const { saving, save } = useSaveDraft()

  return (
    <div className="flex items-center gap-2">
      <Button variant="outline" size="sm" onClick={save} disabled={saving} className="h-8 px-4 text-xs">
        {saving ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : null}
        Lưu thiết kế
      </Button>
      <Button size="sm" onClick={onContinue} className="h-8 px-4 text-xs">
        Tiếp tục
      </Button>
    </div>
  )
}
