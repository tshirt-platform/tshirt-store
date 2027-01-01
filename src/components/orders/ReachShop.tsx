import { phoneHref, socialLinks } from "@/lib/site/links"
import type { Contact } from "@/lib/site/types"
import { t } from "@/lib/texts"

/** Where a customer asks about an order. What the shop left empty is not mentioned */
export function ReachShop({ contact }: { contact: Contact }) {
  const { phone, email } = contact
  const zalo = socialLinks({ ...contact, facebook: "", instagram: "", tiktok: "" })
  const ways = [
    ...(phone ? [{ name: t("footer.phone"), text: phone, href: phoneHref(phone) }] : []),
    ...zalo.map(({ label, href }) => ({ name: label, text: contact.zalo, href })),
    ...(email ? [{ name: t("footer.email"), text: email, href: `mailto:${email}` }] : []),
  ]
  if (ways.length === 0) return null
  return (
    <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-1">
      {ways.map(({ name, text, href }) => (
        <div key={name} className="min-w-0">
          <dt className="text-sm text-ink-2">{name}</dt>
          <dd><a href={href} className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 wrap-anywhere">{text}</a></dd>
        </div>
      ))}
    </dl>
  )
}
