import { cache } from "react"
import { connection } from "next/server"
import { loadPage, loadSite } from "./load"
import type { Site } from "./types"

/**
 * The shop's content for this request. Every server page and every `generateMetadata` waits for it first: that is
 * what makes `t()` use the shop's present words, also when only the page itself is asked for and not its layout.
 */
export const getSite = cache(async (): Promise<Site> => {
  await connection()
  return loadSite()
})

export const getPage = cache(loadPage)
