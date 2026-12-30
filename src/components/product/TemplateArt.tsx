import type { GarmentColor } from "@tshirt-platform/shared"
import { DESIGN_FONTS } from "@/lib/canvas/fonts"
import type { DesignTemplate } from "@/lib/canvas/templates"
import { inkOn, isLowContrast } from "@/lib/print/contrast"

/** Widths of these letters differ, so text is fitted by an average that errs on the small side */
const LETTER_WIDTH: Record<string, number> = { "Áp phích": 0.47, Cao: 0.5, Khuôn: 0.62, "Bảng hiệu": 0.45, Gọn: 0.66, Khối: 0.82 }

/** A template drawn with plain HTML. Its parent is a container as wide as the print area */
export function TemplateArt({ template, fabric }: { template: DesignTemplate; fabric: GarmentColor }) {
  if (template.kind === "picture") {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={template.thumb} alt="" loading="lazy" className="mx-auto aspect-square w-[72%] object-contain" />
    )
  }
  return (
    <div className="flex flex-col items-center gap-[2cqw] pt-[2cqw]">
      {template.lines.map((line) => {
        const font = DESIGN_FONTS.find((f) => f.label === line.font)
        const longest = Math.max(...line.text.split("\n").map((l) => l.length))
        return (
          <span
            key={line.text}
            className="block whitespace-pre text-center leading-[1.05]"
            style={{
              fontFamily: `"${font?.family}"`,
              fontWeight: font?.weight,
              color: line.color === "ink" || isLowContrast(line.color, fabric.hex) ? inkOn(fabric).hex : line.color,
              fontSize: `${Math.min(60, line.width / 8 / longest / (LETTER_WIDTH[line.font] ?? 0.6)).toFixed(1)}cqw`,
              rotate: `${line.angle ?? 0}deg`,
            }}
          >
            {line.text}
          </span>
        )
      })}
    </div>
  )
}
