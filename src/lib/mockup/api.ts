import { z } from "zod"
import type { DesignSide, PrintConfigMeta } from "@tshirt-platform/shared"
import { mockupSchema, type Mockup, type MockupFile, type MockupsBySide } from "./types"

const responseSchema = z.object({ mockups: z.array(mockupSchema) })

/** The photos a product is shown on, per side. Empty when it has none or they cannot be reached */
export async function fetchMockups(mockups: PrintConfigMeta["mockups"]): Promise<MockupsBySide> {
  const wanted: Record<DesignSide, string[]> = { front: mockups?.front ?? [], back: mockups?.back ?? [] }
  const ids = [...new Set([...wanted.front, ...wanted.back])]
  if (ids.length === 0) return { front: [], back: [] }
  try {
    const res = await fetch(`/api/mockups?ids=${ids.join(",")}`)
    if (!res.ok) return { front: [], back: [] }
    const found = new Map(responseSchema.parse(await res.json()).mockups.map((m) => [m.id, m]))
    const pick = (side: DesignSide) => wanted[side].flatMap((id) => found.get(id) ?? [])
    return { front: pick("front"), back: pick("back") }
  } catch {
    return { front: [], back: [] }
  }
}

export async function fetchLayer(mockup: Mockup, file: MockupFile): Promise<Blob> {
  const res = await fetch(`/api/mockups/${mockup.id}/${file}?v=${mockup.version}`)
  if (!res.ok) throw new Error(`Mockup layer ${file} is unavailable`)
  return res.blob()
}
