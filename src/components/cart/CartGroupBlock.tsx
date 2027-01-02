"use client"

import { useState } from "react"
import Link from "next/link"
import { Pencil, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatVND } from "@/lib/format"
import type { CartGroup } from "@/lib/cart/groups"
import { cartSubtotal, editDesignHref, itemCount, lostSides, previewOf, readDesign, type CartLine } from "@/lib/cart/line-item"
import { editFamilyHref } from "@/lib/product/hrefs"
import { t } from "@/lib/texts"
import { DesignLightbox } from "./DesignLightbox"
import { GroupRow } from "./GroupRow"
import { LostSides } from "./LostSides"
import { RemoveGroup } from "./RemoveGroup"

/** A long group is folded to so many lines */
const SHOWN = 6

interface Props {
  group: CartGroup
  /** A line of the cart, or the id of a group */
  busyId: string | null
  onQuantity: (lineId: string, quantity: number) => void
  onRemove: (lineId: string) => void
  onRemoveGroup: () => void
}

function titleOf({ kind, label, lines }: CartGroup): string {
  if (label) return label
  const product = lines[0].title
  if (kind === "pictures") return t("group.cart.pictures")
  return kind === "names" ? t("group.cart.names", { product }) : t("group.cart.sizes", { product })
}

/** Pieces that were ordered as one: many sizes of a design, a family, a team */
export function CartGroupBlock({ group, busyId, onQuantity, onRemove, onRemoveGroup }: Props) {
  const [all, setAll] = useState(false)
  const [asking, setAsking] = useState(false)
  const [one, setOne] = useState<CartLine | null>(null)
  const [zoomed, setZoomed] = useState<CartLine | null>(null)
  const { lines } = group
  const busy = busyId === group.id || lines.some((l) => l.id === busyId)
  const familyOf = group.kind === "pictures" ? lines[0].product_id : null
  const editHref = familyOf ? editFamilyHref(familyOf, group.id) : group.kind !== "pictures" ? editDesignHref(lines[0]) : null
  const shown = all || lines.length <= SHOWN + 1 ? lines : lines.slice(0, SHOWN)
  /** Before all of it is taken out, or one line */
  const ask = (line: CartLine | null) => {
    setOne(line)
    setAsking(true)
  }
  const design = zoomed && readDesign(zoomed)

  return (
    <li className="inked bg-white p-4" aria-busy={busy}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="display text-3xl wrap-anywhere">{titleOf(group)}</h3>
          <p className="text-muted-foreground text-sm">{t("group.cart.count", { count: itemCount(lines) })}</p>
        </div>
        <Button variant="ghost" size="icon" onClick={() => ask(null)} disabled={busy} aria-label={t("group.cart.remove")}>
          <Trash2 className="size-4" />
        </Button>
      </div>

      <ul className="mt-3 divide-y divide-line border-y border-line">
        {shown.map((line, i) => (
          <GroupRow
            key={line.id}
            line={line}
            // One design in many sizes has one picture
            picture={group.kind !== "sizes" || i === 0}
            busy={busyId === line.id || busyId === group.id}
            onZoom={() => setZoomed(line)}
            onQuantity={(q) => onQuantity(line.id, q)}
            onRemove={(loses) => (lines.length === 1 ? ask(null) : loses ? ask(line) : onRemove(line.id))}
          />
        ))}
      </ul>
      {shown.length < lines.length || all ? (
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="mt-1 h-11 font-semibold underline underline-offset-4">
          {all ? t("group.cart.fold") : t("group.cart.all", { count: lines.length })}
        </button>
      ) : null}

      <LostSides line={lines.find((l) => lostSides(l).length > 0) ?? lines[0]} />
      <div className="mt-2 flex items-center justify-between gap-3">
        {editHref ? (
          <Link href={editHref} className="text-muted-foreground hover:text-foreground inline-flex h-11 items-center gap-2 font-semibold underline underline-offset-4">
            <Pencil className="size-4" aria-hidden /> {group.kind === "sizes" ? t("cart.line.edit") : t("group.cart.edit")}
          </Link>
        ) : <span />}
        <strong>{formatVND(cartSubtotal(lines))}</strong>
      </div>

      <RemoveGroup open={asking} single={one !== null} count={one?.quantity ?? itemCount(lines)} onAnswer={(go) => {
        setAsking(false)
        if (!go) return
        if (one) onRemove(one.id)
        else onRemoveGroup()
      }} />
      {zoomed && design && (
        <DesignLightbox title={zoomed.title} images={design.designs.map((d) => ({ side: d.side, url: previewOf(d) }))} open onOpenChange={() => setZoomed(null)} />
      )}
    </li>
  )
}
