import { create } from "zustand"
import { isColorAvailable, isSizeAvailable, type GarmentContext } from "@/lib/print/garment"
import { madeColorNamed } from "@/lib/product/choice"
import { garmentFor, groupSides } from "./place"
import type { Family, FamilyPicture, Person } from "./types"

interface FamilyState {
  garments: GarmentContext[]
  /** Null until it is known whether there is one to go on with */
  family: Family | null
  /** Its files are being made: what is changed now would not be in them */
  ordering: boolean
  start: (garments: GarmentContext[], family: Family) => void
  change: (props: Partial<Pick<Family, "label" | "side" | "scale" | "square">>) => void
  add: (names: string[]) => void
  /** Another product keeps the colour and the size when it has them */
  edit: (key: string, props: Partial<Pick<Person, "name" | "productId" | "color" | "size">>) => void
  /** Everyone whose garment is made in it wears this colour */
  dressAll: (color: string) => void
  setPicture: (key: string, picture: FamilyPicture | null) => void
  remove: (key: string) => void
  close: () => void
}

export const newPerson = (name: string, garment: GarmentContext): Person => ({
  key: crypto.randomUUID(), name, productId: garment.productId, color: garment.color.name, size: null, picture: null,
})

export function newFamily(garment: GarmentContext, names: string[]): Family {
  return {
    groupId: crypto.randomUUID(), label: "", side: groupSides(garment)[0] ?? "front", scale: 1, square: false,
    people: names.map((name) => newPerson(name, garment)),
  }
}

/** Takes away what this garment is not made in */
function settle(person: Person, garments: GarmentContext[]): Person {
  const garment = garmentFor(person, garments)
  if (!garment) return person
  return { ...person, color: garment.color.name, size: person.size && isSizeAvailable(garment, person.size) ? person.size : null }
}

export const useFamily = create<FamilyState>((set, get) => {
  const people = (change: (people: Person[]) => Person[]) =>
    set(({ family }) => (family ? { family: { ...family, people: change(family.people) } } : {}))
  const release = (pictures: (FamilyPicture | null)[]) => pictures.forEach((p) => p && URL.revokeObjectURL(p.url))
  return {
    garments: [],
    family: null,
    ordering: false,
    start: (garments, family) => set({ garments, family: { ...family, people: family.people.map((p) => settle(p, garments)) } }),
    change: (props) => set(({ family }) => (family ? { family: { ...family, ...props } } : {})),
    add: (names) => people((now) => {
      const like = get().garments.find((g) => g.productId === now.at(-1)?.productId) ?? get().garments[0]
      return like ? [...now, ...names.map((name) => ({ ...newPerson(name, like), color: now.at(-1)?.color ?? like.color.name }))] : now
    }),
    edit: (key, props) => people((now) => now.map((p) => (p.key === key ? settle({ ...p, ...props }, get().garments) : p))),
    dressAll: (color) => people((now) => now.map((p) => {
      const product = get().garments.find((g) => g.productId === p.productId)
      const made = product && madeColorNamed(product, color)
      return made && isColorAvailable({ ...product, size: null }, made) ? settle({ ...p, color: made.name }, get().garments) : p
    })),
    setPicture: (key, picture) => people((now) => now.map((p) => {
      if (p.key !== key) return p
      release([p.picture])
      return { ...p, picture }
    })),
    remove: (key) => people((now) => {
      release(now.filter((p) => p.key === key).map((p) => p.picture))
      return now.filter((p) => p.key !== key)
    }),
    close: () => {
      release(get().family?.people.map((p) => p.picture) ?? [])
      set({ family: null, garments: [], ordering: false })
    },
  }
})
