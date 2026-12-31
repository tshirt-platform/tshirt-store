/** Where the home page shows the ready-made designs */
export const TEMPLATES_HREF = "/#mau"

/** The links of a menu, without the one to the templates when the shop has none */
export const linksFor = <T extends { href: string }>(links: T[], templates: boolean): T[] =>
  templates ? links : links.filter((l) => l.href !== TEMPLATES_HREF)
