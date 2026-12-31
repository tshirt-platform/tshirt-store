"use client"

import { useState } from "react"
import Image from "next/image"
import { Download } from "lucide-react"

/** The code a banking app reads. Without it the lines next to it are enough, so a failure only says so */
export function QrPicture({ url }: { url: string }) {
  const [failed, setFailed] = useState<string | null>(null)

  if (failed === url) {
    return (
      <p className="flex aspect-square w-full max-w-72 items-center border-[2.5px] border-line bg-white p-5 text-center text-sm">
        Không tải được mã QR. Bạn chuyển khoản theo các dòng thông tin bên cạnh cũng được.
      </p>
    )
  }
  return (
    <div className="flex w-full max-w-72 flex-col gap-3">
      <Image
        key={url}
        src={url}
        alt="Mã QR chuyển khoản"
        width={540}
        height={540}
        unoptimized
        priority
        onError={() => setFailed(url)}
        className="aspect-square w-full border-[2.5px] border-ink bg-white object-contain"
      />
      {/* The picture's own server answers this address with a file to save */}
      <a
        href={`${url}&download=true`}
        download="ma-qr-chuyen-khoan.png"
        className="flex h-11 items-center justify-center gap-2 border-[2.5px] border-ink bg-white text-sm font-semibold hover:bg-sun"
      >
        <Download className="size-4" aria-hidden /> Lưu ảnh QR
      </a>
    </div>
  )
}
