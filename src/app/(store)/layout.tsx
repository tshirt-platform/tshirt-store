import { Suspense } from "react"
import { ShopFooter, ShopHeader } from "@/components/landing/Chrome"
import { OutsideEditor } from "@/components/landing/EditorGate"
import { Footer } from "@/components/landing/Footer"
import { Header } from "@/components/landing/Header"

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OutsideEditor>
        <Suspense fallback={<Header />}>
          <ShopHeader />
        </Suspense>
      </OutsideEditor>
      <main className="flex-1">{children}</main>
      <OutsideEditor>
        <Suspense fallback={<Footer />}>
          <ShopFooter />
        </Suspense>
      </OutsideEditor>
    </>
  )
}
