export default function ProductsLoading() {
  return (
    <div className="px-4 py-10 lg:px-8 lg:py-14" role="status" aria-label="Đang tải sản phẩm">
      <p className="display text-7xl lg:text-[9rem]">Đang lấy…</p>
      <div className="mt-24 grid gap-6 sm:grid-cols-2 lg:mt-30 lg:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="inked bg-white">
            <div className="aspect-square animate-pulse bg-stage" />
            <div className="h-28" />
          </div>
        ))}
      </div>
    </div>
  )
}
