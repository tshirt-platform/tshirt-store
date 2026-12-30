const MESH_URL = "/mockup/shirt.bin"
/** Bytes per vertex */
export const STRIDE = 20

export interface ShirtMesh {
  vertices: ArrayBuffer
  triangles: ArrayBuffer
  count: number
}

let mesh: Promise<ShirtMesh> | null = null
/** Fetched on first use, then shared by every shirt on the page */
export function loadShirtMesh(): Promise<ShirtMesh> {
  mesh ??= fetch(MESH_URL)
    .then((res) => {
      if (!res.ok) throw new Error("The 3D shirt is unavailable")
      return res.arrayBuffer()
    })
    .then((file) => {
      const [length, count] = new Uint32Array(file.slice(0, 8))
      return { vertices: file.slice(8, 8 + length), triangles: file.slice(8 + length), count }
    })
    .catch((e: unknown) => {
      mesh = null
      throw e
    })
  return mesh
}
