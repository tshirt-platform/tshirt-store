/** How many letters stand side by side whatever the width: the longest word */
const longestWord = (text: string): number => Math.max(0, ...text.split(/\s+/).map((w) => w.length))

/**
 * The size of a heading whose words the shop chooses: the first for short ones, the last for long ones.
 * Each step holds some 20 letters more, and a word half as long again, than the one before.
 */
export function headingSize(text: string, [large, middle, small]: readonly [string, string, string]): string {
  const word = longestWord(text)
  if (text.length <= 24 && word <= 11) return large
  return text.length <= 44 && word <= 16 ? middle : small
}

export const HEADING = ["text-6xl lg:text-[9rem]", "text-5xl lg:text-8xl", "text-4xl lg:text-6xl"] as const

/** All ways to break words into `count` lines, the one with the shortest longest line */
function broken(words: string[], count: number): string[] {
  if (count <= 1 || words.length <= 1) return [words.join(" ")]
  let best: string[] = [words.join(" ")]
  const widest = (lines: string[]) => Math.max(...lines.map((l) => l.length))
  for (let i = 1; i <= words.length - count + 1; i++) {
    const lines = [words.slice(0, i).join(" "), ...broken(words.slice(i), count - 1)]
    if (lines.length === count && widest(lines) < widest(best)) best = lines
  }
  return best
}

/** In hundredths of the screen's width on a phone: the largest it gets, what one letter leaves, and the height for all lines */
interface Room {
  largest: number
  letters: number
  height: number
  /** This share of the largest will do, if it saves a line */
  enough: number
}
const POSTER: Room = { largest: 27, letters: 189, height: 70, enough: 1 }
/** A name beside a picture */
export const CAPTION: Room = { largest: 19, letters: 190, height: 52, enough: 0.7 }

export interface Poster {
  lines: string[]
  /** Letters in the longest line */
  letters: number
}

/** The words in the lines that let them be set largest. A break the shop wrote itself is kept */
export function posterLines(title: string, room: Room = POSTER): Poster {
  const written = title.split(/\n+/).map((l) => l.trim()).filter(Boolean)
  const of = (lines: string[]): Poster => ({ lines, letters: Math.max(1, ...lines.map((l) => l.length)) })
  if (written.length > 1) return of(written)
  const words = title.trim().split(/\s+/).slice(0, 24)
  const size = ({ lines, letters }: Poster) => Math.min(room.largest, room.letters / letters, room.height / (1.14 * lines.length))
  const ways = [1, 2, 3, 4].map((n) => of(broken(words, Math.min(n, words.length))))
  return ways.find((w) => size(w) >= room.enough * room.largest) ?? ways.reduce((a, b) => (size(b) > size(a) ? b : a))
}
