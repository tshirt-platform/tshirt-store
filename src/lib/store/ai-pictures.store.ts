import { create } from "zustand"
import type { PictureOffer } from "@/lib/ai-pictures/offer"

export interface DrawnPicture {
  blob: Blob
  /** For showing it in the panel. The shirt gets an address of its own */
  url: string
}

interface AiPicturesState {
  offer: PictureOffer
  /** What is in the text field, kept while the panel is closed */
  prompt: string
  phase: "idle" | "drawing" | "done" | "failed"
  /** The bot check waits for the customer to tick its box; nothing is drawn yet */
  ticking: boolean
  /** What is being drawn */
  asked: string
  /** What the pictures on screen were asked with. They stay until new ones have arrived */
  drawnFrom: string
  pictures: DrawnPicture[]
  message: string | null
  /** The pictures may be there: only the line broke off, so trying again costs nothing */
  lost: boolean
}

export const useAiPictures = create<AiPicturesState>()(() => ({
  offer: null, prompt: "", phase: "idle", ticking: false, asked: "", drawnFrom: "", pictures: [], message: null, lost: false,
}))
