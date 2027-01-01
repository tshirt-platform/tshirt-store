"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { Download, Share } from "lucide-react"
import { toast } from "sonner"
import { fetchQrFile } from "@/lib/payments/api"

const BUTTON = "flex h-11 w-full items-center justify-center gap-2 border-[2.5px] border-ink bg-white text-sm font-semibold hover:bg-sun"

/**
 * The picture as a file, on phones that can pass a file on. An iPhone puts a downloaded picture among the files,
 * where banking apps do not look; its share sheet saves it to Photos. It is fetched beforehand because the
 * share sheet only opens at the touch itself.
 */
function useShareFile(orderId: string, url: string): File | null {
  const [found, setFound] = useState<{ url: string; file: File } | null>(null)
  useEffect(() => {
    if (!navigator.canShare || !window.matchMedia("(pointer: coarse)").matches) return
    let live = true
    void fetchQrFile(orderId).then((file) => {
      if (live && file && navigator.canShare({ files: [file] })) setFound({ url, file })
    })
    return () => {
      live = false
    }
  }, [orderId, url])
  return found?.url === url ? found.file : null
}

/** The code a banking app reads. Without it the lines next to it are enough, so a failure only says so */
export function QrPicture({ url, orderId }: { url: string; orderId: string }) {
  const [failed, setFailed] = useState<string | null>(null)
  const file = useShareFile(orderId, url)

  async function share(picture: File) {
    try {
      await navigator.share({ files: [picture] })
    } catch (e) {
      // Closing the sheet is not a failure
      if (!(e instanceof DOMException && e.name === "AbortError")) toast.error("Không mở được bảng chia sẻ, hãy nhấn giữ ảnh QR để lưu")
    }
  }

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
        className="aspect-square w-full border-[2.5px] border-ink bg-[#fff] object-contain"
      />
      <p className="text-muted-foreground text-center text-sm md:hidden">
        {file ? "Bấm nút dưới và chọn lưu ảnh" : "Nhấn giữ ảnh để lưu vào thư viện ảnh"}, rồi trong app ngân hàng chọn quét QR từ ảnh có sẵn.
      </p>
      {file ? (
        <button type="button" onClick={() => void share(file)} className={BUTTON}>
          <Share className="size-4" aria-hidden /> Lưu hoặc gửi ảnh QR
        </button>
      ) : (
        // The picture's own server answers this address with a file to save
        <a href={`${url}&download=true`} download="ma-qr-chuyen-khoan.png" className={BUTTON}>
          <Download className="size-4" aria-hidden /> Tải ảnh QR
        </a>
      )}
    </div>
  )
}
