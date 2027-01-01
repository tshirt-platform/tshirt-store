import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { Markdown } from "@/components/common/Markdown"
import { summaryOf } from "../summary"

/** Without classes, which say how it looks and not what it is */
const html = (source: string) =>
  renderToStaticMarkup(<Markdown source={source} />).replace(/ class="[^"]*"/g, "").replace(/^<div><div>|<\/div><\/div>$/g, "")

describe("markdown", () => {
  it("knows headings, paragraphs and line breaks", () => {
    expect(html("# Đổi trả\n\nTrong **7 ngày**, _nếu_ lỗi.\nGọi ~~sớm~~.\n\n### Nhỏ\n---")).toBe(
      "<h2>Đổi trả</h2><p>Trong <strong>7 ngày</strong>, <em>nếu</em> lỗi.<br/>Gọi <s>sớm</s>.</p><h4>Nhỏ</h4><hr/>"
    )
  })
  it("knows lists, one inside another", () => {
    expect(html("- một\n- hai\n  - hai rưỡi\n\n3. ba\n4. bốn")).toBe(
      '<ul><li>một</li><li><div><p>hai</p><ul><li>hai rưỡi</li></ul></div></li></ul><ol start="3"><li>ba</li><li>bốn</li></ol>'
    )
  })
  it("knows quotes, tables and code", () => {
    expect(html("> nhắn\n> thêm")).toBe("<blockquote><div><p>nhắn<br/>thêm</p></div></blockquote>")
    expect(html("| Size | Giá |\n|---|:-:|\n| M | 100 \\| 200 |\n| L |")).toBe(
      '<div><table><thead><tr><th scope="col">Size</th><th scope="col">Giá</th></tr></thead><tbody><tr><td>M</td><td>100 | 200</td></tr><tr><td>L</td><td></td></tr></tbody></table></div>'
    )
    expect(html("```\n<b> **x**\n```")).toBe("<pre><code>&lt;b&gt; **x**</code></pre>")
  })
  it("leaves ordinary signs alone", () => {
    expect(html("2 * 3 * 4, ten_file_anh.png, 50% * , \\*sao\\*, [ngoặc] (đơn), a_b")).toBe("<p>2 * 3 * 4, ten_file_anh.png, 50% * , *sao*, [ngoặc] (đơn), a_b</p>")
    expect(html("**chưa đóng")).toBe("<p>**chưa đóng</p>")
    expect(html("***cả hai***")).toBe("<p><strong><em>cả hai</em></strong></p>")
  })

  it("never lets HTML through", () => {
    const out = html('<script>alert(1)</script> <img src=x onerror="alert(1)">\n\n<div onclick=x>')
    expect(out).not.toMatch(/<(script|img|div)/)
    expect(out).toContain("&lt;script&gt;")
  })
  it.each(["javascript:alert(1)", "JaVaScRiPt:alert(1)", "data:text/html,x", "//evil.example", "/\\evil.example", "vbscript:x", "java\tscript:alert(1)"])("does not link to %s", (href) => {
    expect(html(`[bấm](${href}) ![ảnh](${href}) <${href}>`)).not.toMatch(/<(a|img)/)
  })
  it("links to pages, mail, phones and other sites, and shows the shop's pictures", () => {
    expect(html("[giá](/#gia)")).toBe('<p><a href="/#gia">giá</a></p>')
    expect(html("[gọi](tel:0901) https://a.vn/x?y=1.")).toBe('<p><a href="tel:0901">gọi</a> <a href="https://a.vn/x?y=1" target="_blank" rel="noopener noreferrer">https://a.vn/x?y=1</a>.</p>')
    expect(html('![Áo "đẹp"](/store/site-files/abc.webp "tên")')).toBe('<p><img src="/api/site-files/abc.webp" alt="Áo &quot;đẹp&quot;" loading="lazy"/></p>')
  })

  it("ends in reasonable time whatever it is given", () => {
    const start = performance.now()
    for (const piece of ["[", "![", "*a", "_a ", "> ", "- ", "`", "[a](", "|a", "**a*", "<http://"]) html(piece.repeat(4000))
    html(`${"  ".repeat(3)}- a\n`.repeat(3000))
    expect(performance.now() - start).toBeLessThan(4000)
  })

  it("makes a summary for search engines", () => {
    expect(summaryOf("# Tên\n\nMột **hai**\nba.\n\n- bốn")).toBe("Một hai ba.")
    expect(summaryOf("chữ ".repeat(100)).length).toBeLessThanOrEqual(160)
  })
})
