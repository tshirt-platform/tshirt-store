import type { DesignSide } from "@tshirt-platform/shared"

export interface Box {
  left: number
  top: number
  width: number
  height: number
}

/** A customer's file, and the part of it that holds ink: a see-through edge would make the picture come out smaller */
export interface FamilyPicture {
  blob: Blob
  url: string
  name: string
  width: number
  height: number
  ink: Box
  /** Lines instead of pixels: sharp at any size */
  vector: boolean
  /** A photo or drawing on a white sheet, which shows as a white block on coloured cloth */
  whiteSheet: boolean
}

export interface Person {
  key: string
  name: string
  productId: string
  /** Name of the cloth colour */
  color: string
  size: string | null
  picture: FamilyPicture | null
}

export interface Family {
  groupId: string
  /** What the customer calls the group */
  label: string
  side: DesignSide
  /** Of all pictures at once, as a share of what fits */
  scale: number
  /** Every picture cut to a square, so that they come out equally wide */
  square: boolean
  people: Person[]
}
