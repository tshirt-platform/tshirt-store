interface Props {
  productId: string
}

/**
 * TODO(templates): "Mẫu cho sản phẩm này" goes here.
 *
 * Templates are moving to the backend. Once there is a function that lists those that suit a product, call it
 * here and show them in a <Section id="mau" title="Mẫu cho sản phẩm này">, each linking to
 * `/design/{productId}?template={templateId}`. The page already places this between "Hình in" and
 * "Giao hàng, trả tiền"; until then, or when a product has no templates, it shows nothing.
 */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function TemplateSlot(props: Props) {
  return null
}
