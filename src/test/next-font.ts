/** Stands in for next/font/google, which only the Next compiler can run */
const font = (name: string) => () => ({ className: "", variable: "", style: { fontFamily: `'${name}'` } })

export const Baloo_2 = font("Baloo 2")
export const Be_Vietnam_Pro = font("Be Vietnam Pro")
export const Big_Shoulders = font("Big Shoulders")
export const Bungee = font("Bungee")
export const Dancing_Script = font("Dancing Script")
export const Inter = font("Inter")
export const Lobster = font("Lobster")
export const Oswald = font("Oswald")
export const Pacifico = font("Pacifico")
export const Playfair_Display = font("Playfair Display")
export const Saira_Stencil_One = font("Saira Stencil One")
