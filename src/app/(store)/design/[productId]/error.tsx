"use client"

import { RouteError, type RouteErrorProps } from "@/components/common/RouteError"

/** Loads the page anew: a piece of the editor that failed to arrive is not asked for a second time */
export default function EditorRouteError(props: RouteErrorProps) {
  return (
    <RouteError
      {...props}
      unstable_retry={() => window.location.reload()}
      title="Chưa mở được bàn thiết kế"
      advice="Hãy kiểm tra mạng rồi tải lại. Thiết kế đã lưu vẫn còn."
      retryLabel="Tải lại"
    />
  )
}
