"use client"

import { useState, type FormEvent } from "react"
import { Loader2, Tag, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useCartStore } from "@/lib/cart/cart.store"
import { typedCode } from "@/lib/cart/totals"
import { friendlyError } from "@/lib/errors"
import { t } from "@/lib/texts"

interface Props {
  disabled?: boolean
  /** The email in the checkout form, for codes that are counted per customer */
  email?: string | null
  /** Before a way of delivery is chosen, a code for its price has nothing to take off yet */
  beforeDelivery?: boolean
}

/** Where a customer enters a discount code, or takes it off again */
export function CodeField({ disabled, email, beforeDelivery }: Props) {
  const cart = useCartStore((s) => s.cart)
  const dropped = useCartStore((s) => s.droppedCode)
  const [typed, setTyped] = useState("")
  const [working, setWorking] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const code = typedCode(cart)
  const counts = (cart?.items ?? []).some((line) => line.adjustments?.some((a) => a.code === code))

  async function run(task: () => Promise<void>, fallback: string) {
    setWorking(true)
    setError(null)
    try {
      await task()
      setTyped("")
    } catch (e) {
      setError(friendlyError(e, fallback))
    } finally {
      setWorking(false)
    }
  }

  function submit(e: FormEvent) {
    e.preventDefault()
    const wanted = typed.trim()
    if (!wanted) return setError(t("discount.error.typeCode"))
    void run(() => useCartStore.getState().applyCode(wanted, email), t("discount.error.failed"))
  }

  const message = error ?? (dropped && !code ? t("discount.dropped", { code: dropped }) : null)
  return (
    <div className="mt-4 border-t border-line pt-4 text-sm">
      {code ? (
        <div className="flex items-center gap-2">
          <Tag className="size-4 shrink-0" aria-hidden />
          <p className="min-w-0 flex-1">
            <span className="block font-semibold wrap-anywhere">{code}</span>
            {beforeDelivery && !counts && <span className="text-muted-foreground block">{t("discount.atShipping")}</span>}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={t("discount.remove", { code })}
            disabled={working || disabled}
            onClick={() => void run(() => useCartStore.getState().removeCode(), t("discount.error.notRemoved"))}
          >
            {working ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <X className="size-4" aria-hidden />}
          </Button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate>
          <label htmlFor="discount-code" className="mb-1.5 block font-semibold">{t("discount.label")}</label>
          <div className="flex gap-2">
            <Input
              id="discount-code"
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value)
                setError(null)
              }}
              placeholder={t("discount.placeholder")}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={64}
              disabled={disabled}
              aria-invalid={error ? true : undefined}
              aria-describedby={message ? "discount-code-message" : undefined}
              className="min-w-0 flex-1 uppercase placeholder:normal-case"
            />
            <Button type="submit" variant="outline" disabled={working || disabled} className="h-auto min-h-11 shrink-0">
              {working ? <Loader2 className="size-4 animate-spin" aria-label={t("discount.apply")} /> : t("discount.apply")}
            </Button>
          </div>
        </form>
      )}
      {message && <p id="discount-code-message" role="alert" className="mt-2 text-destructive">{message}</p>}
    </div>
  )
}
