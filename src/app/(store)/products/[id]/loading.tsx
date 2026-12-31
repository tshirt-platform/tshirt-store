export default function ProductLoading() {
  return (
    <div role="status" aria-label="Đang tải sản phẩm" className="lg:grid lg:min-h-[calc(100svh-4rem)] lg:grid-cols-[1.35fr_1fr]">
      <div className="animate-pulse bg-stage max-lg:aspect-square" />
      <p className="display px-4 py-8 text-6xl lg:px-12 lg:py-9 lg:text-7xl">Đang lấy…</p>
    </div>
  )
}
