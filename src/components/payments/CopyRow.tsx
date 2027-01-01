"use client"

import { Copy } from "lucide-react"
import { toast } from "sonner"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"

interface Props {
  label: string
  value: string
  /** What goes to the clipboard when it is not what is shown, such as an amount without dots */
  copy?: string
  strong?: boolean
}

/** One thing to type into the banking app, copied with a touch */
export function CopyRow({ label, value, copy = value, strong }: Props) {
  const what = label.toLowerCase()
  async function run() {
    try {
      await navigator.clipboard.writeText(copy)
      toast.success(t("transfer.copied", { what }))
    } catch {
      toast.error(t("transfer.notCopied"))
    }
  }

  return (
    <div className="flex items-center justify-between gap-3 border-t border-line py-2.5 first:border-t-0">
      <div className="min-w-0">
        <dt className="text-muted-foreground text-sm">{label}</dt>
        <dd className={cn("font-semibold break-words tabular-nums select-text", strong && "text-xl")}>{value}</dd>
      </div>
      <button
        type="button"
        onClick={run}
        aria-label={t("transfer.copy.read", { what })}
        className="flex h-11 shrink-0 items-center gap-1.5 border-[2.5px] border-line bg-white px-3 text-sm font-semibold hover:border-ink hover:bg-sun"
      >
        <Copy className="size-4" aria-hidden /> {t("transfer.copy")}
      </button>
    </div>
  )
}
