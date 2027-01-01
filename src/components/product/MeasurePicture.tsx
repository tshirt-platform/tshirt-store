import { isFlatPanel, type GarmentMeasurements } from "@tshirt-platform/shared"
import { garmentArt } from "@/lib/print/garment-art"
import { cn } from "@/lib/utils"
import { FlatGarment } from "./FlatGarment"

const CLOTH = "#e6dcc6"

interface Line {
  from: [number, number]
  to: [number, number]
  letter: string
  /** Where on the line its letter sits, 0 to 1 */
  at: number
}

/** Where to hold the tape, worked out from the same measurements the garment is drawn from */
function linesOn(garment: GarmentMeasurements): Line[] {
  const art = garmentArt(garment, "front")
  const { bodyWidthPx, centerX, hpsY } = art.calibration
  const least = (pick: (r: GarmentMeasurements["sizeChart"][number]) => number) => Math.min(...garment.sizeChart.map(pick))
  const hem = art.cloth.top + art.cloth.height
  const half = bodyWidthPx / 2
  if (isFlatPanel(garment.shirtType)) {
    const middle = hpsY + (hem - hpsY) * 0.62
    return [
      { from: [centerX - half, middle], to: [centerX + half, middle], letter: "A", at: 0.3 },
      { from: [centerX + half * 0.45, hpsY], to: [centerX + half * 0.45, hem], letter: "B", at: 0.3 },
    ]
  }
  const perCm = bodyWidthPx / (least((r) => r.chest) / 2)
  const shoulder = Math.max((least((r) => r.shoulder) / 2) * perCm, half * 0.6)
  const [shoulderY, chestY] = [hpsY + shoulder * 0.2, hpsY + (hem - hpsY) * 0.38]
  const neck = shoulder * 0.42
  return [
    { from: [centerX - shoulder, shoulderY], to: [centerX + shoulder, shoulderY], letter: "A", at: 0.5 },
    { from: [centerX - half, chestY], to: [centerX + half, chestY], letter: "B", at: 0.28 },
    { from: [centerX + neck, hpsY], to: [centerX + neck, hem], letter: "C", at: 0.7 },
  ]
}

export function MeasurePicture({ garment, className }: { garment: GarmentMeasurements; className?: string }) {
  const art = garmentArt(garment, "front")
  return (
    <div className={cn("relative w-full", className)} aria-hidden>
      <FlatGarment art={art} hex={CLOTH} />
      <svg viewBox={`0 0 ${art.width} ${art.height}`} className="absolute inset-0 size-full overflow-visible">
        {linesOn(garment).map(({ from, to, letter, at }) => {
          const [x, y] = [from[0] + (to[0] - from[0]) * at, from[1] + (to[1] - from[1]) * at]
          const upright = from[0] === to[0]
          const tick = (p: [number, number]) => (upright ? `M${p[0] - 28} ${p[1]}h56` : `M${p[0]} ${p[1] - 28}v56`)
          return (
            <g key={letter} stroke="var(--shade)" strokeWidth={11}>
              <path d={`M${from.join(" ")}L${to.join(" ")}${tick(from)}${tick(to)}`} fill="none" />
              <circle cx={x} cy={y} r={54} fill="var(--sun)" />
              <text x={x} y={y + 24} textAnchor="middle" fontSize={68} fontWeight={600} fill="var(--on-sun)" stroke="none">{letter}</text>
            </g>
          )
        })}
      </svg>
    </div>
  )
}
