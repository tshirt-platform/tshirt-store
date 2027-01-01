"use client"

import { useEffect, useState } from "react"
import { Search, X } from "lucide-react"
import { useShop } from "@/hooks/useShop"
import { t } from "@/lib/texts"

const PAUSE_MS = 350

/** Looks as the customer types. The whole search is one step for Back, not one per letter */
export function SearchBox() {
  const { query, ask } = useShop()
  const [typed, setTyped] = useState(query.q)
  // The search the shop shows, as far as this field knows. Another one came from Back or from "Xoá hết"
  const [known, setKnown] = useState(query.q)
  if (query.q !== known) {
    setKnown(query.q)
    setTyped(query.q)
  }

  const words = typed.trim()
  const look = (q: string) => {
    if (q === known) return
    setKnown(q)
    ask({ q }, { replace: known !== "" && q !== "" })
  }

  useEffect(() => {
    if (words === known) return
    const timer = setTimeout(() => look(words), PAUSE_MS)
    return () => clearTimeout(timer)
  })

  return (
    <form
      role="search"
      className="inked relative flex h-14 w-full bg-white shadow-[6px_6px_0_var(--ink)]"
      onSubmit={(e) => {
        e.preventDefault()
        look(words)
      }}
    >
      <label htmlFor="shop-search" className="sr-only">{t("search.label")}</label>
      <input
        id="shop-search"
        type="search"
        value={typed}
        maxLength={80}
        autoComplete="off"
        placeholder={t("search.placeholder")}
        onChange={(e) => setTyped(e.target.value)}
        className="min-w-0 flex-1 bg-transparent px-4 text-lg font-semibold outline-offset-[-5px] placeholder:font-normal placeholder:text-ink-2 [&::-webkit-search-cancel-button]:hidden"
      />
      {typed && (
        <button
          type="button"
          aria-label={t("search.clear")}
          onClick={() => {
            setTyped("")
            look("")
          }}
          className="grid w-11 place-items-center outline-offset-[-5px]"
        >
          <X className="size-5" aria-hidden />
        </button>
      )}
      <button type="submit" aria-label={t("search.button")} className="grid w-14 place-items-center bg-ink text-white outline-offset-[-7px] hover:bg-black">
        <Search className="size-5" aria-hidden />
      </button>
    </form>
  )
}
