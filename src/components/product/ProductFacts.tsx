import { Suspense, type ReactNode } from "react"
import Link from "next/link"
import { PRINT_METHODS } from "@tshirt-platform/shared"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { sidesOf, type GarmentContext } from "@/lib/print/garment"
import { methodWords } from "@/lib/print/method-words"
import { payWords } from "@/lib/payments/words"
import type { Site } from "@/lib/site/types"
import { t } from "@/lib/texts"
import { PayFact } from "./PayFact"
import { printSizeText } from "./PrintFrame"
import { Section } from "./Section"

const TEXT = "max-w-[60ch] text-[17px] leading-relaxed"

/** Only what the shop wrote. A product it says nothing about has no such section */
export function ClothFacts({ material, care }: { material: string[]; care: string[] }) {
  if (material.length + care.length === 0) return null
  return (
    <Section id="chat-lieu" title={material.length === 0 ? t("product.care") : care.length === 0 ? t("product.material") : t("product.materialAndCare")}>
      {material.map((line) => <p key={line} className={TEXT}>{line}</p>)}
      {care.length > 0 && (
        <ul className={`${TEXT} list-disc pl-5 [p+&]:mt-4`}>
          {care.map((line) => <li key={line}>{line}</li>)}
        </ul>
      )}
    </Section>
  )
}

/** How large, and in what way. Of a product without a print setup nothing is known, so nothing is said */
export function PrintFacts({ garment }: { garment: GarmentContext }) {
  if (garment.usesDefaultConfig) return null
  const { print } = garment.config
  const words = print && methodWords(print, PRINT_METHODS[print.method].lightClothOnly)
  return (
    <Section id="cach-in" title={t("product.print")} className="bg-sun">
      <dl className="mb-8 flex flex-wrap gap-4">
        {sidesOf(garment).map((side) => (
          <div key={side} className="inked bg-white px-5 py-3.5">
            <dt className="text-[15px]">{t("product.print.largest", { side: SIDE_LABEL[side] })}</dt>
            <dd className="display text-4xl whitespace-nowrap normal-case tabular-nums lg:text-5xl">{printSizeText(garment, side)}</dd>
          </div>
        ))}
      </dl>
      {words && (
        <>
          <h3 className="text-xl font-semibold">{words.name}</h3>
          <p className={`${TEXT} mt-2`}>{words.how}</p>
          {words.limits.length > 0 && (
            <ul className={`${TEXT} mt-3 list-disc pl-5`}>
              {words.limits.map((line) => <li key={line}>{line}</li>)}
            </ul>
          )}
        </>
      )}
    </Section>
  )
}

const timeText = ({ min, max }: { min: number; max: number }): string =>
  min === max ? t("product.time.exact", { days: max }) : t("product.time.range", { min, max })

/** What holds for every order. Fees are the checkout's to say, and a shop that promises no number of days has no line about it */
export function OrderFacts({ delivery }: { delivery: Site["delivery"] }) {
  const facts: { name: string; text: ReactNode }[] = [
    { name: t("product.delivery"), text: t("product.delivery.text") },
    { name: t("product.pay"), text: <Suspense fallback={payWords([])}><PayFact /></Suspense> },
    ...(delivery ? [{ name: t("product.time"), text: timeText(delivery) }] : []),
  ]
  return (
    <Section id="giao-hang" title={t("product.order")}>
      <dl className="grid gap-6">
        {facts.map(({ name, text }) => (
          <div key={name} className="gap-6 sm:grid sm:grid-cols-[8rem_1fr]">
            <dt className="text-lg font-semibold">{name}</dt>
            <dd className={TEXT}>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6">
        <Link href="/orders" className="font-semibold underline underline-offset-4">{t("product.track")}</Link>
      </p>
    </Section>
  )
}
