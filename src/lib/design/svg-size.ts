/** Longest side given to a drawing that states none; the editor scales it to the print area */
const DEFAULT_PIXELS = 1000

// Comments are matched first so that a tag inside one is skipped. Quoted values may contain ">".
const ROOT = /<!--[\s\S]*?-->|<svg\b(?:"[^"]*"|'[^']*'|[^"'>])*>/g
const attribute = (name: string) => new RegExp(`\\s${name}\\s*=\\s*("[^"]*"|'[^']*')`)
const valueOf = (tag: string, name: string) => attribute(name).exec(tag)?.[1].slice(1, -1).trim()
const isLength = (value: string | undefined) => value !== undefined && parseFloat(value) > 0 && !value.endsWith("%")

/**
 * An SVG with only a viewBox shows in the editor, but comes out empty in the print file.
 * This writes a width and height into it. Other files are returned as they are.
 */
export async function withSvgSize(file: Blob): Promise<Blob> {
  if (file.type !== "image/svg+xml") return file

  const bytes = await file.arrayBuffer()
  // One character per byte, so offsets hold and text in any encoding stays untouched
  const text = new TextDecoder("latin1").decode(bytes)
  const root = [...text.matchAll(ROOT)].find(([tag]) => tag.startsWith("<svg"))
  if (!root) return file

  const [tag] = root
  if (isLength(valueOf(tag, "width")) && isLength(valueOf(tag, "height"))) return file

  const [, , width, height] = (valueOf(tag, "viewBox") ?? "").split(/[\s,]+/).map(Number)
  if (!(width > 0 && height > 0)) return file

  const scale = DEFAULT_PIXELS / Math.max(width, height)
  const parts: BlobPart[] = []
  let from = root.index + "<svg".length
  parts.push(bytes.slice(0, from), ` width="${width * scale}" height="${height * scale}"`)
  // Copy bytes around the old values rather than the decoded text, which would garble non-ASCII
  const old = [attribute("width").exec(tag), attribute("height").exec(tag)].filter((m) => m !== null)
  for (const match of old.sort((a, b) => a.index - b.index)) {
    parts.push(bytes.slice(from, root.index + match.index))
    from = root.index + match.index + match[0].length
  }
  parts.push(bytes.slice(from))
  return new Blob(parts, { type: file.type })
}
