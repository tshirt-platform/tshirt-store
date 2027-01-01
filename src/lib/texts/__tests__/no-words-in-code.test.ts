import { readdirSync, readFileSync } from "node:fs"
import path from "node:path"
import ts from "typescript"
import { describe, expect, it } from "vitest"

const SRC = path.resolve(__dirname, "../../..")

/** The catalog itself, what a shop starts with (edited in its admin), stand-ins of tests */
const HOMES_OF_WORDS = /^lib\/texts\/|^lib\/site\/(design-)?defaults\.ts$|__tests__|^test\//

/** What has no catalog entry and why. Anything new belongs in lib/texts/catalog, not here */
const DATA: Record<string, string[]> = {
  // Names that templates store for a font, the same in the backend; and letters that make a font load
  "lib/canvas/fonts.ts": ["Áp phích", "Cao", "Gọn", "Tròn", "Khối", "Khuôn", "Cổ điển", "Bảng hiệu", "Cọ", "Viết tay", "Aăâđêôơư ÁẮẤẾỐỚỨ ạậệộợự 0123"],
  // The title of a page that only the admin shows, inside a frame
  "app/template-preview/page.tsx": ["Xem thử mẫu"],
}

/** Parts of the shop whose words are still on their way to the catalog. Take a line out once it is done */
const PENDING =
  /^app\/\(store\)\/(cart|checkout|orders|products)\/|^components\/(cart|checkout|orders|payments|discounts|shop|product)\/|^lib\/(cart|checkout|orders|payments|discounts|product)\/|^lib\/print\/garment-words\.ts|^lib\/(errors|format)\.ts|^components\/ui\/dialog\.tsx|^hooks\/(useDelivery|usePaymentOptions|usePlacedOrder|useProductChoice|useQuantityOffer|useTrackedOrder|useTransferPayment)\.ts/

const VIETNAMESE = /[À-ÖØ-öø-ỹ]/
/** Attributes that are seen or read aloud, in whatever language */
const SPOKEN = new Set(["aria-label", "aria-description", "aria-valuetext", "title", "alt", "placeholder", "label", "advice"])
/** Units and signs that are the same for every shop */
const SIGNS = /^(cm|mm|×|°|404)$/

function wordsIn(name: string, code: string): string[] {
  const found: string[] = []
  const look = (node: ts.Node): void => {
    if (ts.isJsxText(node)) {
      const text = node.text.trim()
      if (/\p{L}/u.test(text) && !SIGNS.test(text)) found.push(text)
    } else if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node)) {
      const spoken = ts.isJsxAttribute(node.parent) && SPOKEN.has(node.parent.name.getText()) && /\p{L}/u.test(node.text)
      if (spoken || VIETNAMESE.test(node.text)) found.push(node.text)
    }
    ts.forEachChild(node, look)
  }
  look(ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true, name.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS))
  return found
}

describe("the code", () => {
  it("is searched in the right way", () => {
    expect(wordsIn("a.tsx", 'const a = <p title="Close" id="x">Hello {t("a.b")} cm</p> // Chữ')).toEqual(["Close", "Hello"])
    expect(wordsIn("a.ts", "const a = `Màu ${b} áo`; const c = 'plain'")).toEqual(["Màu ", " áo"])
  })

  it("has no words for visitors outside the catalog", () => {
    const files = (readdirSync(SRC, { recursive: true }) as string[]).map((f) => f.replaceAll("\\", "/"))
    const left = files
      .filter((f) => /\.tsx?$/.test(f) && !HOMES_OF_WORDS.test(f) && !PENDING.test(f))
      .flatMap((f) => wordsIn(f, readFileSync(path.join(SRC, f), "utf8")).filter((w) => !DATA[f]?.includes(w)).map((w) => `${f}: ${w}`))
    expect(left).toEqual([])
  }, 30_000)
})
