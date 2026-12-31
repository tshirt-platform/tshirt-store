import { connection } from "next/server"
import { recentCatalog } from "@/lib/product/catalog"
import { ropeOf } from "@/lib/templates/rope"
import { Footer } from "./Footer"
import { Header } from "./Header"

/** Whether the menus' link to the ready-made designs leads anywhere. Asked per visit, as the shop can change it */
async function hasTemplates(): Promise<boolean> {
  await connection()
  return (await ropeOf(recentCatalog().catch(() => []))).templates.length > 0
}

export const ShopHeader = async () => <Header templates={await hasTemplates()} />
export const ShopFooter = async () => <Footer templates={await hasTemplates()} />
