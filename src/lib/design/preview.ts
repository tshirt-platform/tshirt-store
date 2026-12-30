export interface PreviewRequest {
  /** The design on a sheet the size of the mockup area (see placeArtwork) */
  artwork: Blob
  garmentHex: string
  mockupId: string
  width: number
}

/** The design on a photo, drawn on the server for browsers without WebGL; null when that fails too */
export async function requestPreview({ artwork, garmentHex, mockupId, width }: PreviewRequest): Promise<Blob | null> {
  const form = new FormData()
  form.set("artwork", artwork, "artwork.png")
  form.set("mockupId", mockupId)
  form.set("garmentHex", garmentHex)
  form.set("width", String(width))
  try {
    const res = await fetch("/api/preview", { method: "POST", body: form })
    return res.ok ? await res.blob() : null
  } catch {
    return null
  }
}
