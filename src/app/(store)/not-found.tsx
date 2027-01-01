import { NotFoundView } from "@/components/common/NotFoundView"
import { getSite } from "@/lib/site/site"

export default async function StoreNotFound() {
  await getSite()
  return <NotFoundView />
}
