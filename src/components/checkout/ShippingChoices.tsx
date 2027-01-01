import { t } from "@/lib/texts"
import { cn } from "@/lib/utils"
import { formatVND } from "@/lib/format"
import type { ShippingChoice } from "@/lib/checkout/shipping"

interface Props {
  choices: ShippingChoice[]
  value: string | null
  onChange: (id: string) => void
}

export function ShippingChoices({ choices, value, onChange }: Props) {
  return (
    <div role="radiogroup" aria-label={t("checkout.shipping.choices")} className="space-y-2">
      {choices.map((c) => (
        <label
          key={c.id}
          className={cn(
            "flex cursor-pointer items-start gap-3 border-[2.5px] border-line bg-white p-3 text-sm",
            value === c.id && "border-ink"
          )}
        >
          <input
            type="radio"
            name="shippingOption"
            value={c.id}
            checked={value === c.id}
            onChange={() => onChange(c.id)}
            className="mt-1"
          />
          <span className="flex-1">
            <span className="block font-semibold">{c.name}</span>
            {c.description && <span className="text-muted-foreground block text-sm">{c.description}</span>}
          </span>
          <span className="font-semibold">{formatVND(c.amount)}</span>
        </label>
      ))}
    </div>
  )
}
