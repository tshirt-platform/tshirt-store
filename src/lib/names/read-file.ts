import { ShownError } from "@/lib/errors"
import { t } from "@/lib/texts"

const MOST_BYTES = 1024 * 1024

/** The text of a list someone saved as CSV. Files in an old encoding would give broken names, so those are refused */
export async function readListFile(file: File): Promise<string> {
  if (file.size > MOST_BYTES) throw new ShownError(t("names.file.large"))
  const bytes = new Uint8Array(await file.arrayBuffer())
  // A workbook is a zip file
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) throw new ShownError(t("names.file.workbook"))
  const wide = bytes[0] === 0xff && bytes[1] === 0xfe
  try {
    return new TextDecoder(wide ? "utf-16le" : "utf-8", { fatal: true }).decode(bytes)
  } catch {
    throw new ShownError(t("names.file.encoding"))
  }
}
