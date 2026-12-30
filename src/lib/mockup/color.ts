const LUMA = [0.22, 0.71, 0.07]

/** "#rrggbb" as linear light, 0..1 */
export function toLinearRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.replace("#", ""), 16)
  const linear = (byte: number) => {
    const v = byte / 255
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }
  return [linear((n >> 16) & 255), linear((n >> 8) & 255), linear(n & 255)]
}

export const luminance = (rgb: readonly number[]) => rgb.reduce((sum, v, i) => sum + v * LUMA[i], 0)

export function mixHex(from: string, to: string, t: number): string {
  const channel = (hex: string, i: number) => Number.parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16)
  const mixed = [0, 1, 2].map((i) => Math.round(channel(from, i) * (1 - t) + channel(to, i) * t))
  return `#${mixed.map((v) => v.toString(16).padStart(2, "0")).join("")}`
}
