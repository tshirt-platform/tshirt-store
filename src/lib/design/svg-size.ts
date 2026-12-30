const SVG_NS = "http://www.w3.org/2000/svg"

/** Longest side given to a drawing that states none; the editor scales it to the print area */
const DEFAULT_PIXELS = 1000

interface SvgSize {
  width: number
  height: number
  viewBox: string
}

const isLength = (value: string) => parseFloat(value) > 0 && !value.trim().endsWith("%")

/**
 * The size to write into a drawing, or null when it already states one. Without a viewBox the
 * browser shows a window of its own size onto the drawing, so that window becomes the viewBox.
 */
export function missingSvgSize(
  width: string,
  height: string,
  viewBox: string,
  shown: { width: number; height: number }
): SvgSize | null {
  if (isLength(width) && isLength(height)) return null

  const [, , w, h] = viewBox.trim().split(/[\s,]+/).map(Number)
  if (w > 0 && h > 0) {
    const scale = DEFAULT_PIXELS / Math.max(w, h)
    return { width: w * scale, height: h * scale, viewBox }
  }
  if (!(shown.width > 0 && shown.height > 0)) return null
  return { ...shown, viewBox: `0 0 ${shown.width} ${shown.height}` }
}

/** The browser reads the file itself, so every encoding and namespace prefix it knows works */
function readSvg(url: string): Promise<SVGSVGElement | null> {
  return new Promise((resolve) => {
    const request = new XMLHttpRequest()
    request.open("GET", url)
    request.responseType = "document"
    request.overrideMimeType("image/svg+xml")
    request.onerror = () => resolve(null)
    request.onload = () => {
      const root = request.responseXML?.documentElement
      const isSvg = root?.namespaceURI === SVG_NS && root.localName === "svg"
      resolve(isSvg ? (root as unknown as SVGSVGElement) : null)
    }
    request.send()
  })
}

async function shownSize(url: string): Promise<{ width: number; height: number }> {
  const img = new Image()
  img.src = url
  await img.decode()
  return { width: img.naturalWidth, height: img.naturalHeight }
}

/**
 * An SVG that states no size shows in the editor, but comes out empty or wrong in the print
 * file. This writes one into it. Other files are returned as they are.
 */
export async function withSvgSize(file: Blob): Promise<Blob> {
  if (file.type !== "image/svg+xml") return file

  const url = URL.createObjectURL(file)
  try {
    const root = await readSvg(url)
    if (!root) return file

    // A style wins over the attribute of the same name
    const stated = (name: "width" | "height") => root.style[name] || root.getAttribute(name) || ""
    const size = missingSvgSize(
      stated("width"),
      stated("height"),
      root.getAttribute("viewBox") ?? "",
      await shownSize(url)
    )
    if (!size) return file

    for (const name of ["width", "height"] as const) {
      root.style.removeProperty(name)
      root.setAttribute(name, String(size[name]))
    }
    root.setAttribute("viewBox", size.viewBox)
    // Only the root: a declaration would still name the old encoding, and a Blob holds UTF-8
    return new Blob([new XMLSerializer().serializeToString(root)], { type: file.type })
  } finally {
    URL.revokeObjectURL(url)
  }
}
