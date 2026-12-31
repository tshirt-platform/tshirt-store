/** Where the admin may be opened: on the backend itself, and at any address given on top. Also read by next.config.ts */
export function adminOrigins(backendUrl: string, more: string): string[] {
  const all = [backendUrl, ...more.split(",")].map((s) => s.trim())
  return [...new Set(all.flatMap((s) => (/^https?:\/\//i.test(s) && URL.canParse(s) ? [new URL(s).origin] : [])))]
}
