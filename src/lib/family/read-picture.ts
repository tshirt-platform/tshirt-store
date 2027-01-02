import { withSvgSize } from "@/lib/design/svg-size"
import { ShownError } from "@/lib/errors"
import { InternalError } from "@/lib/internal-error"
import { t } from "@/lib/texts"
import type { Box, FamilyPicture } from "./types"

const ACCEPTED = ["image/jpeg", "image/png", "image/svg+xml"]
export const ACCEPT = ACCEPTED.join(",")
const MAX_FILE_MB = 10
/** Fine enough to find the edge of the ink within half a millimetre */
const LOOK_AT = 1200
/** Fainter than this is no ink: the soft edge a background remover leaves */
const FAINT = 24
const WHITE = 244

type Pixels = Pick<ImageData, "data" | "width" | "height">

/** The box around everything that is not see-through; null for an empty picture */
export function inkBox({ data, width, height }: Pixels): Box | null {
  let [left, top, right, bottom] = [width, height, -1, -1]
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (data[(y * width + x) * 4 + 3] < FAINT) continue
      if (x < left) left = x
      if (x > right) right = x
      if (y < top) top = y
      bottom = y
    }
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 }
}

/** Whether the edge of the picture is white paper nearly all around */
export function hasWhiteSheet({ data, width, height }: Pixels): boolean {
  let [white, all] = [0, 0]
  const look = (x: number, y: number) => {
    const i = (y * width + x) * 4
    all += 1
    if (data[i + 3] > 250 && Math.min(data[i], data[i + 1], data[i + 2]) >= WHITE) white += 1
  }
  for (let x = 0; x < width; x++) [0, height - 1].forEach((y) => look(x, y))
  for (let y = 0; y < height; y++) [0, width - 1].forEach((x) => look(x, y))
  return white / all > 0.9
}

/** Reads a file for a group. Throws with words a customer can act on. `cut` is known for a picture from the cart */
export async function readPicture(file: Blob, name: string, cut?: Box): Promise<FamilyPicture> {
  if (!ACCEPTED.includes(file.type)) throw new ShownError(t("add.type"))
  if (!cut && file.size > MAX_FILE_MB * 1024 * 1024) throw new ShownError(t("add.large", { size: MAX_FILE_MB }))
  const blob = await withSvgSize(file)
  const url = URL.createObjectURL(blob)
  try {
    const img = new Image()
    img.src = url
    await img.decode()
    const { naturalWidth: width, naturalHeight: height } = img
    const k = Math.min(1, LOOK_AT / Math.max(width, height))
    const canvas = document.createElement("canvas")
    canvas.width = Math.max(1, Math.round(width * k))
    canvas.height = Math.max(1, Math.round(height * k))
    const ctx = canvas.getContext("2d", { willReadFrequently: true })
    if (!ctx) throw new InternalError("2D canvas is not available")
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height)
    canvas.width = canvas.height = 0 // iOS counts canvases until they are emptied
    const ink = inkBox(pixels)
    if (!ink) throw new ShownError(t("family.error.empty"))
    const [kx, ky] = [width / pixels.width, height / pixels.height]
    return {
      blob, url, name, width, height,
      ink: cut ?? { left: ink.left * kx, top: ink.top * ky, width: ink.width * kx, height: ink.height * ky },
      vector: file.type === "image/svg+xml",
      whiteSheet: hasWhiteSheet(pixels),
    }
  } catch (e) {
    URL.revokeObjectURL(url)
    throw e instanceof ShownError ? e : new ShownError(t("add.unreadable"), { cause: e })
  }
}
