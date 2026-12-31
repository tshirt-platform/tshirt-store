import { Suspense } from "react"
import Link from "next/link"
import { PRINT_METHODS } from "@tshirt-platform/shared"
import { SIDE_LABEL } from "@/lib/design/preview-views"
import { sidesOf, type GarmentContext } from "@/lib/print/garment"
import { methodWords } from "@/lib/print/method-words"
import { payWords } from "@/lib/payments/words"
import { PayFact } from "./PayFact"
import { printSizeText } from "./PrintFrame"
import { Section } from "./Section"

const TEXT = "max-w-[60ch] text-[17px] leading-relaxed"

/** Only what the shop wrote. A product it says nothing about has no such section */
export function ClothFacts({ material, care }: { material: string[]; care: string[] }) {
  if (material.length + care.length === 0) return null
  return (
    <Section id="chat-lieu" title={material.length === 0 ? "Bảo quản" : care.length === 0 ? "Chất liệu" : "Chất liệu, bảo quản"}>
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
    <Section id="cach-in" title="Hình in" className="bg-sun">
      <dl className="mb-8 flex flex-wrap gap-4">
        {sidesOf(garment).map((side) => (
          <div key={side} className="inked bg-white px-5 py-3.5">
            <dt className="text-[15px]">{SIDE_LABEL[side]}, to nhất</dt>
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

/** What holds for every order today. Fees are the checkout's to say */
export function OrderFacts() {
  return (
    <Section id="giao-hang" title="Giao hàng, trả tiền">
      <dl className="grid gap-6">
        {[
          ["Giao hàng", "Bạn chọn cách giao ở bước thanh toán. Phí của từng cách ghi ngay ở đó, trước khi bấm đặt."],
          ["Trả tiền", <Suspense key="pay" fallback={payWords([])}><PayFact /></Suspense>],
          ["Thời gian", "Cửa hàng đang chuẩn bị mở bán, giá trên trang là dự kiến. Ngày giao sẽ công bố khi mở bán."],
        ].map(([name, text]) => (
          <div key={String(name)} className="gap-6 sm:grid sm:grid-cols-[8rem_1fr]">
            <dt className="text-lg font-semibold">{name}</dt>
            <dd className={TEXT}>{text}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-6">
        <Link href="/orders" className="font-semibold underline underline-offset-4">Tra cứu đơn đã đặt</Link>
      </p>
    </Section>
  )
}
