/** "size L", but "Một cỡ" on its own: a name in words needs no "size" before it */
export const sizeLabel = (size: string): string => (/^[0-9a-z/-]{1,5}$/i.test(size) ? `size ${size}` : size)
