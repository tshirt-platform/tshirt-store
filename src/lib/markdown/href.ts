import { safeHref } from "@/lib/site/links"

/** The address as a link of this site, or null. The one part of the markdown that differs between the store and the admin */
export const hrefOf = (address: string): string | null => safeHref(address)
