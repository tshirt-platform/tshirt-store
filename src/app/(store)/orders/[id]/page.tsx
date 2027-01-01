import { OrderView } from "@/components/orders/OrderView"
import { getSite } from "@/lib/site/site"

export default async function OrderPage(props: { params: Promise<{ id: string }> }) {
  const [{ id }, { contact }] = await Promise.all([props.params, getSite()])
  return <OrderView id={id} contact={contact} />
}
