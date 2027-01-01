import { cn } from "@/lib/utils"

/** An AI picture: no "save image" on a right click or a long press. A screenshot cannot be prevented */
export function DrawnImage({ src, className }: { src: string; className?: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      draggable={false}
      onContextMenu={(e) => e.preventDefault()}
      className={cn("select-none object-contain [-webkit-touch-callout:none]", className)}
    />
  )
}
