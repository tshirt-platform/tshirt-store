"use client"

import { ArrowDown, ArrowUp, Eye, EyeOff, Lock, LockOpen, Trash2 } from "lucide-react"
import { editObject, removeObject, selectObject, stackObject } from "@/hooks/useSelection"
import type { ObjectInfo } from "@/lib/canvas/objects"
import { useDesignStore } from "@/lib/store/design.store"
import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { DrawnImage } from "./DrawnImage"

const ACTION = "grid h-10 flex-1 place-items-center hover:bg-sun disabled:opacity-25 disabled:hover:bg-transparent"

function Row({ layer, top, bottom, selected }: { layer: ObjectInfo; top: boolean; bottom: boolean; selected: boolean }) {
  const { id, label, hidden, locked } = layer
  return (
    <li className={cn("border-t border-line first:border-t-0", selected && "bg-muted")}>
      <button
        type="button"
        aria-pressed={selected}
        disabled={hidden || locked}
        onClick={() => selectObject(id)}
        className={cn("flex h-12 w-full items-center gap-3 px-1.5 text-left font-semibold", hidden && "opacity-45")}
      >
        <span className="grid size-9 shrink-0 place-items-center overflow-hidden bg-stage" aria-hidden>
          {layer.src && layer.drawn ? (
            <DrawnImage src={layer.src} className="size-8" />
          ) : layer.src ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={layer.src} alt="" className="size-8 object-contain" />
          ) : (
            <span style={{ fontFamily: `"${layer.text?.family}"` }}>{t("layers.textSample")}</span>
          )}
        </span>
        <span className="truncate">{label}</span>
      </button>
      <div className="flex">
        <button type="button" className={ACTION} disabled={top} aria-label={t("layers.up", { name: label })} onClick={() => stackObject(id, 1)}>
          <ArrowUp className="size-4.5" aria-hidden />
        </button>
        <button type="button" className={ACTION} disabled={bottom} aria-label={t("layers.down", { name: label })} onClick={() => stackObject(id, -1)}>
          <ArrowDown className="size-4.5" aria-hidden />
        </button>
        <button type="button" className={ACTION} aria-label={hidden ? t("layers.show", { name: label }) : t("layers.hide", { name: label })} onClick={() => editObject(id, (o) => o.set({ visible: hidden }))}>
          {hidden ? <EyeOff className="size-4.5" aria-hidden /> : <Eye className="size-4.5" aria-hidden />}
        </button>
        <button
          type="button"
          className={ACTION}
          aria-label={locked ? t("layers.unlock", { name: label }) : t("layers.lock", { name: label })}
          onClick={() => {
            if (selected) selectObject(null)
            editObject(id, (o) => o.set({ selectable: locked, evented: locked }))
          }}
        >
          {locked ? <Lock className="size-4.5" aria-hidden /> : <LockOpen className="size-4.5" aria-hidden />}
        </button>
        <button type="button" className={cn(ACTION, "text-destructive")} aria-label={t("layers.delete", { name: label })} onClick={() => removeObject(id)}>
          <Trash2 className="size-4.5" aria-hidden />
        </button>
      </div>
    </li>
  )
}

/** Everything on this side of the shirt, topmost first */
export default function LayerList() {
  const objects = useDesignStore((s) => s.objects)
  const selectedId = useDesignStore((s) => s.selectedId)
  if (objects.length === 0) return <p className="px-1 pb-2 text-ink-2">{t("layers.empty")}</p>
  return (
    <ul>
      {objects.toReversed().map((layer, i) => (
        <Row key={layer.id} layer={layer} top={i === 0} bottom={i === objects.length - 1} selected={layer.id === selectedId} />
      ))}
    </ul>
  )
}
