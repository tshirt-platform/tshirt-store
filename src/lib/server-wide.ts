/**
 * One value for the whole process. Next bundles pages, client components drawn on the server and route handlers
 * apart, so a variable of a module exists several times there. Only for what is the same for every visitor.
 */
export function serverWide<T>(name: string, create: () => T): T {
  const key = Symbol.for(`tshirt-store.${name}`)
  const all = globalThis as unknown as Record<symbol, T | undefined>
  return (all[key] ??= create())
}
