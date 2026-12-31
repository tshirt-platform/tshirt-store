"use client"

import { RouteError, type RouteErrorProps } from "@/components/common/RouteError"

export default function ProductsError(props: RouteErrorProps) {
  return <RouteError {...props} title="Chưa lấy được sản phẩm" advice="Cửa hàng đang không trả lời. Bạn thử lại sau ít phút nhé. Áo trong giỏ và thiết kế đã lưu vẫn còn." />
}
