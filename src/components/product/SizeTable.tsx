"use client"

import type { SizeChartRow } from "@tshirt-platform/shared"
import { cn } from "@/lib/utils"

interface Props {
  /** A bag: it has a width and a height, no shoulders or chest */
  panel: boolean
  rows: SizeChartRow[]
  selected: string | null
  available: (size: string) => boolean
  onPick: (size: string) => void
}

/** The size chart is the size picker: measurements and choice in one place */
export function SizeTable({ panel, rows, selected, available, onPick }: Props) {
  return (
    <>
      <table className="inked w-full bg-white text-center tabular-nums">
        <thead>
          <tr className="border-b border-line text-[13px] text-ink-2 *:py-2 *:font-normal">
            <th scope="col">Size</th>
            {(panel ? ["Ngang", "Cao"] : ["Vai", "Ngực", "Dài"]).map((name) => <th key={name} scope="col">{name}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map(({ size, shoulder, chest, length }) => {
            const active = size === selected
            const sold = available(size)
            return (
              <tr
                key={size}
                onClick={() => sold && onPick(size)}
                className={cn("border-b border-line last:border-b-0", active ? "bg-ink text-white" : sold ? "cursor-pointer hover:bg-sun" : "text-ink-2/50 line-through")}
              >
                <td className="p-0">
                  <button type="button" aria-pressed={active} disabled={!sold} aria-label={`Size ${size}`} className="h-11 w-full lg:h-9 font-semibold outline-offset-[-4px]">
                    {size}
                  </button>
                </td>
                {!panel && <td>{shoulder}</td>}
                <td>{panel ? chest / 2 : chest}</td>
                <td>{length}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <p className="mt-2 text-sm text-ink-2">{panel ? "Số đo khi trải phẳng, tính bằng cm." : "Số đo thân áo, tính bằng cm. Ngực là số đo cả vòng."}</p>
    </>
  )
}
