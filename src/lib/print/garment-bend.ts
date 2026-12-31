type Point = [number, number]

/** Cut cloth never has the straight edges of a flat drawing. A few millimetres, the same for all that lies at one place */
const uneven = ([x, y]: Point): Point => [
  x + 1.9 * Math.sin(y / 71 + 1) + 1.3 * Math.sin(x / 53 + y / 120),
  y + 1.9 * Math.sin(x / 79 + 2) + 1.3 * Math.sin(y / 59 - x / 110),
]

/** Long straight lines are bent in steps of this many millimetres */
const STEP = 40
const at = (point: Point) => uneven(point).map((v) => v.toFixed(1)).join(" ")

/** The same path, slightly uneven. Reads the commands that garment drawings are made of */
export function bend(path: string): string {
  let here: Point = [0, 0]
  let start: Point = [0, 0]
  let out = ""
  const lineTo = (to: Point) => {
    const steps = Math.max(1, Math.ceil(Math.hypot(to[0] - here[0], to[1] - here[1]) / STEP))
    for (let i = 1; i <= steps; i++) out += `L${at([here[0] + ((to[0] - here[0]) * i) / steps, here[1] + ((to[1] - here[1]) * i) / steps])}`
    here = to
  }
  for (const [, command, rest] of path.matchAll(/([A-Za-z])([^A-Za-z]*)/g)) {
    const v = (rest.match(/-?\d*\.?\d+/g) ?? []).map(Number)
    const [x, y] = here
    if (command === "H") lineTo([v[0], y])
    else if (command === "h") lineTo([x + v[0], y])
    else if (command === "V") lineTo([x, v[0]])
    else if (command === "v") lineTo([x, y + v[0]])
    else if (command === "l") lineTo([x + v[0], y + v[1]])
    else if (command.toUpperCase() === "Z") {
      lineTo(start)
      out += "Z"
    } else {
      const points = v.flatMap((n, i): Point[] => (i % 2 ? [] : [[n, v[i + 1]]]))
      if (command === "M") start = here = points[0]
      if (command === "M") out += `M${at(here)}`
      else if (command === "L") points.forEach(lineTo)
      else {
        out += command + points.map(at).join(" ")
        here = points[points.length - 1]
      }
    }
  }
  return out
}
