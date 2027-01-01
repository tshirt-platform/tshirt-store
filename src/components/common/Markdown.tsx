import type { ReactNode } from "react"
import { parseMarkdown, type Block } from "@/lib/markdown/blocks"
import type { Inline } from "@/lib/markdown/inline"
import { sitePicture } from "@/lib/site/links"
import { cn } from "@/lib/utils"
import { SiteLink } from "./SiteLink"

function Words({ nodes }: { nodes: Inline[] }): ReactNode {
  return nodes.map((node, i) => {
    switch (node.type) {
      case "text":
        return node.text
      case "break":
        return <br key={i} />
      case "code":
        return <code key={i} className="bg-stage px-1.5 py-0.5 text-[0.92em] wrap-anywhere">{node.text}</code>
      case "image":
        // Its size is not known beforehand, and the shop already made it as small as it wants it
        // eslint-disable-next-line @next/next/no-img-element
        return <img key={i} src={sitePicture(node.src) ?? node.src} alt={node.alt} loading="lazy" className="inked my-2 inline-block h-auto max-h-[80svh] max-w-full bg-white" />
      case "link":
        return <SiteLink key={i} href={node.href} className="font-semibold underline decoration-2 underline-offset-4 wrap-anywhere hover:bg-sun"><Words nodes={node.children} /></SiteLink>
      default: {
        const Tag = ({ strong: "strong", em: "em", strike: "s" } as const)[node.type]
        return <Tag key={i} className={node.type === "strong" ? "font-semibold" : undefined}><Words nodes={node.children} /></Tag>
      }
    }
  })
}

const HEADINGS = ["display mt-14 text-4xl first:mt-0 lg:text-5xl", "mt-10 text-2xl font-semibold first:mt-0", "mt-8 text-xl font-semibold first:mt-0"]

function Part({ block, top }: { block: Block; top: number }): ReactNode {
  switch (block.type) {
    case "heading": {
      // A page's own title is above these, so "#" is one step under it
      const step = Math.min(block.level, 3)
      const Tag = `h${Math.min(6, top + step - 1)}` as "h2" | "h3" | "h4" | "h5"
      return <Tag className={cn("wrap-anywhere text-pretty", HEADINGS[step - 1])}><Words nodes={block.children} /></Tag>
    }
    case "paragraph":
      return <p className="wrap-anywhere text-pretty"><Words nodes={block.children} /></p>
    case "rule":
      return <hr className="my-10 border-t-[2.5px] border-ink" />
    case "code":
      return <pre className="inked overflow-x-auto bg-white p-4 text-[15px]"><code>{block.text}</code></pre>
    case "quote":
      return <blockquote className="border-l-[6px] border-sun py-1 pl-5"><Blocks blocks={block.children} top={top} /></blockquote>
    case "list": {
      const List = block.ordered ? "ol" : "ul"
      return (
        <List start={block.ordered && block.start !== 1 ? block.start : undefined} className={cn("grid gap-2 pl-6 marker:font-semibold", block.ordered ? "list-decimal" : "list-[square]")}>
          {block.items.map((item, i) => (
            // A single paragraph needs no box of its own, or its bullet would stand apart from it
            <li key={i} className="pl-1 wrap-anywhere">{item.length === 1 && item[0].type === "paragraph" ? <Words nodes={item[0].children} /> : <Blocks blocks={item} top={top} tight />}</li>
          ))}
        </List>
      )
    }
    case "table":
      return (
        <div className="inked overflow-x-auto bg-white">
          <table className="w-full text-left text-[15px] lg:text-base">
            <thead>
              <tr className="border-b-[2.5px] border-ink">
                {block.head.map((cell, i) => <th key={i} scope="col" className="px-3 py-2.5 align-top font-semibold"><Words nodes={cell} /></th>)}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, i) => (
                <tr key={i} className="border-b border-line last:border-b-0">
                  {row.map((cell, n) => <td key={n} className="min-w-28 px-3 py-2.5 align-top"><Words nodes={cell} /></td>)}
                  {row.length < block.head.length && <td colSpan={block.head.length - row.length} />}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )
  }
}

const Blocks = ({ blocks, top, tight = false }: { blocks: Block[]; top: number; tight?: boolean }) => (
  <div className={tight ? "grid gap-2 *:min-w-0" : "[&>*+*:not(h2,h3,h4,h5)]:mt-4"}>{blocks.map((block, i) => <Part key={i} block={block} top={top} />)}</div>
)

/** What the shop wrote, in the site's own type. `top` is the level of the highest heading in it */
export function Markdown({ source, top = 2, className }: { source: string; top?: 2 | 3; className?: string }) {
  return (
    <div className={cn("text-[17px] leading-relaxed", className)}>
      <Blocks blocks={parseMarkdown(source)} top={top} />
    </div>
  )
}
