"use client"

import { useEffect, useRef } from "react"

interface Props {
  src: string
  alt: string
  /** The picture cannot be shown; something else should take its place */
  onBroken: () => void
  lazy?: boolean
  className?: string
}

/** A photo the shop uploaded. Its address may be dead by now */
export function ShopPhoto({ src, alt, onBroken, lazy = false, className }: Props) {
  const img = useRef<HTMLImageElement>(null)
  // It may have failed before this page came to life, and nobody heard the error
  useEffect(() => {
    if (img.current?.complete && img.current.naturalWidth === 0) onBroken()
  }, [src, onBroken])
  // eslint-disable-next-line @next/next/no-img-element
  return <img ref={img} src={src} alt={alt} loading={lazy ? "lazy" : undefined} onError={onBroken} className={className} />
}
