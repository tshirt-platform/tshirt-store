import { Fragment, Suspense, type ReactNode } from "react"
import type { CatalogItem } from "@/lib/product/catalog"
import { anchorOf } from "@/lib/site/links"
import type { HomeSection } from "@/lib/site/types"
import { Closing } from "./Closing"
import { Custom } from "./Custom"
import { Hero } from "./Hero"
import { OnPeople } from "./OnPeople"
import { PriceList } from "./PriceList"
import { Process } from "./Process"
import { Questions } from "./Questions"
import { ShopWindow } from "./ShopWindow"
import { TemplatesOn } from "./TemplatesOn"

function part(section: HomeSection, coming: Promise<CatalogItem[]>): ReactNode {
  const anchor = anchorOf(section)
  switch (section.type) {
    case "hero":
      return <Hero section={section} anchor={anchor} />
    case "on_people":
      return <OnPeople title={section.title} note={section.note} anchor={anchor} />
    case "products":
      return <Suspense><ShopWindow title={section.title} note={section.note} anchor={anchor} coming={coming} /></Suspense>
    case "templates":
      return <Suspense><TemplatesOn title={section.title} note={section.note} anchor={anchor} coming={coming} /></Suspense>
    case "process":
      return <Process section={section} anchor={anchor} />
    case "prices":
      return <Suspense><PriceList title={section.title} note={section.note} anchor={anchor} coming={coming} /></Suspense>
    case "questions":
      return <Questions section={section} anchor={anchor} />
    case "closing":
      return <Closing section={section} anchor={anchor} />
    case "custom":
      return <Custom section={section} anchor={anchor} />
  }
}

/** The home page in the order the shop put it in. A part with an ink line at its top is pulled over the line of the one before */
export const HomeSections = ({ sections, coming }: { sections: HomeSection[]; coming: Promise<CatalogItem[]> }) =>
  sections.filter((s) => s.visible).map((s) => <Fragment key={`${s.type} ${s.id}`}>{part(s, coming)}</Fragment>)
