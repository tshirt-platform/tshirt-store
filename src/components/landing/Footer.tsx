import type { ReactNode } from "react"
import { SiteLink } from "@/components/common/SiteLink"
import { liveLinks, phoneHref, socialLinks } from "@/lib/site/links"
import type { Contact, MenuItem, Site } from "@/lib/site/types"
import { t } from "@/lib/texts"
import { BrandMark } from "./BrandMark"

const LINK = "inline-flex min-h-11 items-center font-semibold underline-offset-4 wrap-anywhere hover:underline"

function Column({ title, wide = false, children }: { title: string; wide?: boolean; children: ReactNode }) {
  return (
    <section className={wide ? "max-sm:col-span-2" : undefined}>
      <h2 className="mb-1 text-sm text-ink-2">{title}</h2>
      {children}
    </section>
  )
}

const Links = ({ links }: { links: MenuItem[] }) => (
  <ul>
    {links.map(({ href, label }, i) => <li key={`${href} ${i}`}><SiteLink href={href} className={LINK}>{label}</SiteLink></li>)}
  </ul>
)

/** The ways to reach the shop. What it left empty is not mentioned */
function ContactDetails({ contact }: { contact: Contact }) {
  const { phone, email, address, hours } = contact
  const rows = [
    { name: t("footer.phone"), text: phone, href: phoneHref(phone) },
    { name: t("footer.email"), text: email, href: `mailto:${email}` },
    { name: t("footer.address"), text: address },
    { name: t("footer.hours"), text: hours },
  ].filter((r) => r.text)
  if (rows.length === 0) return null
  return (
    <Column title={t("footer.contact")} wide>
      <dl className="grid gap-1">
        {rows.map(({ name, text, href }) => (
          <div key={name}>
            <dt className="sr-only">{name}</dt>
            <dd className="leading-relaxed whitespace-pre-line wrap-anywhere">{href ? <a href={href} className={LINK}>{text}</a> : text}</dd>
          </div>
        ))}
      </dl>
    </Column>
  )
}

/** `templates`: false for a shop that has none, and the link to them is left out */
export function Footer({ site, templates = true }: { site: Site; templates?: boolean }) {
  const { brand, contact, menus } = site
  const links = liveLinks(menus.footer, site, templates)
  const pages = site.pages.filter((p) => p.inFooter).map((p) => ({ href: `/trang/${p.slug}`, label: p.title })).filter((p) => !links.some((l) => l.href === p.href))
  const socials = socialLinks(contact)
  return (
    <footer className="border-t-[2.5px] border-ink bg-white px-4 py-10 lg:px-8 lg:py-14">
      <div className="grid grid-cols-2 gap-x-6 gap-y-8 lg:gap-x-10 lg:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))]">
        <div className="max-lg:col-span-2">
          <BrandMark mark={brand} className="inline-block" />
          {brand.tagline && <p className="mt-2 max-w-[34ch] leading-relaxed">{brand.tagline}</p>}
        </div>
        {links.length > 0 && <Column title={t("footer.links")}><Links links={links} /></Column>}
        {pages.length > 0 && <Column title={t("footer.pages")}><Links links={pages} /></Column>}
        <ContactDetails contact={contact} />
        {socials.length > 0 && <Column title={t("footer.social")}><Links links={socials} /></Column>}
      </div>
      {(contact.company || contact.tax_code) && (
        <p className="mt-8 border-t border-line pt-4 text-sm text-ink-2">
          {[contact.company, contact.tax_code && t("footer.taxCode", { code: contact.tax_code })].filter(Boolean).join(" · ")}
        </p>
      )}
    </footer>
  )
}
