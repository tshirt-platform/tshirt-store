/** How strongly the folds show on cloth of this luminance. White shows them softly; on black they are mostly highlights */
export const foldOpacity = (luminance: number) => ({
  shade: luminance > 0.7 ? 0.42 : luminance > 0.3 ? 0.85 : 1,
  light: 0.05 + 0.24 * (1 - Math.min(1, luminance * 2)) ** 2,
})
