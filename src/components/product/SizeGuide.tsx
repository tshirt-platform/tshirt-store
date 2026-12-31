import { isFlatPanel, toGarmentMeasurements } from "@tshirt-platform/shared"
import { formatCm } from "@/lib/design/problems"
import { formatVND } from "@/lib/format"
import { sizeProblem, sizesOf, withSize, type GarmentContext } from "@/lib/print/garment"
import { nounOf } from "@/lib/print/garment-words"
import { priceOf } from "@/lib/product/choice"
import { normalize } from "@/lib/product/variants"
import { cn } from "@/lib/utils"
import { MeasurePicture } from "./MeasurePicture"
import { Section } from "./Section"

const HOW = {
  shirt: [
    ["Vai", "từ đường may vai bên này sang vai bên kia"],
    ["Ngang ngực", "từ nách bên này sang nách bên kia"],
    ["Dài", "từ chỗ cao nhất của vai, sát cổ, xuống hết lai"],
  ],
  panel: [
    ["Ngang", "từ mép bên này sang mép bên kia"],
    ["Cao", "từ mép trên xuống đáy"],
  ],
} as const

const Letter = ({ i }: { i: number }) => (
  <span aria-hidden className="inline-grid size-6 shrink-0 place-items-center rounded-full border-2 border-ink bg-sun text-sm leading-none font-semibold text-ink">{"ABC"[i]}</span>
)

/** The shop's own measurements, and how to hold them against a shirt at home */
export function SizeGuide({ garment }: { garment: GarmentContext }) {
  const noun = nounOf(garment.shirtType)
  const { size_chart } = garment.config
  // A chart nobody filled in would only be a guess
  if (garment.usesDefaultConfig) {
    return (
      <Section id="so-do" title="Số đo">
        <p className="text-[17px]">Cửa hàng chưa đăng số đo của {noun === "sản phẩm" ? noun : `${noun} này`}. Có số đo là bảng sẽ hiện ở đây.</p>
      </Section>
    )
  }
  const panel = isFlatPanel(garment.shirtType)
  const how = panel ? HOW.panel : HOW.shirt
  const offered = sizesOf(garment).map(normalize)
  const rows = size_chart.filter((r) => offered.includes(normalize(r.size)))
  const priceIn = (size: string) => (sizeProblem(garment, size) === null ? (priceOf(withSize(garment, size))?.amount ?? null) : null)
  const prices = rows.map((r) => priceIn(r.size))
  const priced = new Set(prices.filter((p) => p !== null)).size > 1
  const fits = rows.some((r) => r.fit)

  return (
    <Section id="so-do" title="Số đo">
      <div className="grid gap-8 xl:grid-cols-[1fr_19rem] xl:gap-12">
        <div className="min-w-0">
          <div className="inked overflow-x-auto bg-white">
            <table className="w-full text-center tabular-nums">
              <caption className="sr-only">Số đo từng size, tính bằng cm, đo khi trải phẳng</caption>
              <thead>
                <tr className="border-b-[2.5px] border-ink text-[15px] *:px-1 *:py-2.5 *:font-semibold sm:*:px-2 max-sm:text-sm">
                  <th scope="col">Size</th>
                  {how.map(([name], i) => (
                    <th key={name} scope="col"><span className="inline-flex items-center gap-1.5 max-sm:flex-col max-sm:gap-0.5"><Letter i={i} /> {name}</span></th>
                  ))}
                  {fits && <th scope="col">Người mặc</th>}
                  {priced && <th scope="col">Giá</th>}
                </tr>
              </thead>
              <tbody>
                {rows.map((r, i) => {
                  const active = r.size === garment.size && rows.length > 1
                  const problem = sizeProblem(garment, r.size)
                  return (
                    <tr key={r.size} className={cn("border-b border-line *:px-1 *:py-3 sm:*:px-2 max-sm:text-[15px] last:border-b-0", active && "bg-ink text-white")}>
                      <th scope="row" className="font-semibold">{r.size}{active && <span className="sr-only"> (đang chọn)</span>}</th>
                      {!panel && <td>{formatCm(r.shoulder)}</td>}
                      <td>{formatCm(r.chest / 2)}</td>
                      <td>{formatCm(r.length)}</td>
                      {fits && <td className="whitespace-nowrap">{r.fit?.replace(/(\d)\s*-\s*(\d)/, "$1–$2").replace(/(\d)kg/, "$1 kg")}</td>}
                      {priced && <td className="whitespace-nowrap">{prices[i] === null ? problem : formatVND(prices[i])}</td>}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-[15px] text-ink-2">Tính bằng cm, đo khi trải phẳng.</p>
        </div>
        <div className="grid items-center gap-x-8 gap-y-4 sm:max-xl:grid-cols-[15rem_1fr]">
          <MeasurePicture garment={toGarmentMeasurements(garment.config)} className="max-sm:mx-auto max-sm:max-w-72" />
          <div>
            <h3 className="font-semibold">{panel ? "Đo ở đâu" : "Lấy một cái áo bạn mặc vừa, trải phẳng rồi đo"}</h3>
            <ul className="mt-3 grid gap-2.5">
              {how.map(([name, text], i) => (
                <li key={name} className="flex gap-2.5"><Letter i={i} /> <span><strong className="font-semibold">{name}</strong>: {text}.</span></li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </Section>
  )
}
