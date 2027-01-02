import { readPicture } from "./read-picture"
import type { Box, Family, Person } from "./types"

/** Pictures do not fit in localStorage, so a group being put together is kept in IndexedDB. Only on this device */
const [DB, STORE, KEY] = ["tshirt-groups", "drafts", "family.v1"]

type KeptPerson = Omit<Person, "picture"> & { picture: { blob: Blob; name: string; ink: Box } | null }
type Kept = Omit<Family, "people"> & { people: KeptPerson[] }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function run<T>(mode: IDBTransactionMode, ask: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open()
  try {
    return await new Promise<T>((resolve, reject) => {
      const request = ask(db.transaction(STORE, mode).objectStore(STORE))
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  } finally {
    db.close()
  }
}

/** Storage can be blocked or full: the group then lives as long as the page */
export async function keepFamily(family: Family): Promise<void> {
  const kept: Kept = {
    ...family,
    people: family.people.map(({ picture, ...p }) => ({ ...p, picture: picture && { blob: picture.blob, name: picture.name, ink: picture.ink } })),
  }
  await run("readwrite", (store) => store.put(kept, KEY)).catch(() => undefined)
}

export async function forgetFamily(): Promise<void> {
  await run("readwrite", (store) => store.delete(KEY)).catch(() => undefined)
}

/** The group this customer was putting together; null when there is none that can still be read */
export async function readFamily(): Promise<Family | null> {
  try {
    const kept = (await run("readonly", (store) => store.get(KEY))) as Kept | undefined
    if (!kept || !Array.isArray(kept.people) || kept.people.length === 0) return null
    const people = await Promise.all(kept.people.map(async ({ picture, ...p }): Promise<Person> => ({
      ...p, picture: picture ? await readPicture(picture.blob, picture.name, picture.ink).catch(() => null) : null,
    })))
    return { ...kept, people }
  } catch {
    return null
  }
}
