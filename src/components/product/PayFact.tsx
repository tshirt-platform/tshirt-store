import { connection } from "next/server"
import { listPaymentOptions } from "@/lib/payments/api"
import { payWords } from "@/lib/payments/words"

/** The ways to pay as the shop has them today. Says where to find them when the backend is away */
export async function PayFact() {
  await connection()
  const options = await listPaymentOptions().catch(() => [])
  return <>{payWords(options)}</>
}
