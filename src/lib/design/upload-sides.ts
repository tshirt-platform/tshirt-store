import type { DesignSide } from "@tshirt-platform/shared"
import type { SideExport, UploadedSide } from "./save"
import { newDesignId, uploadDesignFile, uploadDesignScene } from "./upload"

/** Sends the print file, the scene and the picture of every side to the backend, under a new design id */
export async function uploadSides(
  sides: Pick<SideExport, "side" | "png" | "json">[], pictureOf: (side: DesignSide) => Promise<Blob>
): Promise<UploadedSide[]> {
  const designId = newDesignId()
  const uploaded: UploadedSide[] = []
  for (const { side, png, json } of sides) {
    const ref = { designId, side }
    const [pngUrl, jsonUrl, previewUrl] = await Promise.all([
      uploadDesignFile(png, { ...ref, kind: "png" }),
      uploadDesignScene(json, ref),
      uploadDesignFile(await pictureOf(side), { ...ref, kind: "jpg" }),
    ])
    uploaded.push({ side, pngUrl, jsonUrl, previewUrl })
  }
  return uploaded
}
