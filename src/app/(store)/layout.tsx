import { OutsideEditor } from "@/components/landing/EditorGate"
import { Footer } from "@/components/landing/Footer"
import { Header } from "@/components/landing/Header"

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <OutsideEditor>
        <Header />
      </OutsideEditor>
      <main className="flex-1">{children}</main>
      <OutsideEditor>
        <Footer />
      </OutsideEditor>
    </>
  )
}
